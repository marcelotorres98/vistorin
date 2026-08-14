import { CRITICIDADES, ROTULO, PATAMAR_NBR, type Criticidade } from "./criticidade.js";
import { NIVEIS_INSPECAO, NIVEL_INFO, fraseAdocaoNivel, type NivelInspecao } from "./nivelInspecao.js";

/**
 * Seções de contextualização técnico-normativa do laudo de Inspeção Predial.
 *
 * O laudo precisa explicar ao leitor os dois critérios que aplica ANTES de
 * aplicá-los — é o que faz um laudo de inspeção predial profissional, e é o que
 * transforma "Crítico" de adjetivo em classificação fundamentada.
 *
 * Os textos são resumos redigidos por nós a partir das normas, com citação do
 * item de origem. Não reproduzem o texto normativo: a NBR 16747 é obra
 * protegida e sua reprodução é vedada pela própria ABNT.
 *
 * Duas fontes, dois papéis, verificados no texto:
 *  - IBAPE 2012 → nível de inspeção (4.2, 6.1) e grau de risco (4.4, 12)
 *  - ABNT NBR 16747:2020 → patamares de prioridade das ações (5.3.7).
 *    Não define nível de inspeção nem grau de risco.
 */

export const DEFINICAO_INSPECAO_PREDIAL =
  "análise isolada ou combinada das condições técnicas, de uso e de manutenção da edificação";

/** Descrição do grau de risco, resumida de IBAPE 2012, itens 12.1 a 12.3. */
export const GRAU_RISCO_CRITERIO: Record<Criticidade, string> = {
  critico:
    "Risco de provocar danos contra a saúde e a segurança das pessoas e do meio ambiente; perda excessiva de desempenho e funcionalidade, com possíveis paralisações; aumento excessivo do custo de manutenção e recuperação; comprometimento sensível da vida útil.",
  medio:
    "Risco de provocar a perda parcial de desempenho e funcionalidade da edificação, sem prejuízo à operação direta de sistemas, e deterioração precoce.",
  minimo:
    "Risco de causar pequenos prejuízos à estética ou a atividade programável e planejada, sem incidência ou sem probabilidade de ocorrência dos riscos crítico e médio, além de baixo ou nenhum comprometimento do valor imobiliário.",
};

export interface ItemNivel {
  nivel: NivelInspecao;
  titulo: string;
  resumo: string;
  equipe: string;
  adotado: boolean;
}

export interface ItemGrauRisco {
  criticidade: Criticidade;
  rotulo: string;
  criterio: string;
  patamarNBR: 1 | 2 | 3;
}

export interface ContextoNormativo {
  definicao: string;
  fonteDefinicao: string;
  niveis: ItemNivel[];
  fraseNivelAdotado: string | null;
  grausRisco: ItemGrauRisco[];
  notaPrioridades: string;
}

/**
 * Monta as duas seções. `nivel` ausente devolve a lista sem nenhum adotado e
 * `fraseNivelAdotado` nula — o laudo explica os critérios mas não afirma um
 * nível que o perito não escolheu.
 */
export function contextoNormativo(params: {
  nivel?: NivelInspecao | null;
  justificativa?: string | null;
  definidoPeloContratante?: boolean;
}): ContextoNormativo {
  const { nivel, justificativa, definidoPeloContratante } = params;

  return {
    definicao: DEFINICAO_INSPECAO_PREDIAL,
    fonteDefinicao: "Norma de Inspeção Predial Nacional do IBAPE (2012), item 4.1",

    niveis: NIVEIS_INSPECAO.map((n) => ({
      nivel: n,
      titulo: NIVEL_INFO[n].titulo,
      resumo: NIVEL_INFO[n].resumo,
      equipe: NIVEL_INFO[n].equipe,
      adotado: n === nivel,
    })),

    fraseNivelAdotado: nivel
      ? fraseAdocaoNivel({ nivel, justificativa, definidoPeloContratante })
      : null,

    // Do mais grave ao menos grave, como o laudo apresenta.
    grausRisco: [...CRITICIDADES].reverse().map((c) => ({
      criticidade: c,
      rotulo: ROTULO[c],
      criterio: GRAU_RISCO_CRITERIO[c],
      patamarNBR: PATAMAR_NBR[c],
    })),

    notaPrioridades:
      "Os itens vistoriados são listados em ordem decrescente de grau de risco, do mais crítico ao mínimo, conforme a Norma de Inspeção Predial Nacional do IBAPE (2012), item 13. A cada grau corresponde um patamar de prioridade de intervenção na acepção da ABNT NBR 16747:2020, item 5.3.7.",
  };
}
