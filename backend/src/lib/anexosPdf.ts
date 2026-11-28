import { randomUUID } from "node:crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { ehAnexo, romano } from "./pericial.js";

/**
 * Documentos em PDF anexados ao Laudo Pericial (ART, notas fiscais,
 * orçamentos, circulares, livro de ocorrências…).
 *
 * Cada anexo da etapa 3 pode ter fotos e/ou um documento em PDF. O documento
 * fica no bucket PRIVADO do Supabase (o mesmo dos laudos emitidos), nunca com
 * URL pública, e entra no FIM do laudo emitido, depois da assinatura, com uma
 * folha de rosto "ANEXO II — Notas fiscais" antes de cada um — um PDF só para
 * entregar (CPC, art. 473, § 3º; NBR 13752:2024, 7.3.3.4.8-o).
 */

export const LIMITE_ANEXO_MB = 10;
export const LIMITE_ANEXOS_LAUDO_MB = 30;
export const MAX_DOCUMENTOS_LAUDO = 10;

export interface DocumentoAnexo {
  caminho: string;
  nome: string;
  bytes: number;
  paginas: number;
}

/**
 * Caminho no bucket: na pasta do laudo, ao lado das emissões — excluir o
 * laudo apaga também os anexos (apagarPdfsDoLaudo lista a pasta do laudo).
 */
export function novoCaminhoAnexo(laudoId: string): string {
  return `${laudoId}/anexo-${randomUUID()}.pdf`;
}

/** O documento pertence a este laudo (defesa contra caminho forjado no JSON). */
export function caminhoDoLaudo(caminho: unknown, laudoId: string): caminho is string {
  return (
    typeof caminho === "string" &&
    caminho.startsWith(`${laudoId}/anexo-`) &&
    /^[A-Za-z0-9_-]+\/anexo-[0-9a-f-]{36}\.pdf$/.test(caminho)
  );
}

export class PdfInvalido extends Error {}

/** Confere que é um PDF que dá para juntar ao laudo; devolve o número de páginas. */
export async function validarPdf(buf: Buffer): Promise<number> {
  if (buf.length < 8 || buf.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new PdfInvalido("O arquivo não é um PDF.");
  }
  let paginas: number;
  try {
    const doc = await PDFDocument.load(buf, { updateMetadata: false });
    paginas = doc.getPageCount();
  } catch (err) {
    if (/encrypt/i.test(String(err))) {
      throw new PdfInvalido("O PDF está protegido por senha. Salve uma cópia sem senha e anexe de novo.");
    }
    throw new PdfInvalido("Não foi possível ler este PDF. Salve uma nova cópia (Imprimir → Salvar como PDF) e anexe de novo.");
  }
  if (!paginas) throw new PdfInvalido("O PDF não tem páginas.");
  return paginas;
}

/** Documentos anexos do laudo, na ordem e com o numeral do anexo (I, II…). */
export function documentosDoLaudo(
  observacoes: unknown,
  laudoId: string,
): { rotulo: string; titulo: string; documento: DocumentoAnexo }[] {
  const lista = Array.isArray(observacoes) ? observacoes.filter(ehAnexo) : [];
  const docs: { rotulo: string; titulo: string; documento: DocumentoAnexo }[] = [];
  lista.forEach((a, i) => {
    const d = (a as { documento?: DocumentoAnexo }).documento;
    if (d && caminhoDoLaudo(d.caminho, laudoId)) {
      docs.push({
        rotulo: romano(i + 1),
        titulo: ((a as { titulo?: string }).titulo ?? "").trim() || "Documento",
        documento: d,
      });
    }
  });
  return docs;
}

/** Um documento anexo não está mais no armazenamento. */
export class AnexoIndisponivel extends Error {
  constructor(rotulo: string) {
    super(`O documento do Anexo ${rotulo} não está disponível. Remova-o e anexe de novo na etapa 3.`);
  }
}

// Fonte padrão do PDF (WinAnsi): acentos do português e o travessão cabem;
// o resto é trocado por um equivalente simples.
function textoSeguro(t: string): string {
  return t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x20-\x7E -ÿ—–•…]/g, "");
}

/**
 * Junta os documentos ao fim do laudo, cada um precedido de uma folha de
 * rosto com o anexo e o número do laudo.
 */
export async function juntarDocumentos(
  pdfLaudo: Buffer,
  numeroLaudo: string,
  docs: { rotulo: string; titulo: string; documento: DocumentoAnexo }[],
  ler: (caminho: string) => Promise<Buffer | null>,
): Promise<Buffer> {
  const final = await PDFDocument.load(pdfLaudo, { updateMetadata: false });
  const negrito = await final.embedFont(StandardFonts.HelveticaBold);
  const normal = await final.embedFont(StandardFonts.Helvetica);
  const [largura, altura] = [595.28, 841.89]; // A4

  for (const d of docs) {
    const buf = await ler(d.documento.caminho);
    if (!buf) throw new AnexoIndisponivel(d.rotulo);
    const origem = await PDFDocument.load(buf, { updateMetadata: false });

    const rosto = final.addPage([largura, altura]);
    const titulo = textoSeguro(`ANEXO ${d.rotulo}`);
    rosto.drawText(titulo, {
      x: (largura - negrito.widthOfTextAtSize(titulo, 26)) / 2,
      y: altura / 2 + 30,
      size: 26,
      font: negrito,
      color: rgb(0.106, 0.165, 0.29),
    });
    // Título do anexo em até 3 linhas centralizadas.
    const palavras = textoSeguro(d.titulo).split(/\s+/);
    const linhas: string[] = [];
    let linha = "";
    for (const p of palavras) {
      const tentativa = linha ? `${linha} ${p}` : p;
      if (normal.widthOfTextAtSize(tentativa, 15) > largura - 140 && linha) {
        linhas.push(linha);
        linha = p;
      } else linha = tentativa;
    }
    if (linha) linhas.push(linha);
    linhas.slice(0, 3).forEach((l, k) =>
      rosto.drawText(l, {
        x: (largura - normal.widthOfTextAtSize(l, 15)) / 2,
        y: altura / 2 - 8 - k * 22,
        size: 15,
        font: normal,
        color: rgb(0.2, 0.2, 0.25),
      }),
    );
    const rodape = textoSeguro(`Laudo nº ${numeroLaudo} — documento anexo (${d.documento.paginas} ${d.documento.paginas === 1 ? "página" : "páginas"})`);
    rosto.drawText(rodape, {
      x: (largura - normal.widthOfTextAtSize(rodape, 10)) / 2,
      y: 60,
      size: 10,
      font: normal,
      color: rgb(0.35, 0.35, 0.4),
    });

    const paginas = await final.copyPages(origem, origem.getPageIndices());
    for (const p of paginas) final.addPage(p);
  }
  return Buffer.from(await final.save());
}
