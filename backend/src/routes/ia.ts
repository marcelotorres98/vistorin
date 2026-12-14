import { Router } from "express";
import { z } from "zod";
import { urlImagemSchema } from "../lib/urlsImagem.js";
import { Prisma, type Plano } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { limitarUso, TETOS } from "../middleware/limiteUso.js";
import { LIMITES, type LimitePlano } from "../lib/limites.js";
import { acessoDoLaudo, mesAtual as mesDe, type Acesso, type UsuarioAcesso } from "../lib/acesso.js";
import type { Usuario } from "@prisma/client";

const ERRO_SEM_ACESSO =
  "Este laudo aguarda liberação: use um crédito avulso ou assine o Perito para usar a assistência da IA. Os campos continuam abertos para escrever à mão.";

/** Laudo do usuário com o acesso calculado, ou null. */
async function laudoComAcesso(laudoId: string, usuario: Usuario) {
  const laudo = await prisma.laudo.findFirst({ where: { id: laudoId, usuarioId: usuario.id } });
  if (!laudo) return null;
  return { laudo, acesso: acessoDoLaudo(usuario, laudo) };
}

/** Recurso negado no laudo: resposta 403 no formato que o front já trata. */
function negado(res: import("express").Response, acesso: Acesso, recurso: keyof LimitePlano) {
  return res.status(403).json({
    erro: acesso.fonte === "NENHUM" ? ERRO_SEM_ACESSO : "Recurso não disponível neste laudo.",
    recurso,
    plano: acesso.plano,
    codigo: acesso.fonte === "NENHUM" ? "LIBERACAO_NECESSARIA" : undefined,
  });
}

/**
 * Debita 1 leitura de foto: do mês da conta (assinatura) ou do laudo (teste e
 * avulso). Devolve quantas foram usadas depois do débito.
 */
async function debitarFoto(usuario: UsuarioAcesso & { id: string }, laudoId: string, acesso: Acesso): Promise<number> {
  if (acesso.fotos.escopo === "laudo") {
    const l = await prisma.laudo.update({
      where: { id: laudoId },
      data: { analisesImagem: { increment: 1 } },
      select: { analisesImagem: true },
    });
    return l.analisesImagem;
  }
  const mes = mesDe();
  const u = await prisma.usuario.update({
    where: { id: usuario.id },
    data: {
      analisesImagemMes: usuario.mesReferencia === mes ? { increment: 1 } : 1,
      mesReferencia: mes,
    },
    select: { analisesImagemMes: true },
  });
  return u.analisesImagemMes;
}
import { analisarImagem } from "../services/analiseImagem.js";
import { hashFonteConclusao } from "../lib/conclusao.js";
import { camposPreenchidos } from "../services/camposTemplate.js";
import { NOME_LAUDO } from "../services/textosFixos.js";
import { PERFIL, tipoPeloNome, type PerfilLaudo } from "../lib/modalidade.js";
import { gerarLegendaFoto, gerarConclusaoLaudo } from "../services/openrouter.js";
import {
  enriquecerAnomalia,
  EnriquecimentoInvalidoError,
  MAX_FOTOS,
  type ResultadoEnriquecimento,
} from "../services/enriquecimento.js";

export const iaRouter = Router();
iaRouter.use(comUsuario, limitarUso("ia", TETOS.ia));

// --- POST /api/ia/enriquecer ------------------------------------------------

const enriquecerSchema = z.object({
  laudoId: z.string().min(1),
  observacaoId: z.string().min(1),
  // Pode vir vazio quando a anomalia só tem foto (Perito): a foto é a entrada.
  texto: z.string().default(""),
  tipoLaudo: z.string().min(1),
  // Contexto estruturado (2.3) — ausente em laudos antigos.
  ambiente: z.string().optional(),
  sistema: z.string().optional(),
  extensao: z.string().optional(),
  esclarecimentos: z.string().optional(),
  /** Fotos da anomalia. Só são lidas no plano com análise de imagem. */
  // A IA lê só as primeiras (MAX_FOTOS). Item com muitas fotos não pode virar
  // "Requisição inválida": aceita a lista e usa o começo dela.
  imagens: z.array(urlImagemSchema).max(500).optional(),
});

/**
 * Converte a resposta estruturada da IA para o formato da observação,
 * respeitando o que cada plano recebe. O campo de criticidade existe em todos
 * os planos (é ato do perito); o que é pago é a SUGESTÃO automática.
 */
