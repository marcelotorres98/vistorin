import type { TipoLaudo } from "@/types/laudo";

/**
 * O que cada tipo de laudo pode conter. Espelha backend/src/lib/modalidade.ts,
 * que decide o PDF — mudar os dois juntos.
 *
 * ABNT NBR 13752:2024, 6.4.1: a vistoria de constatação descreve o estado do
 * objeto, sem determinar causas, responsabilidades nem soluções. Por isso
 * constatação, cautelar, entrega e relatório fotográfico não têm diagnóstico,
 * causa, recomendação nem prazo de intervenção, e o grau de risco é opcional.
 */

export interface PerfilLaudo {
  modalidade: "inspecao_predial" | "causalidade" | "constatacao" | "registro";
  /** "Anomalia", "Constatação" ou "Registro". */
  rotuloItem: string;
  rotuloItemPlural: string;
  /** Concordância: "removida"/"removido". */
  feminino: boolean;
  grauRisco: "obrigatorio" | "opcional";
  analiseCausal: boolean;
  planoPrioridades: boolean;
  /** Classifica a origem de cada item (IBAPE 2025; NBR 13752 na causalidade). */
  classificaOrigem: boolean;
  /** Classifica a natureza (só causalidade, NBR 13752:2024, 7.3.3.4.5.2). */
  classificaNatureza: boolean;
  /** "grau" de risco (IBAPE 2012) ou patamar de "prioridade" (IBAPE 2025). */
  escalaRisco: "grau" | "prioridade";
}

const INSPECAO: PerfilLaudo = {
  modalidade: "inspecao_predial",
  rotuloItem: "Anomalia",
  rotuloItemPlural: "Anomalias",
  feminino: true,
  grauRisco: "obrigatorio",
  analiseCausal: true,
  planoPrioridades: true,
  classificaOrigem: true,
  classificaNatureza: false,
  escalaRisco: "prioridade",
};

const CONSTATACAO: PerfilLaudo = {
  modalidade: "constatacao",
  rotuloItem: "Constatação",
  rotuloItemPlural: "Constatações",
  feminino: true,
  grauRisco: "opcional",
  analiseCausal: false,
  planoPrioridades: false,
  classificaOrigem: false,
  classificaNatureza: false,
  escalaRisco: "grau",
};

export const PERFIL: Record<TipoLaudo, PerfilLaudo> = {
  "inspecao-predial": INSPECAO,
  "laudo-patologias": { ...INSPECAO, modalidade: "causalidade", classificaNatureza: true, escalaRisco: "grau" },
  "laudo-constatacao": CONSTATACAO,
  "vistoria-cautelar": CONSTATACAO,
  "entrega-imovel": CONSTATACAO,
  // Locação: um item por ambiente. Entrega de obra: ocorrências (anomalias,
  // falhas e não conformidades, NBR 13752 7.3.3.6.1). Espelha o backend.
  "vistoria-locacao": { ...CONSTATACAO, rotuloItem: "Ambiente", rotuloItemPlural: "Ambientes", feminino: false },
  "entrega-obra": { ...CONSTATACAO, rotuloItem: "Ocorrência", rotuloItemPlural: "Ocorrências" },
  "relatorio-fotografico": {
    ...CONSTATACAO,
    modalidade: "registro",
    rotuloItem: "Registro",
    rotuloItemPlural: "Registros",
    feminino: false,
  },
  // Laudo pericial: causalidade (NBR 13752:2024, 7.3.3.4) com capítulos do
  // perito; ocorrências classificadas por origem e natureza, grau opcional.
  "laudo-pericial": {
    ...INSPECAO,
    modalidade: "causalidade",
    rotuloItem: "Ocorrência",
    rotuloItemPlural: "Ocorrências",
    grauRisco: "opcional",
    planoPrioridades: false,
    classificaNatureza: true,
    escalaRisco: "grau",
  },
};

/** Perfil do tipo; tipo desconhecido cai na regra mais estrita. */
export function perfilDe(tipo: TipoLaudo | undefined | null): PerfilLaudo {
  return (tipo && PERFIL[tipo]) || INSPECAO;
}

/** "Constatação 01". */
export function rotuloNumerado(perfil: PerfilLaudo, i: number): string {
  return `${perfil.rotuloItem} ${String(i + 1).padStart(2, "0")}`;
}

/** "constatação" / "constatações", para o meio da frase. */
export function itemMinusculo(perfil: PerfilLaudo, plural = false): string {
  return (plural ? perfil.rotuloItemPlural : perfil.rotuloItem).toLowerCase();
}

/** Concordância de gênero: concordar(p, "redigida", "redigido"). */
export function concordar(perfil: PerfilLaudo, feminino: string, masculino: string): string {
  return perfil.feminino ? feminino : masculino;
}
