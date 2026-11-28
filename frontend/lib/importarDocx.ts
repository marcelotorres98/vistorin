import { importarTexto, sugerirDestinos, type Importacao } from "./pericial";

/**
 * Importação de laudo do Word (.docx) para os capítulos do Laudo Pericial.
 *
 * O arquivo é lido no próprio navegador (mammoth): não sobe para o servidor.
 * Do Word vem a ESTRUTURA — os estilos de título ("Título 1", "Título 2"), as
 * tabelas e as listas —, o que a colagem perde. A numeração automática do
 * Word não vem no texto ("1. OBJETO" chega como "OBJETO"): por isso os
 * capítulos saem dos estilos de título, e os subtítulos recebem a numeração
 * de volta (n.1, n.2…).
 */

export type Bloco =
  | { tipo: "titulo"; nivel: number; texto: string }
  | { tipo: "paragrafo"; texto: string }
  | { tipo: "item"; texto: string; ordem?: number }
  | { tipo: "linhaTabela"; celulas: string[] };

export interface ResultadoDocx extends Importacao {
  /** Imagens do documento: não são importadas (vão nos anexos fotográficos). */
  imagens: number;
  /** "estilos": capítulos pelos títulos do Word; "numeracao": pela numeração do texto. */
  modo: "estilos" | "numeracao";
}

const NUMERO_NO_TITULO = /^\s*(\d{1,2})(?:[.)]|\s[-–—])?\s+(\S.*)$/;
const SUBNUMERO = /^\s*\d{1,2}(?:\.\d{1,2})+\.?\s/;

function linhaDoBloco(b: Bloco): string {
  switch (b.tipo) {
    case "titulo":
    case "paragrafo":
      return b.texto;
    case "item":
      return b.ordem ? `${b.ordem}) ${b.texto}` : `• ${b.texto}`;
    case "linhaTabela":
      return b.celulas.join("\t");
  }
}

/**
 * Capítulos a partir dos blocos do documento. O nível de capítulo é o menor
 * nível de título que aparece ao menos duas vezes (um "Título 1" único costuma
 * ser o nome do documento). Sem títulos suficientes, cai na separação pela
 * numeração do texto, como na colagem.
 */
export function importacaoDosBlocos(blocos: Bloco[]): Omit<ResultadoDocx, "imagens"> {
  const contagem = new Map<number, number>();
  for (const b of blocos) if (b.tipo === "titulo") contagem.set(b.nivel, (contagem.get(b.nivel) ?? 0) + 1);
  const nivelCapitulo = [...contagem.entries()].filter(([, n]) => n >= 2).map(([nivel]) => nivel).sort((a, b) => a - b)[0];

  if (nivelCapitulo == null) {
    // Sem estilos de título: as listas numeradas viram "•" para não serem
    // tomadas por capítulos na separação pela numeração.
    const texto = blocos.map((b) => (b.tipo === "item" ? `• ${b.texto}` : linhaDoBloco(b))).join("\n");
    return { ...importarTexto(texto), modo: "numeracao" };
  }

  const capitulos: { numeroOriginal: string; tituloOriginal: string; texto: string }[] = [];
  const preambulo: string[] = [];
  let atual: (typeof capitulos)[number] | null = null;
  let sub = 0;
  let subsub = 0;

  for (const b of blocos) {
    if (b.tipo === "titulo" && b.nivel === nivelCapitulo) {
      const m = b.texto.match(NUMERO_NO_TITULO);
      atual = {
        numeroOriginal: m ? m[1] : String(capitulos.length + 1),
        tituloOriginal: (m ? m[2] : b.texto).trim(),
        texto: "",
      };
      capitulos.push(atual);
      sub = 0;
      subsub = 0;
      continue;
    }
    if (!atual) {
      if (b.tipo !== "titulo" || b.nivel < nivelCapitulo) preambulo.push(linhaDoBloco(b));
      else preambulo.push(b.texto);
      continue;
    }
    let linha = linhaDoBloco(b);
    // Subtítulo sem número (numeração automática do Word): devolve "n.k.".
    if (b.tipo === "titulo" && b.nivel > nivelCapitulo && !SUBNUMERO.test(b.texto)) {
      if (b.nivel === nivelCapitulo + 1) {
        sub++;
        subsub = 0;
        linha = `${atual.numeroOriginal}.${sub}. ${b.texto}`;
      } else {
        subsub++;
        linha = `${atual.numeroOriginal}.${Math.max(sub, 1)}.${subsub}. ${b.texto}`;
      }
    }
    atual.texto += `${linha}\n`;
  }
  return { preambulo: preambulo.join("\n").trim(), capitulos: sugerirDestinos(capitulos), modo: "estilos" };
}

const limpo = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

/** Blocos do HTML que o mammoth gera (no navegador). */
export function blocosDoHtml(doc: Document): { blocos: Bloco[]; imagens: number } {
  const blocos: Bloco[] = [];
  const visitar = (el: Element) => {
    const tag = el.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) {
      const texto = limpo(el.textContent);
      if (texto) blocos.push({ tipo: "titulo", nivel: Number(tag[1]), texto });
      return;
    }
    if (tag === "p") {
      const texto = limpo(el.textContent);
      if (texto) blocos.push({ tipo: "paragrafo", texto });
      return;
    }
    if (tag === "ul" || tag === "ol") {
      let n = 0;
      for (const li of Array.from(el.children)) {
        if (li.tagName.toLowerCase() !== "li") continue;
        // Texto do item sem as sublistas (que viram itens próprios).
        const copia = li.cloneNode(true) as Element;
        copia.querySelectorAll("ul,ol").forEach((x) => x.remove());
        const texto = limpo(copia.textContent);
        if (texto) blocos.push({ tipo: "item", texto, ordem: tag === "ol" ? ++n : undefined });
        li.querySelectorAll(":scope > ul, :scope > ol").forEach(visitar);
      }
      return;
    }
    if (tag === "table") {
      for (const tr of Array.from(el.querySelectorAll("tr"))) {
        const celulas = Array.from(tr.children)
          .filter((c) => /^t[dh]$/i.test(c.tagName))
          .map((c) => limpo(c.textContent));
        if (celulas.some(Boolean)) blocos.push({ tipo: "linhaTabela", celulas });
      }
      return;
    }
    for (const filho of Array.from(el.children)) visitar(filho);
  };
  for (const filho of Array.from(doc.body.children)) visitar(filho);
  return { blocos, imagens: doc.querySelectorAll("img").length };
}

/** Lê o .docx no navegador e separa os capítulos. */
export async function importarDocx(arquivo: File): Promise<ResultadoDocx> {
  const mammoth = await import("mammoth");
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: await arquivo.arrayBuffer() });
  const doc = new DOMParser().parseFromString(html, "text/html");
  const { blocos, imagens } = blocosDoHtml(doc);
  return { ...importacaoDosBlocos(blocos), imagens };
}
