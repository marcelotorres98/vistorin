import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import {
  AnexoIndisponivel,
  caminhoDoLaudo,
  documentosDoLaudo,
  juntarDocumentos,
  novoCaminhoAnexo,
  PdfInvalido,
  validarPdf,
} from "../anexosPdf.js";

async function pdfCom(paginas: number): Promise<Buffer> {
  const d = await PDFDocument.create();
  for (let i = 0; i < paginas; i++) d.addPage([595, 842]);
  return Buffer.from(await d.save({ useObjectStreams: false }));
}

test("validação: PDF legível devolve as páginas; outro arquivo é recusado", async () => {
  assert.equal(await validarPdf(await pdfCom(3)), 3);
  await assert.rejects(validarPdf(Buffer.from("PK\u0003\u0004 não é pdf")), PdfInvalido);
  await assert.rejects(validarPdf(Buffer.from("%PDF-1.7 quebrado")), PdfInvalido);
});

test("validação: PDF protegido por senha é recusado com mensagem própria", async () => {
  // Um dicionário /Encrypt de verdade no arquivo (o pdf-lib não cifra PDFs).
  const bruto = (await pdfCom(1))
    .toString("latin1")
    .replace("xref", "99 0 obj\n<< /Filter /Standard /V 1 /R 2 >>\nendobj\nxref")
    .replace("trailer\n<<", "trailer\n<<\n/Encrypt 99 0 R");
  await assert.rejects(validarPdf(Buffer.from(bruto, "latin1")), /protegido por senha/);
});

test("caminho: só documentos da pasta do próprio laudo", () => {
  const c = novoCaminhoAnexo("clx123abc");
  assert.ok(caminhoDoLaudo(c, "clx123abc"));
  assert.ok(!caminhoDoLaudo(c, "outrolaudo"));
  assert.ok(!caminhoDoLaudo("clx123abc/R1-123.pdf", "clx123abc"), "o PDF emitido não é anexo");
  assert.ok(!caminhoDoLaudo("clx123abc/anexo-../../x.pdf", "clx123abc"));
});

test("documentos: numeral do anexo conta todos os anexos, com ou sem PDF", () => {
  const c = novoCaminhoAnexo("L1");
  const docs = documentosDoLaudo(
    [
      { id: "o", texto: "ocorrência" },
      { id: "a", papel: "anexo", titulo: "Fotos antigas" },
      { id: "b", papel: "anexo", titulo: "Notas fiscais", documento: { caminho: c, nome: "nf.pdf", bytes: 10, paginas: 2 } },
      { id: "x", papel: "anexo", titulo: "Forjado", documento: { caminho: "L2/anexo-x.pdf", nome: "x", bytes: 1, paginas: 1 } },
    ],
    "L1",
  );
  assert.deepEqual(docs.map((d) => [d.rotulo, d.titulo]), [["II", "Notas fiscais"]]);
});

test("junção: laudo + folha de rosto + páginas do documento, na ordem", async () => {
  const laudo = await pdfCom(4);
  const arquivos = new Map([
    ["L1/anexo-a", await pdfCom(2)],
    ["L1/anexo-b", await pdfCom(3)],
  ]);
  const docs = [
    { rotulo: "II", titulo: "Notas fiscais e orçamentos — serviços emergenciais", documento: { caminho: "L1/anexo-a", nome: "nf.pdf", bytes: 1, paginas: 2 } },
    { rotulo: "III", titulo: "Circular nº 19/2026", documento: { caminho: "L1/anexo-b", nome: "c.pdf", bytes: 1, paginas: 3 } },
  ];
  const final = await juntarDocumentos(laudo, "PE-2026-001", docs, async (c) => arquivos.get(c) ?? null);
  assert.equal((await PDFDocument.load(final)).getPageCount(), 4 + 1 + 2 + 1 + 3);
  await assert.rejects(
    juntarDocumentos(laudo, "PE-2026-001", [{ ...docs[0], documento: { ...docs[0].documento, caminho: "sumiu" } }], async () => null),
    AnexoIndisponivel,
  );
});
