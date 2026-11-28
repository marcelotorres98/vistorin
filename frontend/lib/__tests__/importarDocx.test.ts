import { test } from "node:test";
import assert from "node:assert/strict";
import { importacaoDosBlocos, type Bloco } from "../importarDocx";

test("Word com estilos de título: capítulos pelos títulos, numeração automática devolvida", () => {
  const blocos: Bloco[] = [
    { tipo: "titulo", nivel: 1, texto: "LAUDO TÉCNICO DE ENGENHARIA" }, // título do documento (único)
    { tipo: "linhaTabela", celulas: ["Proprietário", "Fulano"] },
    { tipo: "titulo", nivel: 2, texto: "OBJETO DO LAUDO" },
    { tipo: "paragrafo", texto: "Constatação dos danos." },
    { tipo: "titulo", nivel: 2, texto: "HISTÓRICO DOS FATOS" },
    { tipo: "titulo", nivel: 3, texto: "Primeiro evento" },
    { tipo: "paragrafo", texto: "Queda do muro." },
    { tipo: "titulo", nivel: 3, texto: "2.2. Segundo evento" },
    { tipo: "item", texto: "Inundação do canil", ordem: 1 },
    { tipo: "item", texto: "Erosão do talude" },
    { tipo: "titulo", nivel: 2, texto: "3. CONCLUSÃO" },
    { tipo: "linhaTabela", celulas: ["Serviço", "Valor"] },
    { tipo: "linhaTabela", celulas: ["Terraplanagem", "R$ 14.550,00"] },
  ];
  const r = importacaoDosBlocos(blocos);
  assert.equal(r.modo, "estilos");
  assert.equal(r.preambulo, "LAUDO TÉCNICO DE ENGENHARIA\nProprietário\tFulano");
  assert.deepEqual(
    r.capitulos.map((c) => [c.numeroOriginal, c.tituloOriginal, c.destino]),
    [
      ["1", "OBJETO DO LAUDO", "objeto"],
      ["2", "HISTÓRICO DOS FATOS", "historico"],
      ["3", "CONCLUSÃO", "conclusao"],
    ],
  );
  assert.equal(
    r.capitulos[1].texto,
    "2.1. Primeiro evento\nQueda do muro.\n2.2. Segundo evento\n1) Inundação do canil\n• Erosão do talude",
  );
  assert.equal(r.capitulos[2].texto, "Serviço\tValor\nTerraplanagem\tR$ 14.550,00");
});

test("Word sem estilos de título: separa pela numeração do texto, como na colagem", () => {
  const r = importacaoDosBlocos([
    { tipo: "paragrafo", texto: "1. OBJETO" },
    { tipo: "paragrafo", texto: "Danos no muro." },
    { tipo: "item", texto: "Verificar o muro.", ordem: 1 },
    { tipo: "paragrafo", texto: "2. METODOLOGIA" },
    { tipo: "paragrafo", texto: "Vistoria." },
  ]);
  assert.equal(r.modo, "numeracao");
  assert.deepEqual(r.capitulos.map((c) => c.destino), ["objeto", "metodologia"]);
  assert.match(r.capitulos[0].texto, /• Verificar o muro\./, "lista numerada não vira capítulo");
});
