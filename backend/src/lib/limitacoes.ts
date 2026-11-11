import type { TipoLaudo } from "@prisma/client";
import { PERFIL } from "./modalidade.js";

/**
 * Ressalvas e condições limitantes.
 *
 * É a blindagem jurídica do profissional que assina, e item obrigatório do
 * laudo na ABNT NBR 13752:2024 ("pressupostos, ressalvas e condições
 * limitantes", 7.3.3.1.2-d e equivalentes). O texto é padrão editável: o
 * perito pode reescrever por laudo (conteudoGerado.limitacoes), e o padrão
 * pode ser trocado por env sem deploy (LIMITACOES_PADRAO).
 */

/**
 * Lista da layoutVersion ≤ 6. Congelada: vale para laudos emitidos com ela.
 * Dizia "A inspeção teve caráter exclusivamente visual" em todo tipo de
 * laudo — inclusive no de patologias com extração de testemunho e no de
 * constatação feito com termografia.
 */
export const LIMITACOES_ITENS_PADRAO = [
  "A inspeção teve caráter exclusivamente visual e não destrutivo, sem remoção de revestimentos, aberturas ou intervenções na edificação.",
  "Não foram realizados ensaios laboratoriais, provas de carga, sondagens ou testes instrumentados, salvo quando expressamente indicado neste laudo.",
  "As conclusões restringem-se aos elementos acessíveis e efetivamente examinados na data da vistoria. Áreas sem acesso não foram avaliadas.",
  "Eventual documentação técnica não disponibilizada pelo solicitante (projetos, memoriais, laudos anteriores, registros de manutenção) não pôde ser considerada na análise.",
  "As constatações refletem as condições existentes na data da vistoria. Manifestações patológicas podem evoluir, e alterações posteriores no imóvel ou no seu entorno não estão cobertas por este documento.",
  "Este laudo não constitui garantia sobre o desempenho futuro da edificação nem dispensa a manutenção preventiva prevista na NBR 5674.",
];

/** A partir desta layoutVersion as ressalvas são escritas conforme o tipo. */
export const VERSAO_LIMITACOES_POR_TIPO = 7;

/** Métodos que intervêm no material: com eles, "não destrutivo" seria falso. */
const METODOS_DESTRUTIVOS = /testemunho|fenolftale[ií]na|carbonata/i;

function lista(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).map((s) => s.trim()).filter(Boolean);
  if (typeof v === "string" && v.trim()) return [v.trim()];
  return [];
}

/** O laudo relaciona documentos considerados (ou disponibilizados, na IP). */
function temDocumentos(respostas: Record<string, unknown> | null | undefined): boolean {
  return lista(respostas?.documentosConsiderados).length > 0 || lista(respostas?.documentosAnalisados).length > 0;
}

/**
 * Ressalvas padrão do laudo, conforme o tipo e o que o perito informou.
 * Só afirma o que vale para o laudo: método destrutivo declarado muda a
 * primeira frase; teste de funcionamento entra só na entrega.
 */
