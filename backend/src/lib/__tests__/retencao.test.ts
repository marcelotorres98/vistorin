import { test } from "node:test";
import assert from "node:assert/strict";
import { fotosGuardadasAte, fotosVencidas, retencaoDe, somarMeses } from "../retencao.js";
import { idsReferenciados } from "../cloudinaryAdmin.js";
import { mesclarConteudoGerado } from "../conteudoGerado.js";

const emitido = (emitidoEm: string, extra: Record<string, unknown> = {}) => ({
  conclusao: "C",
  emissao: { revisao: 1, emitidoEm, numeroExibido: "IP-2026-001", hash: "h", snapshot: {}, layoutVersion: 5 },
  ...extra,
});

test("6 meses no calendário, inclusive em fim de mês", () => {
  assert.equal(somarMeses(new Date("2026-03-15T12:00:00Z"), 6).toISOString(), "2026-09-15T12:00:00.000Z");
  assert.equal(somarMeses(new Date("2026-08-31T12:00:00Z"), 6).toISOString(), "2027-02-28T12:00:00.000Z");
  assert.equal(somarMeses(new Date("2027-08-31T12:00:00Z"), 6).toISOString(), "2028-02-29T12:00:00.000Z");
});

test("prazo conta da emissão mais recente", () => {
  const g = emitido("2026-11-09T10:00:00.000Z");
  assert.equal(fotosGuardadasAte(g)?.toISOString(), "2027-05-09T10:00:00.000Z");
  assert.equal(fotosVencidas(g, new Date("2027-05-09T09:59:59Z")), false);
  assert.equal(fotosVencidas(g, new Date("2027-05-09T10:00:00Z")), true);
});

test("rascunho e laudo sem registro de emissão não vencem", () => {
  assert.equal(fotosGuardadasAte({ conclusao: "C" }), null);
  assert.equal(fotosVencidas(null, new Date("2099-01-01")), false);
});

test("laudo já processado não vence de novo", () => {
  const g = emitido("2020-01-01T00:00:00.000Z", {
    retencao: { fotosRemovidasEm: "2020-07-01T00:00:00.000Z", imagensApagadas: 3 },
  });
  assert.equal(fotosVencidas(g), false);
  assert.equal(retencaoDe(g)?.imagensApagadas, 3);
});

test("o cliente não grava nem apaga o registro de retenção", () => {
  const atual = { retencao: { fotosRemovidasEm: "2027-01-01T00:00:00.000Z", imagensApagadas: 2 } };
  assert.deepEqual(mesclarConteudoGerado(atual, { retencao: null }).retencao, atual.retencao);
  assert.equal(mesclarConteudoGerado({}, { retencao: { fotosRemovidasEm: "x" } }).retencao, undefined);
});

test("extrai só imagens do app, desta conta", () => {
  const texto = JSON.stringify({
    a: "https://res.cloudinary.com/minha/image/upload/v1786794792/abcdefghij0123456789.jpg",
    b: "https://res.cloudinary.com/minha/image/upload/w_800,q_auto/v1/klmnopqrst0123456789.png",
    c: "https://res.cloudinary.com/minha/image/upload/uvwxyzabcd0123456789",
    outraConta: "https://res.cloudinary.com/outra/image/upload/v1/zzzzzzzzzz0123456789.jpg",
    amostra: "https://res.cloudinary.com/minha/image/upload/v1/samples/cloudinary-icon.png",
    nomeLongo: "https://res.cloudinary.com/minha/image/upload/v1/abcdefghij0123456789xyz.jpg",
  });
  assert.deepEqual(
    [...idsReferenciados(texto, "minha")].sort(),
    ["abcdefghij0123456789", "klmnopqrst0123456789", "uvwxyzabcd0123456789"],
  );
});
