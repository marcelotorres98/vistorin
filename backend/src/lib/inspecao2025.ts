import { PATAMAR_NBR, type Criticidade } from "./criticidade.js";

/**
 * Inspeção predial conforme a Norma de Inspeção Predial do IBAPE (2025),
 * que detalha a ABNT NBR 16747:2020 (layout v11).
 *
 * A norma de 2025 não usa mais "grau de risco": as recomendações são
 * organizadas em PATAMARES DE PRIORIDADE (5.6), com o mesmo conteúdo dos
 * patamares da NBR 16747 (5.3.7). O dado guardado continua o mesmo
 * (`criticidade`: critico/medio/minimo) e é exibido como Prioridade 1/2/3 —
 * a correspondência já existia em PATAMAR_NBR.
 *
 * O nível de inspeção (1/2/3), que a norma de 2025 não trata, é mantido por
 * decisão do produto: nada o proíbe, e ele descreve a complexidade do
 * trabalho. Continua citando a norma do IBAPE de 2012, de onde vem.
 *
 * Textos são resumos redigidos por nós, com a fonte; não reproduzem a norma.
 */

export const VERSAO_IBAPE_2025 = 11;

export const FONTE_IBAPE_2025 = "Norma de Inspeção Predial do IBAPE (2025)";

/** Patamares de prioridade — resumo do item 5.6. */
export const PATAMAR_CRITERIO: Record<1 | 2 | 3, string> = {
  1: "Ações necessárias quando a perda de desempenho compromete a saúde dos usuários, a segurança, a funcionalidade com risco de paralisação, a vida útil ou a durabilidade, aumenta expressivamente o custo de manutenção e de recuperação, ou pode gerar riscos ao meio ambiente.",
  2: "Ações necessárias quando a perda de desempenho, real ou potencial, compromete parcialmente a funcionalidade, sem prejuízo à operação e sem comprometer a saúde dos usuários e a segurança.",
  3: "Ações que podem ser planejadas e programadas, quando a perda de desempenho, real ou potencial, não compromete a vida útil nem a durabilidade.",
};

export function rotuloPrioridade(c: Criticidade): string {
  return `Prioridade ${PATAMAR_NBR[c]}`;
}

/** Aspectos da avaliação da manutenção — item 5.7, alíneas a, b e c. */
export const ASPECTOS_MANUTENCAO: { id: string; rotulo: string }[] = [
  { id: "manutProgramaSistemas", rotulo: "Coerência técnica do programa de manutenção com as características, a idade, o uso e a exposição dos sistemas construtivos" },
  { id: "manutProgramaEquipamentos", rotulo: "Coerência do programa de manutenção com os equipamentos instalados e com os dados dos fabricantes" },
  { id: "manutExecucao", rotulo: "Cumprimento das atividades de manutenção, com procedimentos, periodicidades, registros e controles" },
  { id: "manutAtualizacao", rotulo: "Atualização do programa de manutenção ao longo da fase de uso" },
  { id: "manutAcesso", rotulo: "Manutenibilidade: condições de acesso a equipamentos e sistemas" },
  { id: "manutSeguranca", rotulo: "Manutenibilidade: segurança do mantenedor e dos usuários durante a manutenção" },
  { id: "manutNbr5674", rotulo: "Conformidade da gestão de manutenção com a ABNT NBR 5674" },
];

/** Respostas aceitas por aspecto. "Não avaliado" é registro honesto, não falha. */
export const RESULTADOS_MANUTENCAO = ["Atende", "Não atende", "Não avaliado"] as const;
