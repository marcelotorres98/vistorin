import { test } from "node:test";
import assert from "node:assert/strict";
import { mesclarConteudoGerado } from "../conteudoGerado.js";

/**
 * `conteudoGerado` é escrito por vários pontos independentes da tela. Antes do
 * merge, salvar a conclusão apagava as limitações — e apagaria o registro de
 * emissão, destruindo a imutabilidade do laudo emitido.
 */

test("salvar a conclusão preserva os outros campos", () => {
  const atual = { limitacoes: "Ressalva do perito.", artRrt: "ART 123" };
  const r = mesclarConteudoGerado(atual, { conclusao: "Nova conclusão." });
  assert.deepEqual(r, {
    limitacoes: "Ressalva do perito.",
    artRrt: "ART 123",
    conclusao: "Nova conclusão.",
  });
});

test("salvar as limitações preserva a conclusão", () => {
  const r = mesclarConteudoGerado({ conclusao: "C" }, { limitacoes: "L" });
  assert.deepEqual(r, { conclusao: "C", limitacoes: "L" });
});

test("null remove a chave; string vazia não é null", () => {
  const r = mesclarConteudoGerado({ artRrt: "ART 123", conclusao: "C" }, { artRrt: null });
  assert.deepEqual(r, { conclusao: "C" });

  const r2 = mesclarConteudoGerado({ artRrt: "ART 123" }, { artRrt: "" });
  assert.deepEqual(r2, { artRrt: "" });
});

test("o registro de emissão nunca vem do cliente", () => {
  const atual = { conclusao: "C", emissao: { revisao: 1, hash: "abc" } };
  const r = mesclarConteudoGerado(atual, {
    conclusao: "C2",
    emissao: { revisao: 99, hash: "forjado" },
  });
  assert.deepEqual(r.emissao, { revisao: 1, hash: "abc" });
  assert.equal(r.conclusao, "C2");
});

test("cliente não consegue apagar a emissão enviando null", () => {
  const atual = { emissao: { revisao: 1 } };
  const r = mesclarConteudoGerado(atual, { emissao: null });
  assert.deepEqual(r.emissao, { revisao: 1 });
});

test("laudo sem conteudoGerado aceita a primeira escrita", () => {
  assert.deepEqual(mesclarConteudoGerado(null, { conclusao: "C" }), { conclusao: "C" });
  assert.deepEqual(mesclarConteudoGerado(undefined, { conclusao: "C" }), { conclusao: "C" });
});

test("array é substituído inteiro, não concatenado", () => {
  const r = mesclarConteudoGerado(
    { constatacoesRemovidas: ["spda", "art-manutencao"] },
    { constatacoesRemovidas: ["spda"] },
  );
  assert.deepEqual(r.constatacoesRemovidas, ["spda"]);
});

test("restaurar todas as constatações grava lista vazia, não remove a chave", () => {
  const r = mesclarConteudoGerado({ constatacoesRemovidas: ["spda"] }, { constatacoesRemovidas: [] });
  assert.deepEqual(r.constatacoesRemovidas, []);
});

test("não muta o objeto original", () => {
  const atual = { conclusao: "C" };
  mesclarConteudoGerado(atual, { conclusao: "X", limitacoes: "L" });
  assert.deepEqual(atual, { conclusao: "C" });
});
