import { test } from "node:test";
import assert from "node:assert/strict";
import { NIVEIS_INSPECAO, fraseAdocaoNivel, normalizarNivel } from "../nivelInspecao.js";
import { contextoNormativo } from "../contextoNormativo.js";
import { PATAMAR_NBR } from "../criticidade.js";

// --- nível de inspeção -------------------------------------------------------

test("são três níveis, conforme a Norma IBAPE 2012 item 6.1", () => {
  assert.deepEqual([...NIVEIS_INSPECAO], ["1", "2", "3"]);
});

test("normaliza as variações que o formulário produz", () => {
  // Este é o valor que o formulário realmente grava — a primeira versão da
  // função devolvia undefined aqui e a seção saía sem nível adotado.
  assert.equal(normalizarNivel("Nível 1 — baixa complexidade"), "1");
  assert.equal(normalizarNivel("Nível 2 — média complexidade"), "2");
  assert.equal(normalizarNivel("Nível 3 — alta complexidade"), "3");

  assert.equal(normalizarNivel("2"), "2");
  assert.equal(normalizarNivel("Nível 2"), "2");
  assert.equal(normalizarNivel("NIVEL 3"), "3");
  assert.equal(normalizarNivel(" 1 "), "1");
  assert.equal(normalizarNivel("4"), undefined);
  assert.equal(normalizarNivel(""), undefined);
  assert.equal(normalizarNivel(null), undefined);
});

test("não confunde outro número da frase com o nível", () => {
  assert.equal(normalizarNivel("Nível 2 — edificação com 3 pavimentos"), "2");
});

test("todas as opções do formulário são reconhecidas", () => {
  // Trava o contrato com frontend/lib/templates/inspecao-predial.ts.
  const opcoes = [
    "Nível 1 — baixa complexidade",
    "Nível 2 — média complexidade",
    "Nível 3 — alta complexidade",
  ];
  assert.deepEqual(opcoes.map(normalizarNivel), ["1", "2", "3"]);
});

test("a frase de adoção nomeia o nível escolhido", () => {
  const f = fraseAdocaoNivel({ nivel: "2" });
  assert.match(f, /NÍVEL 2/);
});

test("a justificativa do perito entra na frase", () => {
  const f = fraseAdocaoNivel({
    nivel: "2",
    justificativa: "visto que se trata de edifício residencial de múltiplos pavimentos",
  });
  assert.match(f, /edifício residencial de múltiplos pavimentos/);
  assert.ok(!f.includes(".."), "não duplica pontuação");
});

test("nível definido pelo contratante gera a ressalva obrigatória da norma", () => {
  const f = fraseAdocaoNivel({ nivel: "1", definidoPeloContratante: true });
  assert.match(f, /determinado pelo contratante/i);
  assert.match(f, /ressalva/i);
  assert.match(f, /não conformidades/i);
});

test("nível definido pelo inspetor não traz ressalva", () => {
  const f = fraseAdocaoNivel({ nivel: "1", definidoPeloContratante: false });
  assert.doesNotMatch(f, /ressalva/i);
});

// --- contexto normativo ------------------------------------------------------

test("o laudo explica os três níveis e marca o adotado", () => {
  const ctx = contextoNormativo({ nivel: "2" });
  assert.equal(ctx.niveis.length, 3);
  assert.deepEqual(ctx.niveis.filter((n) => n.adotado).map((n) => n.nivel), ["2"]);
});

test("sem nível escolhido, o laudo não afirma nenhum", () => {
  const ctx = contextoNormativo({});
  assert.equal(ctx.fraseNivelAdotado, null);
  assert.equal(ctx.niveis.some((n) => n.adotado), false);
});

test("os graus de risco vêm do mais grave ao menos grave", () => {
  const ctx = contextoNormativo({ nivel: "1" });
  assert.deepEqual(ctx.grausRisco.map((g) => g.criticidade), ["critico", "medio", "minimo"]);
  assert.deepEqual(ctx.grausRisco.map((g) => g.rotulo), ["Crítico", "Médio", "Mínimo"]);
});

test("cada grau carrega o patamar de prioridade da NBR correspondente", () => {
  const ctx = contextoNormativo({ nivel: "1" });
  for (const g of ctx.grausRisco) {
    assert.equal(g.patamarNBR, PATAMAR_NBR[g.criticidade]);
  }
});

test("a fonte de cada conceito é nomeada corretamente", () => {
  const ctx = contextoNormativo({ nivel: "1" });
  // Nível de inspeção e grau de risco são do IBAPE; a NBR entra nos patamares.
  assert.match(ctx.fonteDefinicao, /IBAPE/);
  assert.match(ctx.notaPrioridades, /IBAPE/);
  assert.match(ctx.notaPrioridades, /16747/);
  // A NBR não define grau de risco — o texto não pode atribuir isso a ela.
  assert.doesNotMatch(ctx.notaPrioridades, /grau de risco.{0,40}16747/i);
});

test("os critérios de grau de risco não citam a NBR como fonte", () => {
  const ctx = contextoNormativo({ nivel: "1" });
  for (const g of ctx.grausRisco) {
    assert.doesNotMatch(g.criterio, /16747|NBR/);
  }
});
