import { test } from "node:test";
import assert from "node:assert/strict";
import {
  grauRiscoGeral,
  normalizarCriticidade,
  ordenarPorGravidade,
  prazoRecomendado,
} from "../criticidade.js";

// --- grauRiscoGeral: a maior criticidade presente ---------------------------

test("grau de risco geral = maior criticidade presente", () => {
  assert.equal(grauRiscoGeral([{ criticidade: "baixa" }]), "baixa");
  assert.equal(grauRiscoGeral([{ criticidade: "media" }]), "media");
  assert.equal(grauRiscoGeral([{ criticidade: "alta" }]), "alta");
  assert.equal(grauRiscoGeral([{ criticidade: "critica" }]), "critica");
});

test("grau de risco geral escolhe a maior entre várias", () => {
  assert.equal(
    grauRiscoGeral([{ criticidade: "baixa" }, { criticidade: "alta" }, { criticidade: "media" }]),
    "alta",
  );
  assert.equal(
    grauRiscoGeral([{ criticidade: "critica" }, { criticidade: "baixa" }]),
    "critica",
  );
  // O caso do IP-2026-002: três baixas não podem virar alta.
  assert.equal(
    grauRiscoGeral([{ criticidade: "baixa" }, { criticidade: "baixa" }, { criticidade: "baixa" }]),
    "baixa",
  );
});

test("grau de risco geral: caso vazio e não classificado retornam null", () => {
  assert.equal(grauRiscoGeral([]), null);
  assert.equal(grauRiscoGeral(null), null);
  assert.equal(grauRiscoGeral(undefined), null);
  assert.equal(grauRiscoGeral([{ criticidade: undefined }]), null);
  assert.equal(grauRiscoGeral([{}]), null);
});

test("grau de risco geral ignora anomalias sem classificação, mas usa as demais", () => {
  assert.equal(grauRiscoGeral([{}, { criticidade: "media" }, { criticidade: undefined }]), "media");
});

// --- normalização ------------------------------------------------------------

test("normaliza variações vindas da IA", () => {
  assert.equal(normalizarCriticidade("Média"), "media");
  assert.equal(normalizarCriticidade("CRÍTICA"), "critica");
  assert.equal(normalizarCriticidade(" alta "), "alta");
  assert.equal(normalizarCriticidade("mínima"), undefined); // não existe no enum
  assert.equal(normalizarCriticidade(""), undefined);
  assert.equal(normalizarCriticidade(null), undefined);
  assert.equal(normalizarCriticidade(3), undefined);
});

// --- ordenação de prioridades ------------------------------------------------

test("ordena por gravidade decrescente, estável no empate", () => {
  const obs = [
    { id: "a", criticidade: "baixa" },
    { id: "b", criticidade: "critica" },
    { id: "c", criticidade: "media" },
    { id: "d", criticidade: "critica" },
  ];
  assert.deepEqual(
    ordenarPorGravidade(obs).map((o) => o.id),
    ["b", "d", "c", "a"],
  );
});

test("ordenação coloca não classificadas por último", () => {
  const obs = [{ id: "x" }, { id: "y", criticidade: "baixa" }];
  assert.deepEqual(
    ordenarPorGravidade(obs).map((o) => o.id),
    ["y", "x"],
  );
});

// --- prazos ------------------------------------------------------------------

test("prazo padrão por criticidade", () => {
  assert.equal(prazoRecomendado("critica"), "Imediato");
  assert.equal(prazoRecomendado("alta"), "30 dias");
  assert.equal(prazoRecomendado("media"), "90 dias");
  assert.equal(prazoRecomendado("baixa"), "Próxima manutenção preventiva");
});

test("prazo é sobrescrevível por variável de ambiente", () => {
  process.env.PRAZO_ALTA = "15 dias";
  assert.equal(prazoRecomendado("alta"), "15 dias");
  delete process.env.PRAZO_ALTA;
});
