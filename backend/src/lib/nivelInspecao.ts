/**
 * Nível de inspeção predial.
 *
 * FONTE: Norma de Inspeção Predial Nacional do IBAPE (2012), itens 4.2 e 6.1.
 * Verificado no texto da norma. A ABNT NBR 16747:2020 NÃO trata de níveis de
 * inspeção — o conceito é exclusivamente do IBAPE, e atribuí-lo à NBR (como o
 * formulário fazia) é atribuição falsa.
 *
 * O nível classifica A INSPEÇÃO, não a edificação e não o risco: mede a
 * complexidade técnica, de manutenção e de operação da edificação e a
 * necessidade de equipe multidisciplinar. É escolhido pelo inspetor predial
 * ANTES do trabalho, e determina a profundidade da vistoria.
 *
 * Não confundir com grau de risco (lib/criticidade.ts), que classifica cada
 * anomalia. Eram a mesma coisa no produto até esta mudança.
 */

export const NIVEIS_INSPECAO = ["1", "2", "3"] as const;
export type NivelInspecao = (typeof NIVEIS_INSPECAO)[number];

export interface DescricaoNivel {
  titulo: string;
  /** Resumo do critério da norma, para o formulário e o laudo. */
  resumo: string;
  /** Formação da equipe exigida no nível (IBAPE 6.1.1–6.1.3). */
  equipe: string;
}

export const NIVEL_INFO: Record<NivelInspecao, DescricaoNivel> = {
  "1": {
    titulo: "Nível 1",
    resumo:
      "Edificações de baixa complexidade técnica, de manutenção e de operação de seus elementos e sistemas construtivos. Normalmente empregado em edificações com planos de manutenção muito simples ou inexistentes.",
    equipe: "Elaborada por profissional habilitado em uma especialidade.",
  },
  "2": {
    titulo: "Nível 2",
    resumo:
      "Edificações de média complexidade técnica, de manutenção e de operação, de padrões construtivos médios e sistemas convencionais. Normalmente empregado em edificações com vários pavimentos, com ou sem plano de manutenção, mas com empresas terceirizadas contratadas para atividades específicas.",
    equipe: "Elaborada por profissionais habilitados em uma ou mais especialidades.",
  },
  "3": {
    titulo: "Nível 3",
    resumo:
      "Edificações de alta complexidade técnica, de manutenção e de operação, de padrões construtivos superiores e sistemas mais sofisticados. Normalmente empregado em edificações com vários pavimentos ou com sistemas construtivos automatizados, que possuam plano de manutenção conforme a ABNT NBR 5674, responsável técnico e ferramentas de gestão da manutenção.",
    equipe:
      "Elaborada por profissionais habilitados de mais de uma especialidade. Neste nível o trabalho pode ser intitulado Auditoria Técnica.",
  },
};

export function ehNivelInspecao(v: unknown): v is NivelInspecao {
  return typeof v === "string" && (NIVEIS_INSPECAO as readonly string[]).includes(v);
}

/**
 * Aceita "2", "Nível 2", "NIVEL 2" e — o que o formulário de fato grava —
 * "Nível 2 — média complexidade".
 *
 * A primeira versão exigia o dígito no FIM da string e devolvia undefined para
 * o valor real do formulário, fazendo a seção normativa sair sem nível adotado.
 * Procura o dígito logo após "nível"; sem isso, um dígito solto na string.
 */
export function normalizarNivel(valor: unknown): NivelInspecao | undefined {
  if (typeof valor !== "string") return undefined;
  const s = valor.trim();
  if (!s) return undefined;

  const comRotulo = s.match(/n[íi]vel\s*([123])\b/i);
  if (comRotulo) return comRotulo[1] as NivelInspecao;

  const soDigito = s.match(/^\s*([123])\s*$/);
  return soDigito ? (soDigito[1] as NivelInspecao) : undefined;
}

/**
 * Frase de adoção do nível, para a seção normativa do laudo.
 *
 * IBAPE 6.1: quando o nível é determinado pelo CONTRATANTE (e não pelo
 * inspetor), isso deve constar do laudo com ressalva sobre eventuais não
 * conformidades entre o nível determinado e as características observadas.
 * A ressalva é obrigatória, então é gerada aqui e não fica a cargo do perito.
 */
export function fraseAdocaoNivel(params: {
  nivel: NivelInspecao;
  justificativa?: string | null;
  definidoPeloContratante?: boolean;
}): string {
  const { nivel, justificativa, definidoPeloContratante } = params;
  const just = justificativa?.trim();

  const base = `O nível de rigor adotado para o presente trabalho é o ${NIVEL_INFO[nivel].titulo.toUpperCase()}${
    just ? `, ${just.replace(/\.$/, "")}` : ""
  }.`;

  if (!definidoPeloContratante) return base;

  return `${base} O nível de inspeção foi determinado pelo contratante. Registra-se a ressalva prevista na Norma de Inspeção Predial Nacional do IBAPE quanto a eventuais não conformidades entre o nível determinado e as características observadas na edificação inspecionada.`;
}
