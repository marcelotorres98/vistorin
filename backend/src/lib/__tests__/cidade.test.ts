import { test } from "node:test";
import assert from "node:assert/strict";
import { cidadeDoEndereco } from "../../services/pdf.js";

/**
 * Endereços reais do banco. A versão anterior devolvia "DF" nos três primeiros
 * e o laudo terminava com um "DF," solto acima da assinatura.
 */
test("extrai cidade e UF dos endereços do autocomplete", () => {
  const casos: [string, string][] = [
    ["SHCS Superquadra Sul 303 - Asa Sul, Brasília - DF, 70336-000, Brasil", "Brasília - DF"],
    ["Shin Ql 5 Conjunto 6 - SHIN QL 5 Conj. 6 - Lago Norte, Brasília - DF, Brasil", "Brasília - DF"],
    ["SQNW 302 B. D - SHCNW Trecho 2 - Plano Piloto, Brasília - DF, 70655-775, Brasil", "Brasília - DF"],
    ["SHCN Superquadra Norte 207 - Asa Norte, Brasília - DF, 70852-000, Brasil", "Brasília - DF"],
  ];
  for (const [endereco, esperado] of casos) {
    assert.equal(cidadeDoEndereco(endereco), esperado, endereco);
  }
});

test("aceita outras capitais e formatos", () => {
  assert.equal(cidadeDoEndereco("Av. Paulista, 1000, São Paulo - SP, 01310-100"), "São Paulo - SP");
  assert.equal(cidadeDoEndereco("Rua X, 10, Belo Horizonte/MG"), "Belo Horizonte - MG");
  assert.equal(cidadeDoEndereco("Rua Y, 5 - Centro, Rio de Janeiro - RJ"), "Rio de Janeiro - RJ");
});

test("nunca devolve a UF sozinha", () => {
  assert.notEqual(cidadeDoEndereco("Brasília - DF"), "DF");
  assert.equal(cidadeDoEndereco("Brasília - DF"), "Brasília - DF");
});

test("sem UF reconhecível, não inventa cidade", () => {
  // Endereço real de um laudo, digitado à mão e sem cidade.
  assert.equal(cidadeDoEndereco("Shin QL 2 Conj 4 Casa 12"), "");
  assert.equal(cidadeDoEndereco(""), "");
  assert.equal(cidadeDoEndereco("Rua sem cidade, 123"), "");
});

test("não confunde sigla que não é UF", () => {
  assert.equal(cidadeDoEndereco("Bloco AB, Rua Z"), "");
});

test("descarta o CEP ao montar o local", () => {
  assert.equal(cidadeDoEndereco("Rua A, 1, 70336-000 Goiânia - GO"), "Goiânia - GO");
});
