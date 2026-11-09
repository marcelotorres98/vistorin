import { test } from "node:test";
import assert from "node:assert/strict";
import { dataHoraFoto, montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";

/** Data e hora de cada foto na legenda (layout v9). */

const laudo = (observacoes: unknown[]) =>
  ({
    numeroLaudo: "RF-2026-001",
    tipo: "RELATORIO_FOTOGRAFICO",
    cliente: "Cliente",
    cpfCnpj: null,
    endereco: "Rua X, 1",
    dataVistoria: new Date("2026-11-10"),
    latitude: null,
    longitude: null,
    respostasTemplate: null,
    conteudoGerado: null,
    observacoes,
    usuario: { nome: "Eng.", crea: "CREA 1", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

const registro = {
  id: "a",
  titulo: "Concretagem da laje",
  texto: "laje concretada",
  imagemUrl: "https://x/1.jpg",
  legenda: "Vista geral da laje",
  dataFoto: "2026-11-10T09:15:00",
  imagens: [
    { url: "https://x/2.jpg", legenda: "Detalhe do escoramento", data: "2026-11-10T09:17:42" },
    { url: "https://x/3.jpg", legenda: "Sem data" },
  ],
};

test("legenda traz a data e a hora de cada foto que tem data", () => {
  const html = montarHTML(laudo([registro]), "PERITO", null);
  assert.ok(html.includes("Figura 1 — Vista geral da laje <span class=\"foto-data\">(foto de 10/11/2026, 09:15)</span>"));
  assert.ok(html.includes("(foto de 10/11/2026, 09:17)"));
  assert.ok(html.includes("Figura 3 — Sem data</figcaption>"), "foto sem data não ganha data inventada");
});

test("emissão anterior à v9 não ganha a data", () => {
  const l = laudo([registro]);
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
  e.layoutVersion = 8;
  const html = montarHTML({ ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto, "PERITO", null);
  assert.ok(!html.includes("foto de 10/11/2026"));
});

test("formato da data", () => {
  assert.equal(dataHoraFoto("2026-11-09T14:32:05"), "09/11/2026, 14:32");
  assert.equal(dataHoraFoto("lixo"), null);
  assert.equal(dataHoraFoto(undefined), null);
});
