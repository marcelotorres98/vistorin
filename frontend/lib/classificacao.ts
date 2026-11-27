import type { TipoLaudo } from "@/types/laudo";

/**
 * Classificação das ocorrências quanto à origem e à natureza. Espelha
 * backend/src/lib/classificacao.ts (que valida e imprime) — mudar os dois juntos.
 *
 * Inspeção predial: origem (IBAPE 2025, 5.4). Patologias: origem e natureza
 * (NBR 13752:2024, 7.3.3.4.5). A classificação é do perito; a IA não sugere.
 */

export type Origem =
  | "anomalia_endogena"
  | "anomalia_exogena"
  | "anomalia_funcional"
  | "falha_uso"
  | "falha_operacao"
  | "falha_manutencao"
  | "caso_fortuito"
  | "forca_maior"
  | "nao_classificavel";

export type Natureza =
  | "vicio_aparente"
  | "vicio_oculto"
  | "vicio_informacao_tecnica"
  | "defeito"
  | "avaria"
  | "mutilacao"
  | "deterioracao"
  | "decrepitude"
  | "fenomenos_naturais";

export const ORIGEM_INFO: Record<Origem, { label: string; ajuda: string }> = {
  anomalia_endogena: { label: "Anomalia endógena", ajuda: "Origem em projeto, especificação de materiais ou execução." },
  anomalia_exogena: { label: "Anomalia exógena", ajuda: "Origem em fatores externos ou provocada por terceiros." },
  anomalia_funcional: { label: "Anomalia funcional", ajuda: "Término da vida útil, decrepitude ou obsolescência." },
  falha_uso: { label: "Falha de uso", ajuda: "Perda de desempenho por uso inadequado." },
  falha_operacao: { label: "Falha de operação", ajuda: "Perda de desempenho por operação inadequada." },
  falha_manutencao: { label: "Falha de manutenção", ajuda: "Manutenção inadequada ou inexistente." },
  caso_fortuito: { label: "Caso fortuito", ajuda: "Evento imprevisível." },
  forca_maior: { label: "Força maior", ajuda: "Evento inevitável." },
  nao_classificavel: {
    label: "Não classificável sem aprofundar o diagnóstico",
    ajuda: "Indique na recomendação o ensaio ou a investigação necessária.",
  },
};

export const NATUREZA_INFO: Record<Natureza, { label: string; ajuda: string }> = {
  vicio_aparente: { label: "Vício aparente", ajuda: "Fácil e visualmente constatável." },
  vicio_oculto: { label: "Vício oculto", ajuda: "Não aparente, ou manifestado ao longo do tempo." },
  vicio_informacao_tecnica: { label: "Vício de informação técnica", ajuda: "Falha nos manuais e documentos entregues." },
  defeito: { label: "Defeito", ajuda: "Afeta solidez e segurança, ou ameaça a saúde e a segurança do usuário." },
  avaria: { label: "Avaria", ajuda: "Estrago causado por agente externo." },
  mutilacao: { label: "Mutilação", ajuda: "Retirada de elementos originalmente existentes." },
  deterioracao: { label: "Deterioração", ajuda: "Desgaste precoce." },
  decrepitude: { label: "Decrepitude", ajuda: "Desgaste por envelhecimento natural." },
  fenomenos_naturais: { label: "Fenômenos naturais", ajuda: "Decorrente de fenômenos da natureza." },
};

const ORIGENS_IBAPE: Origem[] = [
  "anomalia_endogena",
  "anomalia_exogena",
  "anomalia_funcional",
  "falha_uso",
  "falha_operacao",
  "falha_manutencao",
  "nao_classificavel",
];

/** Origens oferecidas em cada tipo (o IBAPE não prevê caso fortuito e força maior). */
export function origensDoTipo(tipo: TipoLaudo): Origem[] {
  if (tipo === "inspecao-predial") return ORIGENS_IBAPE;
  if (tipo === "laudo-patologias" || tipo === "laudo-pericial") {
    return [...ORIGENS_IBAPE.slice(0, 6), "caso_fortuito", "forca_maior", "nao_classificavel"];
  }
  return [];
}

export const NATUREZAS = Object.keys(NATUREZA_INFO) as Natureza[];
