import type { TipoLaudo } from "@prisma/client";

/**
 * O que cada tipo de laudo É — e, por isso, o que ele pode conter.
 *
 * Até a layoutVersion 5 os seis tipos saíam com o mesmo esqueleto, o da
 * inspeção predial: grau de risco obrigatório, plano de prioridades com prazos
 * e diagnóstico/causa/recomendação em cada ficha. A norma que rege as perícias
 * na construção civil separa as vistorias pelo objetivo, e o conteúdo muda:
 *
 *  - ABNT NBR 13752:2024, 6.4.1 — vistoria de CONSTATAÇÃO: descreve fatos e o
 *    estado do objeto; "não há determinação de causas, responsabilidades e
 *    soluções". A vistoria cautelar de vizinhança é uma modalidade dela
 *    (7.3.3.2.1). Na entrega e recebimento de obra (7.3.3.6.4), indicar
 *    solução de reparo também não é atribuição do perito.
 *  - ABNT NBR 13752:2024, 6.4.3 — vistoria de ANÁLISE DE CAUSALIDADE: apura o
 *    nexo causal e pode apontar consequências e reparos (7.3.3.4.7).
 *  - Inspeção predial: ABNT NBR 16747:2020 e Norma de Inspeção Predial
 *    Nacional do IBAPE (2012) — grau de risco por anomalia e patamares de
 *    prioridade das ações.
 *
 * O grau de risco (IBAPE 2012, item 12) é critério da INSPEÇÃO PREDIAL. Nos
 * demais tipos fica opcional: o perito pode sinalizar risco ao usuário, mas a
 * ferramenta não obriga uma classificação que a modalidade não prevê. Sem plano
 * de prioridades fora da inspeção e da causalidade: prazo de intervenção é
 * solução, e solução não é objeto da constatação.
 *
 * Espelhado em frontend/lib/modalidade.ts — mudar os dois juntos.
 */

export type Modalidade = "inspecao_predial" | "causalidade" | "constatacao" | "registro";

export interface PerfilLaudo {
  modalidade: Modalidade;
  /** Nome do item no editor e no PDF: "Anomalia 01", "Constatação 01"... */
  rotuloItem: string;
  rotuloItemPlural: string;
  grauRisco: "obrigatorio" | "opcional";
  /** Diagnóstico, causa provável e recomendação na ficha. */
  analiseCausal: boolean;
  /** Tabela de prioridades de intervenção, com prazos. */
  planoPrioridades: boolean;
  /**
   * Classificação de cada item quanto à origem (lib/classificacao.ts):
   * IBAPE 2025, 5.4 (inspeção) e NBR 13752:2024, 7.3.3.4.5.1 (causalidade).
   */
  classificaOrigem: boolean;
  /** Quanto à natureza: só na causalidade (NBR 13752:2024, 7.3.3.4.5.2). */
  classificaNatureza: boolean;
  /**
   * Como a classificação de cada item é chamada: "grau" de risco (IBAPE 2012,
   * item 12) ou patamar de "prioridade" (IBAPE 2025, 5.6; NBR 16747, 5.3.7).
   * O dado é o mesmo (`criticidade`); muda o nome e o critério impresso.
   */
  escalaRisco: "grau" | "prioridade";
  /** Concordância: "das Constatações" / "dos Registros". */
  feminino: boolean;
  /** Título da seção dos itens no PDF (v12). */
  tituloItens: string;
  /** Título da seção de caracterização no PDF (v12). */
  tituloCaracterizacao: string;
}

const INSPECAO: PerfilLaudo = {
  modalidade: "inspecao_predial",
  rotuloItem: "Anomalia",
  rotuloItemPlural: "Anomalias",
  grauRisco: "obrigatorio",
  analiseCausal: true,
  planoPrioridades: true,
  classificaOrigem: true,
  classificaNatureza: false,
  escalaRisco: "prioridade",
  feminino: true,
  tituloItens: "Anomalias e Falhas Constatadas",
  tituloCaracterizacao: "Caracterização da Edificação",
};

const CAUSALIDADE: PerfilLaudo = {
  ...INSPECAO,
  modalidade: "causalidade",
  classificaNatureza: true,
  escalaRisco: "grau",
  tituloItens: "Manifestações Patológicas",
};

const CONSTATACAO: PerfilLaudo = {
  modalidade: "constatacao",
  rotuloItem: "Constatação",
  rotuloItemPlural: "Constatações",
  grauRisco: "opcional",
  analiseCausal: false,
  planoPrioridades: false,
  classificaOrigem: false,
  classificaNatureza: false,
  escalaRisco: "grau",
  feminino: true,
  tituloItens: "Constatações",
  tituloCaracterizacao: "Caracterização do Imóvel",
};

const REGISTRO: PerfilLaudo = {
  ...CONSTATACAO,
  modalidade: "registro",
  rotuloItem: "Registro",
  rotuloItemPlural: "Registros",
  feminino: false,
  tituloItens: "Registro Fotográfico",
  tituloCaracterizacao: "Finalidade e Abrangência",
};

