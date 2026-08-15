import { Router } from "express";
import { z } from "zod";
import { Prisma, type Plano } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { exigeRecurso } from "../middleware/plano.js";
import { hashFonteConclusao } from "../lib/conclusao.js";
import { gerarLegendaFoto, gerarConclusaoLaudo } from "../services/openrouter.js";
import {
  enriquecerAnomalia,
  EnriquecimentoInvalidoError,
  type ResultadoEnriquecimento,
} from "../services/enriquecimento.js";

export const iaRouter = Router();
iaRouter.use(comUsuario);

// --- POST /api/ia/enriquecer ------------------------------------------------

const enriquecerSchema = z.object({
  laudoId: z.string().min(1),
  observacaoId: z.string().min(1),
  texto: z.string().min(1, "Texto da observação é obrigatório"),
  tipoLaudo: z.string().min(1),
  // Contexto estruturado (2.3) — ausente em laudos antigos.
  ambiente: z.string().optional(),
  sistema: z.string().optional(),
  extensao: z.string().optional(),
  esclarecimentos: z.string().optional(),
});

/**
 * Converte a resposta estruturada da IA para o formato da observação,
 * respeitando o que cada plano recebe. O campo de criticidade existe em todos
 * os planos (é ato do perito); o que é pago é a SUGESTÃO automática.
 */
function mapearParaObservacao(
  r: ResultadoEnriquecimento,
  plano: Plano,
): Record<string, unknown> {
  const d = r.dados;
  const meta = {
    aiModelUsed: r.modelo,
    aiPromptVersion: r.promptVersion,
    ...(r.degradado ? { qualidadeDegradada: true } : {}),
    // Uso interno: nunca vai para o PDF (ver validação da Fase 4).
    informacoesFaltantes: d.informacoes_faltantes,
  };

  if (plano === "GRATUITO") {
    return { textoEnriquecido: d.constatacao, ...meta };
  }

  const base = {
    textoEnriquecido: d.constatacao,
    diagnostico: d.diagnostico,
    recomendacao: d.recomendacao,
    ...meta,
  };

  if (plano === "PROFISSIONAL") return base;

  // PERITO — recebe também causa provável e normas.
  // Nenhum plano recebe grau de risco: a classificação é ato do responsável
  // técnico, marcada por ele em cada anomalia.
  return {
    ...base,
    causa: d.causa_provavel,
    normasAplicaveis: d.normas_aplicaveis,
    referenciaNBR: d.normas_aplicaveis.join(", ") || undefined,
  };
}

iaRouter.post("/enriquecer", exigeRecurso("iaEnriquecimento"), async (req, res) => {
  const parse = enriquecerSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const usuario = req.usuario!;
  const { laudoId, observacaoId, texto, tipoLaudo, ambiente, sistema, extensao, esclarecimentos } =
    parse.data;

  const laudo = await prisma.laudo.findFirst({
    where: { id: laudoId, usuarioId: usuario.id },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  // A cadeia de modelos já faz as retentativas (sempre para cima). Se todas
  // falharem, devolvemos erro SEM gravar nada — o texto do perito fica intacto.
  let resultado: Record<string, unknown>;
  try {
    const r = await enriquecerAnomalia(
      { texto, tipoLaudo, ambiente, sistema, extensao, esclarecimentos },
      usuario.plano,
    );
    resultado = mapearParaObservacao(r, usuario.plano);
  } catch (err) {
    const formatoInvalido = err instanceof EnriquecimentoInvalidoError;
    console.error("Falha ao enriquecer observação:", err instanceof Error ? err.message : err);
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
  const atualizada = {
    id: observacaoId,
    texto,
    // Contexto estruturado informado pelo perito é persistido junto.
    ...(ambiente ? { ambiente } : {}),
    ...(sistema ? { sistema } : {}),
    ...(extensao ? { extensao } : {}),
    ...resultado,
  };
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
  // Sem estes, a legenda descrevia um elemento genérico e saía desconexa da
  // foto. São os mesmos campos que o enriquecimento já usa.
  ambiente: z.string().optional(),
  sistema: z.string().optional(),
});

iaRouter.post("/legenda", async (req, res) => {
  const parse = legendaSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const usuario = req.usuario!;
  const { contexto, tipoLaudo, ambiente, sistema } = parse.data;

  const ctx = [
    `Tipo de laudo: ${tipoLaudo ?? "laudo técnico"}`,
    sistema ? `Sistema construtivo: ${sistema}` : null,
    ambiente ? `Ambiente/local: ${ambiente}` : null,
    contexto ? `Constatação do perito: ${contexto}` : null,
  ]
    .filter(Boolean)
    .join("\n");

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
