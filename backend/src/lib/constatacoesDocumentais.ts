import { valorResposta } from "../services/camposTemplate.js";

/**
 * Constatações documentais automáticas.
 *
 * "Possui Plano de Manutenção: Não" e "ART de manutenção atualizada: Não" são
 * ACHADOS DE INSPEÇÃO, não células de tabela — e estavam apenas na
 * caracterização, sem referência normativa. Aqui viram constatações com a
 * norma correspondente. O perito pode remover (campo `constatacoesRemovidas`).
 *
 * REGRA CENTRAL: ausência de dado nunca vira constatação negativa.
 * São três fatos tecnicamente diferentes e cada um tem texto próprio:
 *
 *   "Não"                        -> ausência apurada em campo
 *   "Não informado"/"Não verificável" -> não foi possível apurar
 *   ausente/null/""              -> silêncio (o perito não chegou na pergunta)
 *
 * Tratar os dois últimos como o primeiro faria o laudo afirmar que a edificação
 * não possui plano de manutenção sem que ninguém tenha verificado — a mesma
 * classe de falha da criticidade alucinada, e mais insidiosa, porque parece
 * achado legítimo.
 */

export interface ConstatacaoDocumental {
  id: string;
  texto: string;
  norma?: string;
  /** Distingue achado apurado de registro de não-apuração. */
  natureza: "ausencia" | "parcial" | "nao_apurado";
}

interface Regra {
  id: string;
  campo: string;
  norma?: string;
  /** Só os valores listados aqui geram constatação. O resto é silêncio. */
  porValor: Record<string, { natureza: ConstatacaoDocumental["natureza"]; texto: string }>;
}

const REGRAS: Regra[] = [
  {
    id: "plano-manutencao",
    campo: "possuiPlanoManutencao",
    norma: "NBR 5674",
    porValor: {
      Não: {
        natureza: "ausencia",
        texto:
          "Não foi apresentado Plano de Manutenção da edificação. A NBR 5674 estabelece a obrigatoriedade de um sistema de gestão de manutenção documentado, cuja ausência compromete a preservação da vida útil projetada.",
      },
      Parcialmente: {
        natureza: "parcial",
        texto:
          "A edificação dispõe apenas parcialmente de Plano de Manutenção. A NBR 5674 estabelece que a manutenção deve seguir programa documentado, com periodicidade e responsáveis definidos.",
      },
      // Não afirma ausência: registra que o dado não foi apurado.
      "Não informado": {
        natureza: "nao_apurado",
        texto:
          "Não foi possível apurar, no âmbito desta vistoria, a existência de Plano de Manutenção da edificação. Recomenda-se que o solicitante apresente o programa de manutenção previsto na NBR 5674 para avaliação específica.",
      },
    },
  },
  {
    id: "art-manutencao",
    campo: "possuiART",
    porValor: {
      Não: {
        natureza: "ausencia",
        texto:
          "Não foi apresentada Anotação de Responsabilidade Técnica (ART) de manutenção vigente. A ausência de responsável técnico formalmente designado para a manutenção predial fragiliza o controle das atividades executadas na edificação.",
      },
      "Não informado": {
        natureza: "nao_apurado",
        texto:
          "Não foi possível apurar, no âmbito desta vistoria, a existência de Anotação de Responsabilidade Técnica (ART) de manutenção vigente. Recomenda-se que o solicitante apresente a documentação para avaliação específica.",
      },
    },
  },
  {
    // Entrega e recebimento de obra (NBR 13752:2024, 7.3.3.6.5-a cita o
    // manual e os documentos do Anexo A da NBR 14037).
    id: "manual-uso",
    campo: "manualUsoRecebido",
    norma: "NBR 14037",
    porValor: {
      Não: {
        natureza: "ausencia",
        texto:
          "Não foi entregue o manual de uso, operação e manutenção da unidade, cujo conteúdo é estabelecido pela ABNT NBR 14037.",
      },
      "Não informado": {
        natureza: "nao_apurado",
        texto:
          "Não foi possível apurar, no âmbito desta vistoria, a entrega do manual de uso, operação e manutenção da unidade previsto na ABNT NBR 14037.",
      },
    },
  },
  {
    id: "spda",
    campo: "possuiSPDA",
    norma: "NBR 5419",
    porValor: {
      Não: {
        natureza: "ausencia",
        texto:
          "A edificação não dispõe de Sistema de Proteção contra Descargas Atmosféricas (SPDA). A necessidade do sistema deve ser aferida pela análise de risco prevista na NBR 5419.",
      },
      "Não verificável": {
        natureza: "nao_apurado",
        texto:
          "Não foi possível verificar a existência de Sistema de Proteção contra Descargas Atmosféricas (SPDA). Recomenda-se avaliação específica conforme a NBR 5419.",
      },
    },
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

    // valorResposta já normaliza null/undefined para "" e faz trim.
    const valor = valorResposta(respostas, r.campo);
    if (!valor) continue; // campo não respondido: silêncio, não achado negativo

    const regra = r.porValor[valor];
    if (!regra) continue; // "Sim" e qualquer valor desconhecido não geram nada

    saida.push({
      id: r.id,
      texto: regra.texto,
      natureza: regra.natureza,
      ...(r.norma ? { norma: r.norma } : {}),
    });
  }
  return saida;
}
