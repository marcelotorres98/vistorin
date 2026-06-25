import { Router } from "express";
import { z } from "zod";
import { Prisma, type Plano } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { exigeRecurso } from "../middleware/plano.js";
import {
  enriquecerObservacao,
  gerarLegendaFoto,
  gerarConclusaoLaudo,
} from "../services/openrouter.js";

export const iaRouter = Router();
iaRouter.use(comUsuario);

// --- helpers de parsing -----------------------------------------------------

// Extrai o primeiro objeto JSON de uma resposta da IA (tolera ```json ... ```)
function extrairJson(raw: string): Record<string, unknown> | null {
  const limpo = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const ini = limpo.indexOf("{");
  const fim = limpo.lastIndexOf("}");
  if (ini === -1 || fim === -1 || fim < ini) return null;
  try {
    return JSON.parse(limpo.slice(ini, fim + 1));
  } catch {
    return null;
  }
}

function normalizarCriticidade(valor: unknown): string | undefined {
  if (typeof valor !== "string") return undefined;
  const v = valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, ""); // remove acentos
  return ["baixa", "media", "alta", "critica"].includes(v) ? v : undefined;
}

function limparNbr(valor: unknown): string | undefined {
  if (typeof valor !== "string") return undefined;
  const v = valor.trim();
  if (!v || ["null", "n/a", "não aplicável", "nao aplicavel"].includes(v.toLowerCase()))
    return undefined;
  return v;
}

// Monta o objeto de resultado conforme o plano
function montarResultado(raw: string, plano: Plano): Record<string, unknown> {
  if (plano === "GRATUITO") {
    return { textoEnriquecido: raw.trim() };
  }

  const json = extrairJson(raw);
  if (!json) {
    // Fallback: nunca quebra o fluxo — devolve ao menos o texto
    return { textoEnriquecido: raw.trim() };
  }

  const base = {
    textoEnriquecido: String(json.textoEnriquecido ?? raw).trim(),
    diagnostico: json.diagnostico ? String(json.diagnostico) : undefined,
    recomendacao: json.recomendacao ? String(json.recomendacao) : undefined,
  };

  if (plano === "PROFISSIONAL") return base;

  // PERITO
  return {
    ...base,
    causa: json.causa ? String(json.causa) : undefined,
    criticidade: normalizarCriticidade(json.criticidade),
    referenciaNBR: limparNbr(json.referenciaNBR),
  };
}

// --- POST /api/ia/enriquecer ------------------------------------------------

const enriquecerSchema = z.object({
  laudoId: z.string().min(1),
  observacaoId: z.string().min(1),
  texto: z.string().min(1, "Texto da observação é obrigatório"),
  tipoLaudo: z.string().min(1),
});

iaRouter.post("/enriquecer", exigeRecurso("iaEnriquecimento"), async (req, res) => {
  const parse = enriquecerSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const usuario = req.usuario!;
  const { laudoId, observacaoId, texto, tipoLaudo } = parse.data;

  const laudo = await prisma.laudo.findFirst({
    where: { id: laudoId, usuarioId: usuario.id },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  let resultado: Record<string, unknown>;
  try {
    const raw = await enriquecerObservacao(texto, usuario.plano, tipoLaudo);
    resultado = montarResultado(raw, usuario.plano);
  } catch (err) {
    console.error("Erro ao enriquecer observação:", err);
    return res.status(502).json({ erro: "Falha ao consultar a IA. Tente novamente." });
  }

  // Persiste no array observacoes do laudo (nunca perder dados)
  const observacoes = Array.isArray(laudo.observacoes)
    ? [...(laudo.observacoes as Prisma.JsonArray)]
    : [];
  const idx = observacoes.findIndex(
    (o) => o && typeof o === "object" && (o as Record<string, unknown>).id === observacaoId,
  );
  const atualizada = { id: observacaoId, texto, ...resultado };
  if (idx >= 0) {
    observacoes[idx] = { ...(observacoes[idx] as object), ...atualizada };
  } else {
    observacoes.push(atualizada as Prisma.JsonObject);
  }

  await prisma.laudo.update({
    where: { id: laudoId },
    data: { observacoes: observacoes as Prisma.InputJsonValue },
  });

  res.json(resultado);
});

// --- POST /api/ia/legenda ---------------------------------------------------

const legendaSchema = z.object({
  imagemUrl: z.string().url().optional(),
  contexto: z.string().default(""),
  tipoLaudo: z.string().optional(),
});

iaRouter.post("/legenda", async (req, res) => {
  const parse = legendaSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const usuario = req.usuario!;
  const { contexto, tipoLaudo } = parse.data;
  const ctx = contexto || `Foto de vistoria — ${tipoLaudo ?? "laudo técnico"}`;

  try {
    const legenda = await gerarLegendaFoto(ctx, usuario.plano);
    res.json({ legenda: legenda.trim() });
  } catch (err) {
    console.error("Erro ao gerar legenda:", err);
    res.status(502).json({ erro: "Falha ao gerar legenda. Tente novamente." });
  }
});

// --- POST /api/ia/conclusao -------------------------------------------------

const conclusaoSchema = z.object({ laudoId: z.string().min(1) });

interface ObsConclusao {
  texto?: string;
  textoEnriquecido?: string;
  criticidade?: string;
}

iaRouter.post("/conclusao", exigeRecurso("iaConclusao"), async (req, res) => {
  const parse = conclusaoSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "laudoId obrigatório" });

  const usuario = req.usuario!;
  const laudo = await prisma.laudo.findFirst({
    where: { id: parse.data.laudoId, usuarioId: usuario.id },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  const observacoes = Array.isArray(laudo.observacoes)
    ? (laudo.observacoes as ObsConclusao[])
    : [];
  if (!observacoes.length) {
    return res.status(400).json({ erro: "Adicione observações antes de gerar a conclusão" });
  }

  try {
    const conclusao = await gerarConclusaoLaudo(
      {
        tipo: laudo.tipo,
        endereco: laudo.endereco,
        dataVistoria: laudo.dataVistoria.toISOString().slice(0, 10),
      },
      observacoes.map((o) => ({
        texto: o.texto ?? "",
        textoEnriquecido: o.textoEnriquecido,
        criticidade: o.criticidade,
      })),
      usuario.plano,
    );

    const conteudoAtual =
      laudo.conteudoGerado && typeof laudo.conteudoGerado === "object"
        ? (laudo.conteudoGerado as Prisma.JsonObject)
        : {};

    await prisma.laudo.update({
      where: { id: laudo.id },
      data: { conteudoGerado: { ...conteudoAtual, conclusao } as Prisma.InputJsonValue },
    });

    res.json({ conclusao });
  } catch (err) {
    console.error("Erro ao gerar conclusão:", err);
    res.status(502).json({ erro: "Falha ao gerar a conclusão. Tente novamente." });
  }
});