function mapearParaObservacao(
  r: ResultadoEnriquecimento,
  plano: Plano,
  perfil: PerfilLaudo,
): Record<string, unknown> {
  const d = r.dados;
  const meta = {
    aiModelUsed: r.modelo,
    aiPromptVersion: r.promptVersion,
    ...(r.degradado ? { qualidadeDegradada: true } : {}),
    // Uso interno: nunca vai para o PDF (ver validação da Fase 4).
    informacoesFaltantes: d.informacoes_faltantes,
    // Sugestão, não campo: o front só a aplica se o perito não escreveu título.
    // Sem título, o quadro-resumo do PDF mostrava o texto cortado.
    ...(d.titulo?.trim() ? { tituloSugerido: d.titulo.trim().replace(/\.$/, "") } : {}),
  };

  // Constatação (NBR 13752:2024, 6.4.1): sem causa e sem solução. O modelo
  // ainda devolve os campos (o schema é um só, por causa do cache do prompt),
  // mas eles não chegam à ficha.
  if (plano === "GRATUITO" || !perfil.analiseCausal) {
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

iaRouter.post("/enriquecer", async (req, res) => {
  const parse = enriquecerSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const usuario = req.usuario!;
  const { laudoId, observacaoId, texto, tipoLaudo, ambiente, sistema, extensao, esclarecimentos } =
    parse.data;

  const achado = await laudoComAcesso(laudoId, usuario);
  if (!achado) return res.status(404).json({ erro: "Laudo não encontrado" });
  const { laudo, acesso } = achado;
  if (!acesso.limites.iaEnriquecimento) return negado(res, acesso, "iaEnriquecimento");
  const plano = acesso.plano;

  /**
   * Fotos na redação (Perito, teste e avulso). Cada anomalia redigida com foto
   * consome UMA leitura — não uma por foto — do teto do mês (assinatura) ou do
   * laudo (teste e avulso). Sem cota, a redação segue só pelo texto e a
   * resposta diz isso; nunca falha por causa da foto.
   */
  const limite = acesso.limites;
  const analisesUsadas = acesso.fotos.usadas;
  const fotosPedidas = (parse.data.imagens ?? []).slice(0, MAX_FOTOS);
  const podeLerFotos =
    limite.iaAnaliseImagem && analisesUsadas < acesso.fotos.limite;
  const imagens = podeLerFotos ? fotosPedidas : [];
  const fotosIgnoradas =
    fotosPedidas.length > 0 && !imagens.length
      ? limite.iaAnaliseImagem
        ? "cota"
        : "plano"
      : undefined;

  if (!texto.trim() && !imagens.length) {
    return res.status(400).json({
      erro:
        fotosIgnoradas === "cota"
          ? "As análises de foto deste mês acabaram. Escreva o que foi observado para redigir esta anomalia."
          : "Escreva o que foi observado primeiro.",
    });
  }

  /**
   * Teto de enriquecimentos por laudo (gratuito: 3).
   *
   * Conta as anomalias JÁ enriquecidas neste laudo, e não um contador à parte:
   * reenriquecer uma que já passou não consome cota nova, e apagar uma devolve
   * a vaga. É o comportamento que o usuário espera de "3 por laudo".
   */
  const teto = limite.enriquecimentosPorLaudo;
  if (Number.isFinite(teto)) {
    const jaEnriquecidas = (Array.isArray(laudo.observacoes) ? laudo.observacoes : []).filter(
      (o) =>
        o &&
        typeof o === "object" &&
        typeof (o as Record<string, unknown>).textoEnriquecido === "string" &&
        (o as Record<string, unknown>).id !== observacaoId,
    ).length;

    if (jaEnriquecidas >= teto) {
      return res.status(403).json({
        erro: `Seu plano permite ${teto} redações automáticas por laudo. Você pode continuar escrevendo as demais manualmente.`,
        recurso: "enriquecimentosPorLaudo",
        plano,
        limite: teto,
        usados: jaEnriquecidas,
      });
    }
  }

  // Esclarecimentos (reenriquecer respondendo às pendências) é do plano Perito.
  if (esclarecimentos && !limite.iaEsclarecimentos) {
    return res.status(403).json({
      erro: "Reescrever com as suas respostas está disponível no Perito e no laudo avulso.",
      recurso: "iaEsclarecimentos",
      plano,
    });
  }

  // A cadeia de modelos já faz as retentativas (sempre para cima). Se todas
  // falharem, devolvemos erro SEM gravar nada — o texto do perito fica intacto.
  let resultado: Record<string, unknown>;
  let legendasSugeridas: string[] = [];
  let analisesDepois = analisesUsadas;
  try {
    const caracterizacao = camposPreenchidos(
      laudo.tipo,
      laudo.respostasTemplate as Record<string, unknown> | null,
    ).map(({ label, valor }) => ({ label, valor }));
    const perfil = PERFIL[laudo.tipo];
    const r = await enriquecerAnomalia(
      {
        texto,
        tipoLaudo,
        ambiente,
        sistema,
        extensao,
        esclarecimentos,
        caracterizacao,
        imagens,
        somenteConstatacao: !perfil.analiseCausal,
      },
      plano,
    );
    resultado = mapearParaObservacao(r, plano, perfil);
    if (imagens.length) {
      legendasSugeridas = (r.dados.legendas ?? []).map((l) => l.trim()).slice(0, imagens.length);
      // Debita só depois do sucesso: falha do provedor não consome cota.
      // O valor gravado (incremento atômico) é o que vale para o saldo: no
      // lote, chamadas paralelas leem o mesmo contador de partida.
      analisesDepois = await debitarFoto(usuario, laudo.id, acesso);
    }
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

  // Persiste no array observacoes do laudo (nunca perder dados).
  // Relê o laudo AGORA, não o lido antes da chamada de IA: na redação em lote
  // várias chamadas correm em paralelo, e gravar o array lido segundos antes
  // desfazia o resultado gravado pela chamada vizinha.
  const atual = await prisma.laudo.findFirst({
    where: { id: laudoId, usuarioId: usuario.id },
    select: { observacoes: true },
  });
  const observacoes = Array.isArray(atual?.observacoes)
    ? [...(atual!.observacoes as Prisma.JsonArray)]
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

  res.json({
    ...resultado,
    // Sugestões para o front aplicar só onde a legenda estiver vazia.
    ...(legendasSugeridas.length ? { legendasSugeridas } : {}),
    fotosLidas: imagens.length,
    ...(fotosIgnoradas ? { fotosIgnoradas } : {}),
    ...(limite.iaAnaliseImagem
      ? {
          analisesRestantes: Math.max(0, acesso.fotos.limite - analisesDepois),
        }
      : {}),
  });
});

// --- POST /api/ia/legenda ---------------------------------------------------

const legendaSchema = z.object({
  /** Laudo da foto: o acesso é do laudo (teste e avulso). Ausente no front antigo. */
  laudoId: z.string().min(1).optional(),
  imagemUrl: urlImagemSchema.optional(),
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
  let plano = usuario.plano;
  if (parse.data.laudoId) {
    const achado = await laudoComAcesso(parse.data.laudoId, usuario);
    if (!achado) return res.status(404).json({ erro: "Laudo não encontrado" });
    if (!achado.acesso.limites.iaLegenda) return negado(res, achado.acesso, "iaLegenda");
    plano = achado.acesso.plano;
  } else if (!LIMITES[usuario.plano].iaLegenda) {
    return res.status(403).json({ erro: "Recurso não disponível no seu plano", recurso: "iaLegenda", plano });
  }

  const ctx = [
    `Tipo de laudo: ${tipoLaudo ?? "laudo técnico"}`,
    sistema ? `Sistema construtivo: ${sistema}` : null,
    ambiente ? `Ambiente/local: ${ambiente}` : null,
    contexto ? `Constatação do perito: ${contexto}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const legenda = await gerarLegendaFoto(ctx, plano);
    res.json({ legenda: legenda.trim() });
  } catch (err) {
    console.error("Erro ao gerar legenda:", err);
    res.status(502).json({ erro: "Falha ao gerar legenda. Tente novamente." });
  }
});

// --- POST /api/ia/conclusao -------------------------------------------------

const conclusaoSchema = z.object({ laudoId: z.string().min(1) });

interface ObsConclusao {
  titulo?: string;
  texto?: string;
  textoEnriquecido?: string;
  criticidade?: string;
  ambiente?: string;
  sistema?: string;
  recomendacao?: string;
}

iaRouter.post("/conclusao", async (req, res) => {
  const parse = conclusaoSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "laudoId obrigatório" });

  const usuario = req.usuario!;
  const achado = await laudoComAcesso(parse.data.laudoId, usuario);
  if (!achado) return res.status(404).json({ erro: "Laudo não encontrado" });
  const { laudo, acesso } = achado;
  if (!acesso.limites.iaConclusao) return negado(res, acesso, "iaConclusao");

  const observacoes = Array.isArray(laudo.observacoes)
    ? (laudo.observacoes as ObsConclusao[])
    : [];
  if (!observacoes.length) {
    return res.status(400).json({ erro: "Adicione observações antes de gerar a conclusão" });
  }

  try {
    const perfil = PERFIL[laudo.tipo];
    const conclusao = await gerarConclusaoLaudo(
      {
        tipo: NOME_LAUDO[laudo.tipo],
        perfil,
        cautelar: laudo.tipo === "VISTORIA_CAUTELAR",
        locacao: laudo.tipo === "VISTORIA_LOCACAO",
        endereco: laudo.endereco,
        dataVistoria: laudo.dataVistoria.toISOString().slice(0, 10),
        // Sem o contexto (obra vizinha, tipo de edificação…) a conclusão
        // presumia fatos — "administração condominial" numa casa — e não
        // tratava do que motivou a vistoria.
        caracterizacao: camposPreenchidos(
          laudo.tipo,
          laudo.respostasTemplate as Record<string, unknown> | null,
        ).map(({ label, valor }) => ({ label, valor })),
      },
      observacoes.map((o) => ({
        titulo: o.titulo,
        texto: o.texto ?? "",
        textoEnriquecido: o.textoEnriquecido,
        criticidade: o.criticidade,
        ambiente: o.ambiente,
        sistema: o.sistema,
        // Recomendação não existe na constatação, mesmo que tenha sido
        // escrita antes desta regra: a conclusão não pode retomá-la.
        recomendacao: perfil.analiseCausal ? o.recomendacao : undefined,
      })),
      acesso.plano,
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

// --- POST /api/ia/analisar-imagem -------------------------------------------

const analiseSchema = z.object({
  /** Laudo da foto: a cota é do laudo no teste e no avulso. Ausente no front antigo. */
  laudoId: z.string().min(1).optional(),
  imagemUrl: urlImagemSchema,
  tipoLaudo: z.string().min(1),
  // O que o perito já escreveu: a análise complementa, não desmente.
  contexto: z
    .object({
      // Texto longo do perito não bloqueia a análise: vai só o começo.
      titulo: z.string().transform((s) => s.slice(0, 200)).optional(),
      texto: z.string().transform((s) => s.slice(0, 4000)).optional(),
      ambiente: z.string().transform((s) => s.slice(0, 200)).optional(),
      sistema: z.string().transform((s) => s.slice(0, 100)).optional(),
    })
    .optional(),
});

/**
 * Lê a fotografia e compõe a ficha da anomalia inteira. Exclusiva do Perito.
 *
 * Não grava nada: devolve o rascunho para o perito conferir contra o que viu
 * em campo. A foto mostra o sintoma, não a história do edifício — aceitar sem
 * revisar seria assinar o que a câmera achou.
 */
iaRouter.post("/analisar-imagem", async (req, res) => {
  const parse = analiseSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const usuario = req.usuario!;
  // Com o laudo, a cota é a dele (mês da conta na assinatura; o próprio laudo
  // no teste e no avulso). Sem o laudo (front antigo), a regra do plano.
  let acesso: Acesso;
  let laudoId: string | null = null;
  if (parse.data.laudoId) {
    const achado = await laudoComAcesso(parse.data.laudoId, usuario);
    if (!achado) return res.status(404).json({ erro: "Laudo não encontrado" });
    acesso = achado.acesso;
    laudoId = achado.laudo.id;
  } else {
    acesso = acessoDoLaudo(usuario, { liberacao: null, primeiraEmissaoEm: null, analisesImagem: 0 });
  }
  if (!acesso.limites.iaAnaliseImagem) return negado(res, acesso, "iaAnaliseImagem");
  const teto = acesso.fotos.limite;
  const usadas = acesso.fotos.usadas;

  if (usadas >= teto) {
    return res.status(429).json({
      erro:
        acesso.fotos.escopo === "laudo"
          ? `Este laudo já usou as ${teto} leituras de foto dele. Os campos continuam abertos para preenchimento manual.`
          : `Você usou as ${teto} análises de imagem deste mês. O limite renova no dia 1º; até lá, os campos continuam abertos para preenchimento manual.`,
      recurso: "analisesImagemPorMes",
      limite: teto,
      usadas,
    });
  }

  try {
    const r = await analisarImagem(
      parse.data.imagemUrl,
      parse.data.tipoLaudo,
      parse.data.contexto,
    );

    // Só debita quando a análise deu certo: falha do provedor não consome cota.
    const depois =
      laudoId || acesso.fotos.escopo === "mes"
        ? await debitarFoto(usuario, laudoId ?? "", acesso)
        : usadas + 1;

    // Constatação: a leitura da foto preenche só o que foi observado.
    const tipo = tipoPeloNome(parse.data.tipoLaudo, NOME_LAUDO);
    const semAnaliseCausal = tipo ? !PERFIL[tipo].analiseCausal : false;
    res.json({
      ...r.dados,
      ...(semAnaliseCausal ? { diagnostico: "", causa_provavel: "", recomendacao: "" } : {}),
      aiModelUsed: r.modelo,
      ...(r.degradado ? { qualidadeDegradada: true } : {}),
      analisesRestantes: Math.max(0, teto - depois),
    });
  } catch (err) {
    console.error("Falha ao analisar imagem:", err instanceof Error ? err.message : err);
    res.status(502).json({
      erro: "Não foi possível analisar a imagem. Tente novamente ou preencha os campos manualmente.",
    });
  }
});
