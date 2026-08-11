import { Router } from "express";
import { z } from "zod";
import { Prisma, type Plano } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { exigeRecurso } from "../middleware/plano.js";
import { normalizarCriticidade } from "../lib/criticidade.js";
import { hashFonteConclusao } from "../lib/conclusao.js";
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

function limparNbr(valor: unknown): string | undefined {
  if (typeof valor !== "string") return undefined;
  const v = valor.trim();
  if (!v || ["null", "n/a", "não aplicável", "nao aplicavel"].includes(v.toLowerCase()))
    return undefined;
  return v;
}

/** Erro de parsing — nunca grava saída não estruturada no laudo. */
class RespostaInvalidaError extends Error {
  constructor(motivo: string) {
    super(`Resposta da IA fora do formato esperado: ${motivo}`);
  }
}

/**
 * Monta o resultado conforme o plano.
 *
 * NÃO existe fallback para texto cru: gravar JSON malformado dentro de
 * `textoEnriquecido` levava conteúdo não estruturado para o PDF assinado.
 * Em caso de falha, lança — quem chama repete uma vez e, persistindo, devolve
 * erro ao usuário com o texto original do perito intacto.
 */
function montarResultado(raw: string, plano: Plano): Record<string, unknown> {
  if (plano === "GRATUITO") {
    const texto = raw.trim();
    // No plano gratuito a resposta é texto puro — mas ainda assim precisa ser
    // texto, não um JSON vazado ou uma recusa do modelo.
    if (!texto) throw new RespostaInvalidaError("texto vazio");
    if (texto.startsWith("{") || texto.startsWith("```")) {
      throw new RespostaInvalidaError("veio JSON onde se esperava texto");
    }
    return { textoEnriquecido: texto };
  }

  const json = extrairJson(raw);
  if (!json) throw new RespostaInvalidaError("não foi possível ler o JSON");

  const textoEnriquecido = typeof json.textoEnriquecido === "string" ? json.textoEnriquecido.trim() : "";
  if (!textoEnriquecido) throw new RespostaInvalidaError("campo textoEnriquecido ausente");

  const base = {
    textoEnriquecido,
    diagnostico: json.diagnostico ? String(json.diagnostico) : undefined,
    recomendacao: json.recomendacao ? String(json.recomendacao) : undefined,
  };

  if (plano === "PROFISSIONAL") return base;

  // PERITO — a criticidade vem marcada como sugestão até o perito confirmar.
  const criticidade = normalizarCriticidade(json.criticidade);
  return {
    ...base,
    causa: json.causa ? String(json.causa) : undefined,
    ...(criticidade ? { criticidade, criticidadeOrigem: "ia" } : {}),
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

  // Uma retentativa em caso de resposta malformada. Se falhar de novo,
  // devolvemos erro claro SEM gravar nada — o texto do perito fica intacto.
  let resultado: Record<string, unknown> | null = null;
  let ultimoErro: unknown;
  for (let tentativa = 0; tentativa < 2 && !resultado; tentativa++) {
    try {
      const raw = await enriquecerObservacao(texto, usuario.plano, tipoLaudo);
      resultado = montarResultado(raw, usuario.plano);
    } catch (err) {
      ultimoErro = err;
      console.error(
        `Falha ao enriquecer observação (tentativa ${tentativa + 1}/2):`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  if (!resultado) {
    const formatoInvalido = ultimoErro instanceof RespostaInvalidaError;
    return res.status(502).json({
      erro: formatoInvalido
        ? "A IA devolveu uma resposta fora do formato esperado. Seu texto foi preservado — tente enriquecer novamente."
        : "Falha ao consultar a IA. Seu texto foi preservado — tente novamente.",
      textoPreservado: true,
    });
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

    // Guarda o hash das anomalias que originaram esta conclusão. Se elas
    // mudarem depois, o export detecta e exige regeneração.
    await prisma.laudo.update({
      where: { id: laudo.id },
      data: {
        conteudoGerado: { ...conteudoAtual, conclusao } as Prisma.InputJsonValue,
        conclusaoSourceHash: hashFonteConclusao(observacoes),
      },
    });

    res.json({ conclusao });
  } catch (err) {
    console.error("Erro ao gerar conclusão:", err);
    res.status(502).json({ erro: "Falha ao gerar a conclusão. Tente novamente." });
  }
});
