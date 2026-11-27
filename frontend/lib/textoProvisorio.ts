import type { ObservacaoItem } from "@/types/laudo";

/**
 * Marcações para completar ("[preencher]", "[data]", "[NOME DO ...]"),
 * espelho de backend/src/lib/textoProvisorio.ts: lá elas bloqueiam a emissão;
 * aqui o perito as vê antes de clicar em gerar.
 */
const MARCACAO =
  /\[\s*(?:preench\w*|inserir|insira|completar|complete|a definir|definir|data|dd\/mm\/aa(?:aa)?|nome[^\]\n]{0,50}|modalidade|n[ºo°]\.?|n[úu]mero[^\]\n]{0,30}|cidade|local|endere[çc]o|valor|r\$[^\]\n]{0,15}|cpf|cnpj|crea[^\]\n]{0,20}|art|x{2,}|\.{3}|…|_{2,})\s*\]/gi;

export function marcacoesProvisorias(textos: unknown[]): string[] {
  const achados = textos.flatMap((t) => (typeof t === "string" && t.includes("[") ? (t.match(MARCACAO) ?? []) : []));
  return [...new Set(achados)];
}

export function textosDoItem(o: ObservacaoItem): unknown[] {
  return [
    o.titulo,
    o.texto,
    o.textoEnriquecido,
    o.diagnostico,
    o.causa,
    o.recomendacao,
    o.legenda,
    ...(o.imagens ?? []).map((im) => im.legenda),
  ];
}

/** Todos os textos dos campos, em qualquer profundidade (capítulos e quesitos do laudo pericial). */
export function textosDasRespostas(r: unknown, profundidade = 0): string[] {
  if (profundidade > 4 || r == null) return [];
  if (typeof r === "string") return [r];
  if (Array.isArray(r)) return r.flatMap((v) => textosDasRespostas(v, profundidade + 1));
  if (typeof r === "object") return Object.values(r as Record<string, unknown>).flatMap((v) => textosDasRespostas(v, profundidade + 1));
  return [];
}

/** Acima disso, um item vira um "documento dentro do item" — melhor dividir. */
export const TEXTO_LONGO_CARACTERES = 6000;
