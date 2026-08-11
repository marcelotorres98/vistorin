import { createHash } from "node:crypto";
import { normalizarCriticidade } from "./criticidade.js";

/**
 * Invalidação da conclusão.
 *
 * A conclusão é escrita a partir das anomalias. Se qualquer anomalia for
 * incluída, removida, reclassificada ou reescrita, a conclusão deixa de
 * corresponder ao laudo — e um laudo assinado que se contradiz é passivo
 * jurídico. Guardamos um hash da fonte junto da conclusão e comparamos no
 * export.
 */

interface ObsFonte {
  id?: unknown;
  texto?: unknown;
  textoEnriquecido?: unknown;
  criticidade?: unknown;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * Hash sobre id + criticidade + texto de cada anomalia, na ordem em que
 * aparecem. Reordenar altera o hash de propósito: a conclusão referencia
 * anomalias por número, então a ordem é significativa.
 */
export function hashFonteConclusao(observacoes: ObsFonte[] | null | undefined): string {
  const lista = Array.isArray(observacoes) ? observacoes : [];
  const fonte = lista
    .map((o) =>
      [
        str(o?.id),
        normalizarCriticidade(o?.criticidade) ?? "",
        str(o?.textoEnriquecido) || str(o?.texto),
      ].join("|"),
    )
    .join("\n");

  return createHash("sha256").update(fonte).digest("hex");
}

/**
 * A conclusão está desatualizada?
 *
 * Retrocompatibilidade: laudos antigos têm conclusão mas não têm hash. Nesse
 * caso NÃO tratamos como stale — não dá para saber se mudou, e bloquear
 * retroativamente quebraria laudos legítimos já em uso. O hash passa a existir
 * a partir da próxima geração de conclusão.
 */
export function conclusaoEstaStale(params: {
  conclusao?: string | null;
  hashArmazenado?: string | null;
  observacoes: ObsFonte[] | null | undefined;
}): boolean {
  const { conclusao, hashArmazenado, observacoes } = params;
  if (!conclusao?.trim()) return false; // sem conclusão não há o que invalidar
  if (!hashArmazenado) return false; // laudo anterior ao versionamento
  return hashArmazenado !== hashFonteConclusao(observacoes);
}
