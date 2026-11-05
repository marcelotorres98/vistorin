import {
  normalizarCriticidade,
  ordenarPorGravidade,
  prazoRecomendado,
  ROTULO,
  type Criticidade,
} from "./criticidade.js";

/**
 * Plano de prioridades de intervenção.
 *
 * A metodologia do laudo promete "elaboração de lista de prioridades de
 * intervenção" (NBR 16747 / IBAPE) e essa lista não existia no documento.
 * A ordenação é determinística, por criticidade decrescente — nenhuma IA
 * participa. O prazo vem da tabela por criticidade, mas o perito pode
 * sobrescrever por anomalia.
 */

export interface AnomaliaPrioridade {
  /** Título escrito pelo perito. Identifica a anomalia nas tabelas. */
  titulo?: string;
  texto?: string;
  textoEnriquecido?: string;
  criticidade?: unknown;
  sistema?: string;
  ambiente?: string;
  /** Prazo definido manualmente pelo perito, sobrepõe a tabela. */
  prazoIntervencao?: string;
}

export interface ItemPrioridade {
  /** Número da ficha correspondente (1-based, na ordem original do laudo). */
  numero: number;
  resumo: string;
  sistema: string;
  criticidade: Criticidade | null;
  criticidadeRotulo: string;
  prazo: string;
  /** Posição na fila de intervenção (1 = mais urgente). */
  ordem: number;
}

const RESUMO_MAX = 90;

/**
 * Identificação da anomalia na tabela.
 *
 * O título do perito vence e sai inteiro — foi escrito para identificar, e
 * cortá-lo seria desfigurar o que ele redigiu. Sem título, cai no resumo da
 * descrição, que aí sim precisa de corte.
 */
export function resumirAnomalia(o: AnomaliaPrioridade): string {
  return resumir(o);
}

function resumir(o: AnomaliaPrioridade): string {
  const nome = o.titulo?.trim().replace(/\s+/g, " ");
  if (nome) return nome;

  const t = (o.textoEnriquecido || o.texto || "").trim().replace(/\s+/g, " ");
  if (t.length <= RESUMO_MAX) return t;
  // Corta na última palavra inteira para não truncar no meio de um termo.
  const corte = t.slice(0, RESUMO_MAX);
  // Sem pontuação pendurada antes das reticências ("2 mm,…").
  return corte.slice(0, corte.lastIndexOf(" ") || RESUMO_MAX).replace(/[\s,;:.\-–—]+$/, "") + "…";
}

export function planoDePrioridades(
  observacoes: AnomaliaPrioridade[] | null | undefined,
): ItemPrioridade[] {
  if (!Array.isArray(observacoes)) return [];

  // Guarda o número da ficha antes de reordenar — a tabela referencia o laudo.
  const comNumero = observacoes
    .map((o, i) => ({ o, numero: i + 1 }))
    .filter(({ o }) => (o.textoEnriquecido || o.texto || "").trim().length > 0);

  return ordenarPorGravidade(comNumero.map((x) => ({ ...x, criticidade: x.o.criticidade })))
    .map((x, idx) => {
      const c = normalizarCriticidade(x.o.criticidade);
      return {
        numero: x.numero,
        resumo: resumir(x.o),
        sistema: x.o.sistema?.trim() || "—",
        criticidade: c ?? null,
        criticidadeRotulo: c ? ROTULO[c] : "Não classificada",
        // Prazo do perito vence a tabela; sem classificação não se afirma prazo.
        prazo: x.o.prazoIntervencao?.trim() || (c ? prazoRecomendado(c) : "A definir"),
        ordem: idx + 1,
      };
    });
}
