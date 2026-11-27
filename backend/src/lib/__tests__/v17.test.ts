import { test } from "node:test";
import assert from "node:assert/strict";
import { comQuebras, montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { fotoParaPdf } from "../fotoPdf.js";

/** Layout v17: parágrafos no texto dos itens e fotos mais leves no PDF. */

process.env.CLOUDINARY_URL = "cloudinary://chave:segredo@minhaconta";

const texto = "4. METODOLOGIA\nA elaboração do laudo.\r\n\n\n\nSegundo parágrafo <com> sinal.";
const laudo = {
  numeroLaudo: "LC-2026-001",
  tipo: "LAUDO_CONSTATACAO",
  cliente: "Cliente",
  cpfCnpj: null,
  endereco: "Rua X, 1",
  dataVistoria: new Date("2026-11-10"),
  latitude: null,
  longitude: null,
  respostasTemplate: {},
  conteudoGerado: null,
  observacoes: [{ id: "a", titulo: "Item", texto }],
  usuario: { nome: "Ana", crea: "CREA 1", logoUrl: null, carimboUrl: null, empresaNome: null, emitirComoEmpresa: false },
} as unknown as LaudoCompleto;

const emitidoEm = (versao: number) => {
  const e = registrarEmissao(laudo as unknown as Record<string, unknown>, 0, "PROFISSIONAL");
  e.layoutVersion = versao;
  return { ...laudo, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto;
};

test("quebras: linhas e parágrafos preservados, escapado, sem linhas em branco em excesso", () => {
  assert.equal(
    comQuebras(texto),
    "4. METODOLOGIA<br>A elaboração do laudo.<br><br>Segundo parágrafo &lt;com&gt; sinal.",
  );
});

test("emissão v17: o texto do item sai com as quebras de linha", () => {
  const html = montarHTML(emitidoEm(17), "PROFISSIONAL", null);
  assert.ok(html.includes("4. METODOLOGIA<br>A elaboração do laudo.<br><br>Segundo parágrafo"));
});

test("emissão v16 continua como foi emitida (texto corrido)", () => {
  const html = montarHTML(emitidoEm(16), "PROFISSIONAL", null);
  assert.ok(!html.includes("4. METODOLOGIA<br>"));
  assert.ok(html.includes("4. METODOLOGIA\nA elaboração"));
});

test("fotos do PDF: v17 com 1200 px e qualidade 80; v16 segue com 1600 px", () => {
  const url = "https://res.cloudinary.com/minhaconta/image/upload/v1/a.jpg";
  assert.equal(fotoParaPdf(url, 17), "https://res.cloudinary.com/minhaconta/image/upload/c_limit,w_1200,h_1200,q_80/v1/a.jpg");
  assert.equal(fotoParaPdf(url, 16), "https://res.cloudinary.com/minhaconta/image/upload/c_limit,w_1600,h_1600,q_85/v1/a.jpg");
  assert.equal(fotoParaPdf(url, 15), url);
});
