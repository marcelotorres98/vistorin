import type { TipoLaudo } from "@prisma/client";

/**
 * Classificação das ocorrências quanto à ORIGEM e à NATUREZA.
 *
 * Duas normas pedem a mesma coisa com listas ligeiramente diferentes:
 *
 *  - Laudo de patologias = vistoria de análise de causalidade, ABNT NBR
 *    13752:2024, 7.3.3.4.5: classificação obrigatória quanto à origem
 *    (anomalia endógena, exógena ou funcional; falha de uso, de manutenção
 *    ou de operação; caso fortuito; força maior) e quanto à natureza (vício
 *    aparente, oculto ou de informação técnica; defeito; avaria; mutilação;
 *    deterioração; decrepitude; fenômenos naturais). Item j do laudo.
 *  - Inspeção predial = Norma de Inspeção Predial do IBAPE (2025), 5.4 e item
 *    i do laudo: classificação quanto à origem em anomalia construtiva ou
 *    endógena, exógena, funcional, ou falha de uso, operação ou manutenção.
 *    Quando a classificação depender de ensaio ou aprofundamento de
 *    diagnóstico, a norma admite deixá-la para as recomendações — daí a
 *    opção "não classificável".
 *
 * A classificação é do perito: a IA não sugere. As definições impressas no
 * laudo são resumos redigidos por nós, com a fonte; não reproduzem as normas.
 */

export const ORIGENS = [
  "anomalia_endogena",
  "anomalia_exogena",
  "anomalia_funcional",
  "falha_uso",
  "falha_operacao",
  "falha_manutencao",
  "caso_fortuito",
  "forca_maior",
  "nao_classificavel",
] as const;
export type Origem = (typeof ORIGENS)[number];

export const NATUREZAS = [
  "vicio_aparente",
  "vicio_oculto",
  "vicio_informacao_tecnica",
  "defeito",
  "avaria",
  "mutilacao",
  "deterioracao",
  "decrepitude",
  "fenomenos_naturais",
] as const;
export type Natureza = (typeof NATUREZAS)[number];

export const ROTULO_ORIGEM: Record<Origem, string> = {
  anomalia_endogena: "Anomalia endógena",
  anomalia_exogena: "Anomalia exógena",
  anomalia_funcional: "Anomalia funcional",
  falha_uso: "Falha de uso",
  falha_operacao: "Falha de operação",
  falha_manutencao: "Falha de manutenção",
  caso_fortuito: "Caso fortuito",
  forca_maior: "Força maior",
  nao_classificavel: "Não classificável sem aprofundamento de diagnóstico",
};

export const ROTULO_NATUREZA: Record<Natureza, string> = {
  vicio_aparente: "Vício aparente",
  vicio_oculto: "Vício oculto",
  vicio_informacao_tecnica: "Vício de informação técnica",
  defeito: "Defeito",
  avaria: "Avaria",
  mutilacao: "Mutilação",
  deterioracao: "Deterioração",
  decrepitude: "Decrepitude",
  fenomenos_naturais: "Fenômenos naturais",
};

/** Resumos das definições (NBR 13752:2024, seção 3; IBAPE 2025, seção 3). */
export const DEFINICAO_ORIGEM: Partial<Record<Origem, string>> = {
  anomalia_endogena: "originada em projeto, especificação de materiais ou execução.",
  anomalia_exogena: "originada em fatores externos à edificação ou provocada por terceiros.",
  anomalia_funcional: "originada no término da vida útil, na decrepitude ou na obsolescência.",
  falha_uso: "perda de desempenho decorrente de uso inadequado.",
  falha_operacao: "perda de desempenho decorrente de operação inadequada.",
  falha_manutencao: "perda de desempenho decorrente de manutenção inadequada ou inexistente.",
  nao_classificavel: "a origem depende de ensaios ou de aprofundamento de diagnóstico, indicados na recomendação.",
};

export const DEFINICAO_NATUREZA: Partial<Record<Natureza, string>> = {
  vicio_aparente: "vício fácil e visualmente constatável.",
  vicio_oculto: "vício não aparente, verificável somente por profissional, ou que se manifestou ao longo do tempo.",
  vicio_informacao_tecnica: "ausência ou deficiência de informação técnica nos manuais e documentos entregues ao usuário.",
  defeito: "anomalia ou falha relacionada à solidez e à segurança da construção, ou que ameaça a saúde e a segurança do usuário.",
  avaria: "estrago físico ocasionado por agente externo.",
  mutilacao: "retirada de sistemas, elementos ou componentes originalmente existentes.",
  deterioracao: "desgaste precoce da construção ou de suas partes.",
  decrepitude: "desgaste decorrente do envelhecimento natural, em condições normais de uso e manutenção.",
};

/** Origens admitidas em cada tipo (o IBAPE não prevê caso fortuito e força maior). */
export const ORIGENS_POR_TIPO: Partial<Record<TipoLaudo, readonly Origem[]>> = {
  LAUDO_PATOLOGIAS: ORIGENS,
  // Pericial: a mesma classificação da causalidade (NBR 13752:2024, 7.3.3.4.5.1).
  LAUDO_PERICIAL: ORIGENS,
  INSPECAO_PREDIAL: [
    "anomalia_endogena",
    "anomalia_exogena",
    "anomalia_funcional",
    "falha_uso",
    "falha_operacao",
    "falha_manutencao",
    "nao_classificavel",
  ],
};

export function ehOrigem(v: unknown): v is Origem {
  return typeof v === "string" && (ORIGENS as readonly string[]).includes(v);
}

export function ehNatureza(v: unknown): v is Natureza {
  return typeof v === "string" && (NATUREZAS as readonly string[]).includes(v);
}