export const PERFIL: Record<TipoLaudo, PerfilLaudo> = {
  INSPECAO_PREDIAL: INSPECAO,
  LAUDO_PATOLOGIAS: CAUSALIDADE,
  LAUDO_CONSTATACAO: { ...CONSTATACAO, tituloCaracterizacao: "Caracterização do Objeto" },
  VISTORIA_CAUTELAR: { ...CONSTATACAO, tituloCaracterizacao: "Caracterização do Imóvel e da Obra" },
  ENTREGA_IMOVEL: CONSTATACAO,
  // Locação: constatação do estado na entrada ou na saída (Lei 8.245/1991).
  // A vistoria de locação descreve o imóvel ambiente por ambiente.
  VISTORIA_LOCACAO: {
    ...CONSTATACAO,
    rotuloItem: "Ambiente",
    rotuloItemPlural: "Ambientes",
    feminino: false,
    tituloItens: "Descrição por Ambiente",
  },
  // Entrega e recebimento de obra: constatação + conformidade; indicar
  // reparo não é atribuição do perito (NBR 13752:2024, 7.3.3.6.4).
  // "Ocorrências": anomalias, falhas e não conformidades (NBR 13752, 7.3.3.6.1).
  ENTREGA_OBRA: {
    ...CONSTATACAO,
    rotuloItem: "Ocorrência",
    rotuloItemPlural: "Ocorrências",
    tituloItens: "Ocorrências Constatadas",
  },
  RELATORIO_FOTOGRAFICO: REGISTRO,
  // Laudo pericial: análise de causalidade (NBR 13752:2024, 6.4.3 e 7.3.3.4)
  // com capítulos do perito. Ocorrências classificadas por origem e natureza
  // (7.3.3.4.5); grau de risco opcional; sem plano de prioridades — reparos e
  // custos, quando houver, vão em capítulo próprio (7.3.3.4.7-c).
  LAUDO_PERICIAL: {
    ...CAUSALIDADE,
    rotuloItem: "Ocorrência",
    rotuloItemPlural: "Ocorrências",
    grauRisco: "opcional",
    planoPrioridades: false,
    tituloItens: "Descrição das Ocorrências",
    tituloCaracterizacao: "Caracterização do Objeto",
  },
};

/** Layout a partir do qual o documento segue o perfil do tipo. */
export const VERSAO_PERFIS = 6;
/** Layout a partir do qual o documento traz a classificação de origem e natureza. */
export const VERSAO_CLASSIFICACAO = 8;
/** Layout a partir do qual a inspeção predial segue a norma do IBAPE de 2025. */
export const VERSAO_PRIORIDADE = 11;
/** Layout a partir do qual cada tipo tem nomes de seção e de item próprios. */
export const VERSAO_IDENTIDADE = 12;

/**
 * Perfil com que o documento é renderizado. Emissões anteriores à v6 saíram
 * todas com o esqueleto da inspeção predial e continuam assim — documento
 * emitido não muda.
 */
export function perfilParaRender(tipo: TipoLaudo, versao: number): PerfilLaudo {
  let p = versao < VERSAO_PERFIS ? INSPECAO : PERFIL[tipo];
  if (versao < VERSAO_CLASSIFICACAO) p = { ...p, classificaOrigem: false, classificaNatureza: false };
  if (versao < VERSAO_PRIORIDADE) p = { ...p, escalaRisco: "grau" };
  // Antes da v12 todos os tipos saíam com "Constatações" e "Caracterização da
  // Edificação" (só locação e entrega de obra já diziam "do Imóvel").
  if (versao < VERSAO_IDENTIDADE) {
    const imovel = tipo === "VISTORIA_LOCACAO" || tipo === "ENTREGA_OBRA";
    p = {
      ...p,
      ...(versao >= VERSAO_PERFIS && (imovel || p.rotuloItem === "Ambiente" || p.rotuloItem === "Ocorrência")
        ? { rotuloItem: "Constatação", rotuloItemPlural: "Constatações", feminino: true }
        : {}),
      tituloItens: p.modalidade === "registro" ? "Registro Fotográfico" : "Constatações",
      tituloCaracterizacao: imovel ? "Caracterização do Imóvel" : "Caracterização da Edificação",
    };
  }
  return p;
}

/** "Constatação 01". */
export function rotuloNumerado(perfil: PerfilLaudo, i: number): string {
  return `${perfil.rotuloItem} ${String(i + 1).padStart(2, "0")}`;
}

/**
 * Tipo do laudo a partir do NOME exibido ("Laudo de Constatação"), que é o
 * que o editor manda nas rotas de IA sem laudoId.
 */
export function tipoPeloNome(nome: string, nomes: Record<TipoLaudo, string>): TipoLaudo | null {
  const achado = (Object.keys(nomes) as TipoLaudo[]).find((t) => nomes[t] === nome || t === nome);
  return achado ?? null;
}