export function limitacoesDoTipo(
  tipo: TipoLaudo,
  respostas: Record<string, unknown> | null | undefined,
  versao = Infinity,
): string[] {
  const perfil = PERFIL[tipo];
  const trabalho = perfil.modalidade === "inspecao_predial" ? "A inspeção" : "A vistoria";
  // v14: o relatório fotográfico não é laudo, e a locação não avalia o
  // desempenho da edificação — as frases genéricas não lhes servem.
  const v14 = versao >= 14;
  const relatorio = v14 && tipo === "RELATORIO_FOTOGRAFICO";
  const locacao = v14 && tipo === "VISTORIA_LOCACAO";
  const doc = relatorio ? "neste relatório" : "neste laudo";
  const metodos = [
    ...lista(respostas?.ensaiosRealizados),
    ...lista(respostas?.metodologiaUtilizada),
    ...(versao >= 15 ? lista(respostas?.verificacoesComplementares) : []),
  ];
  const destrutivo = metodos.some((m) => METODOS_DESTRUTIVOS.test(m));
  const instrumentos = metodos.some((m) => !/inspe[cç][aã]o visual|registro fotogr/i.test(m));

  const itens: string[] = [
    destrutivo
      ? `${trabalho} baseou-se em inspeção visual, complementada pelos métodos e ensaios indicados ${doc}. Fora dos pontos em que esses ensaios foram executados, não houve remoção de revestimentos, aberturas ou intervenções na edificação.`
      : `${trabalho} teve caráter não destrutivo e baseou-se em inspeção visual${instrumentos ? ` e nos instrumentos indicados ${doc}` : ""}, sem remoção de revestimentos, aberturas ou intervenções na edificação.`,
    `Não foram realizados ensaios laboratoriais, provas de carga, sondagens ou outros testes além dos expressamente indicados ${doc}.`,
  ];

  if (tipo === "ENTREGA_IMOVEL" || tipo === "ENTREGA_OBRA" || tipo === "VISTORIA_LOCACAO") {
    // NBR 13752:2024, 7.3.3.6.5-c: teste de simples funcionamento não se
    // confunde com ensaio de desempenho nem com comissionamento.
    itens.push(
      "As instalações e os equipamentos, quando verificados, foram submetidos apenas a testes de simples funcionamento, que não equivalem a ensaios de desempenho, comissionamento ou procedimentos de início de operação dos sistemas.",
    );
  }

  // Cautelar (v10): abrangência, nível e acesso — NBR 13752:2024, 7.3.3.2.2, e
  // Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025), itens 5 e 6.
  if (tipo === "VISTORIA_CAUTELAR" && versao >= 10) {
    itens.push(
      "A área de abrangência da vistoria, e portanto os imóveis vistoriados, foi definida pelo contratante. Imóveis não vistoriados não estão cobertos por este laudo.",
    );
    const nivel = typeof respostas?.nivelVistoria === "string" ? respostas.nivelVistoria : "";
    if (/^Nível 1/.test(nivel)) {
      itens.push("Vistoria de nível 1: as constatações limitam-se às características externas do imóvel.");
    }
    const acesso = typeof respostas?.autorizacaoAcesso === "string" ? respostas.autorizacaoAcesso : "";
    if (/recusado|ausente/i.test(acesso)) {
      itens.push(
        `Não houve acesso ao interior do imóvel (${acesso.toLowerCase()}); as constatações limitam-se ao que pôde ser observado externamente.`,
      );
    }
  }

  const naoTestados =
    typeof respostas?.itensNaoTestados === "string" ? respostas.itensNaoTestados.trim() : "";
  if (naoTestados) {
    const itensTexto = naoTestados
      .split("\n")
      .map((l) => l.trim().replace(/[.;]+$/, ""))
      .filter(Boolean)
      .join("; ");
    itens.push(`Instalações e equipamentos não testados: ${itensTexto}.`);
  }

  itens.push(
    relatorio
      ? "Os registros restringem-se aos elementos aparentes e acessíveis na data da vistoria."
      : "As constatações restringem-se aos elementos aparentes, acessíveis e efetivamente examinados na data da vistoria. Áreas sem acesso não foram avaliadas.",
  );
  // v14: o relatório fotográfico não analisa documentos — a frase não cabe.
  if (!relatorio) {
    itens.push(
      // v13: com documentos relacionados no laudo, a frase genérica ("não
      // disponibilizada… não pôde ser considerada") contradizia a lista.
      versao >= 13 && temDocumentos(respostas)
        ? "Somente os documentos relacionados neste laudo foram considerados; outra documentação técnica (projetos, memoriais, manuais, laudos anteriores, registros de manutenção) não foi analisada."
        : "Documentação técnica não disponibilizada pelo solicitante (projetos, memoriais, manuais, laudos anteriores, registros de manutenção) não pôde ser considerada.",
    );
  }

  const clima = typeof respostas?.condicoesClimaticas === "string" ? respostas.condicoesClimaticas.trim() : "";
  if (clima) {
    itens.push(
      `Condição climática no momento da vistoria: ${clima.toLowerCase()}. Manifestações associadas à presença de água podem não se evidenciar em todas as condições climáticas.`,
    );
  }

  itens.push(
    locacao || relatorio
      ? "O documento retrata as condições existentes na data da vistoria; alterações posteriores não estão cobertas por ele."
      : "O documento retrata as condições existentes na data da vistoria. Manifestações patológicas podem evoluir, e alterações posteriores no imóvel ou no seu entorno não estão cobertas por ele.",
  );

  // Inspeção predial (v11): o que ela não é — IBAPE 2025, item 4.
  if (tipo === "INSPECAO_PREDIAL" && versao >= 11) {
    itens.push(
      "A inspeção predial não se destina à apuração de nexos causais e responsabilidades, nem atesta a segurança ou a habitabilidade da edificação, e não substitui as inspeções periódicas do programa de manutenção previstas na ABNT NBR 5674.",
    );
  }

  if (perfil.analiseCausal) {
    // Causa e recomendação só existem nestes tipos — a ressalva também.
    itens.push(
      "As causas apontadas como prováveis decorrem dos elementos disponíveis na vistoria; a sua confirmação, quando indicada, depende das investigações e ensaios recomendados.",
    );
  }

  // v14: garantia de desempenho e NBR 5674 não dizem respeito à locação
  // nem a um registro fotográfico.
  if (!locacao && !relatorio) {
    itens.push(
      "Este laudo não constitui garantia sobre o desempenho futuro da edificação nem dispensa a manutenção prevista na ABNT NBR 5674.",
    );
  }
  return itens;
}

/** Itens padrão: override por env (um item por linha), ou o padrão do tipo. */
export function limitacoesPadrao(
  tipo?: TipoLaudo,
  respostas?: Record<string, unknown> | null,
  versao = VERSAO_LIMITACOES_POR_TIPO,
): string[] {
  const env = process.env.LIMITACOES_PADRAO?.trim();
  if (env) {
    return env
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  }
  if (!tipo || versao < VERSAO_LIMITACOES_POR_TIPO) return LIMITACOES_ITENS_PADRAO;
  return limitacoesDoTipo(tipo, respostas, versao);
}

/**
 * Texto final da seção: o que o perito escreveu, ou o padrão do tipo.
 * `areasNaoAcessadas` vem do formulário e entra como item extra — é o dado
 * que mais protege o profissional.
 */
export function montarLimitacoes(params: {
  textoDoPerito?: string | null;
  areasNaoAcessadas?: string | null;
  tipo?: TipoLaudo;
  respostas?: Record<string, unknown> | null;
  versao?: number;
}): { itens: string[]; personalizado: boolean } {
  const custom = params.textoDoPerito?.trim();
  if (custom) {
    return {
      itens: custom.split("\n").map((l) => l.trim()).filter(Boolean),
      personalizado: true,
    };
  }

  const itens = [...limitacoesPadrao(params.tipo, params.respostas, params.versao)];
  const areas = params.areasNaoAcessadas?.trim();
  if (areas) {
    itens.push(`Áreas não acessadas durante a vistoria: ${areas}`);
  }
  return { itens, personalizado: false };
}
