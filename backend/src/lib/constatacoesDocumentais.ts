import { valorResposta } from "../services/camposTemplate.js";

/**
 * Constatações documentais automáticas.
 *
 * "Possui Plano de Manutenção: Não" e "ART de manutenção atualizada: Não" são
 * ACHADOS DE INSPEÇÃO, não células de tabela — e estavam apenas na
 * caracterização, sem referência normativa. Aqui viram constatações com a
 * norma correspondente. O perito pode remover (campo `constatacoesRemovidas`).
 */

export interface ConstatacaoDocumental {
  id: string;
  texto: string;
  norma?: string;
}

/** Respostas que indicam ausência/irregularidade e viram constatação. */
const REGRAS: {
  id: string;
  campo: string;
  valoresQueGeram: string[];
  texto: (valor: string) => string;
  norma?: string;
}[] = [
  {
    id: "plano-manutencao",
    campo: "possuiPlanoManutencao",
    valoresQueGeram: ["Não", "Parcialmente", "Não informado"],
    norma: "NBR 5674",
    texto: (v) =>
      v === "Parcialmente"
        ? "A edificação dispõe apenas parcialmente de Plano de Manutenção. A NBR 5674 estabelece que a manutenção deve seguir programa documentado, com periodicidade e responsáveis definidos."
        : "Não foi apresentado Plano de Manutenção da edificação. A NBR 5674 estabelece a obrigatoriedade de um sistema de gestão de manutenção documentado, cuja ausência compromete a preservação da vida útil projetada.",
  },
  {
    id: "art-manutencao",
    campo: "possuiART",
    valoresQueGeram: ["Não", "Não informado"],
    texto: () =>
      "Não foi apresentada Anotação de Responsabilidade Técnica (ART) de manutenção vigente. A ausência de responsável técnico formalmente designado para a manutenção predial fragiliza o controle das atividades executadas na edificação.",
  },
  {
    id: "spda",
    campo: "possuiSPDA",
    valoresQueGeram: ["Não", "Não verificável"],
    norma: "NBR 5419",
    texto: (v) =>
      v === "Não verificável"
        ? "Não foi possível verificar a existência de Sistema de Proteção contra Descargas Atmosféricas (SPDA). Recomenda-se avaliação específica conforme a NBR 5419."
        : "A edificação não dispõe de Sistema de Proteção contra Descargas Atmosféricas (SPDA). A necessidade do sistema deve ser aferida pela análise de risco prevista na NBR 5419.",
  },
];

export function constatacoesDocumentais(
  respostas: Record<string, unknown> | null | undefined,
  removidas: string[] = [],
): ConstatacaoDocumental[] {
  if (!respostas) return [];

  const saida: ConstatacaoDocumental[] = [];
  for (const r of REGRAS) {
    if (removidas.includes(r.id)) continue;
    const valor = valorResposta(respostas, r.campo);
    if (!valor || !r.valoresQueGeram.includes(valor)) continue;
    saida.push({ id: r.id, texto: r.texto(valor), ...(r.norma ? { norma: r.norma } : {}) });
  }
  return saida;
}
