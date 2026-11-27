/**
 * Marcações para completar deixadas no texto — "[preencher]", "[data]",
 * "[NOME DO RESPONSÁVEL TÉCNICO]"... Comuns em modelos e em rascunhos feitos
 * com IA. Um laudo saiu emitido com elas (26/11/2026): num documento
 * assinado, nunca podem aparecer.
 *
 * Só conta o que está entre colchetes e parece campo a preencher: "[1]" de
 * uma referência bibliográfica ou "[sic]" não disparam.
 */
const MARCACAO =
  /\[\s*(?:preench\w*|inserir|insira|completar|complete|a definir|definir|data|dd\/mm\/aa(?:aa)?|nome[^\]\n]{0,50}|modalidade|n[ºo°]\.?|n[úu]mero[^\]\n]{0,30}|cidade|local|endere[çc]o|valor|r\$[^\]\n]{0,15}|cpf|cnpj|crea[^\]\n]{0,20}|art|x{2,}|\.{3}|…|_{2,})\s*\]/gi;

export function marcacoesProvisorias(texto: unknown): string[] {
  if (typeof texto !== "string" || !texto.includes("[")) return [];
  return [...new Set(texto.match(MARCACAO) ?? [])];
}

/** Todas as marcações de uma lista de textos, sem repetição. */
export function marcacoesEm(textos: unknown[]): string[] {
  return [...new Set(textos.flatMap(marcacoesProvisorias))];
}
