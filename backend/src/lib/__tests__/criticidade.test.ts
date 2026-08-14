import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CRITICIDADES,
  PATAMAR_NBR,
  ROTULO,
  ehEscalaLegada,
  grauRiscoGeral,
  normalizarCriticidade,
  ordenarPorGravidade,
  prazoRecomendado,
} from "../criticidade.js";

// --- escala normativa --------------------------------------------------------

test("a escala é a da Norma IBAPE 2012: mínimo, médio, crítico", () => {
  assert.deepEqual([...CRITICIDADES], ["minimo", "medio", "critico"]);
  assert.deepEqual(ROTULO, { minimo: "Mínimo", medio: "Médio", critico: "Crítico" });
});

test("cada grau corresponde a um patamar de prioridade da NBR 16747", () => {
  assert.equal(PATAMAR_NBR.critico, 1);
  assert.equal(PATAMAR_NBR.medio, 2);
  assert.equal(PATAMAR_NBR.minimo, 3);
});

// --- grauRiscoGeral: o maior grau presente ------------------------------------

test("grau de risco geral = maior grau presente", () => {
  assert.equal(grauRiscoGeral([{ criticidade: "minimo" }]), "minimo");
  assert.equal(grauRiscoGeral([{ criticidade: "medio" }]), "medio");
  assert.equal(grauRiscoGeral([{ criticidade: "critico" }]), "critico");
});

test("grau de risco geral escolhe o maior entre vários", () => {
  assert.equal(
    grauRiscoGeral([{ criticidade: "minimo" }, { criticidade: "critico" }, { criticidade: "medio" }]),
    "critico",
  );
  // O caso do IP-2026-002: três mínimos não podem virar crítico.
  assert.equal(
    grauRiscoGeral([{ criticidade: "minimo" }, { criticidade: "minimo" }, { criticidade: "minimo" }]),
    "minimo",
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
  assert.equal(grauRiscoGeral([{}, { criticidade: "medio" }, { criticidade: undefined }]), "medio");
});

// --- normalização ------------------------------------------------------------

test("normaliza caixa e acento", () => {
  assert.equal(normalizarCriticidade("Médio"), "medio");
  assert.equal(normalizarCriticidade("CRÍTICO"), "critico");
  assert.equal(normalizarCriticidade(" mínimo "), "minimo");
  assert.equal(normalizarCriticidade(""), undefined);
  assert.equal(normalizarCriticidade(null), undefined);
  assert.equal(normalizarCriticidade(3), undefined);
});

// --- compatibilidade com a escala anterior -----------------------------------

test("valores da escala anterior continuam legíveis", () => {
  assert.equal(normalizarCriticidade("baixa"), "minimo");
  assert.equal(normalizarCriticidade("media"), "medio");
  assert.equal(normalizarCriticidade("critica"), "critico");
});

test("'alta' sobe para crítico — nunca rebaixa risco automaticamente", () => {
  assert.equal(normalizarCriticidade("alta"), "critico");
});

test("ehEscalaLegada identifica o dado antigo sem confundir com o novo", () => {
  assert.equal(ehEscalaLegada("baixa"), true);
  assert.equal(ehEscalaLegada("Alta"), true);
  assert.equal(ehEscalaLegada("minimo"), false);
  assert.equal(ehEscalaLegada("critico"), false);
  assert.equal(ehEscalaLegada(undefined), false);
});

test("laudo antigo continua ordenando corretamente", () => {
  const obs = [
    { id: "a", criticidade: "baixa" },
    { id: "b", criticidade: "critica" },
    { id: "c", criticidade: "media" },
  ];
  assert.deepEqual(ordenarPorGravidade(obs).map((o) => o.id), ["b", "c", "a"]);
});

test("escalas misturadas no mesmo laudo ordenam juntas", () => {
  const obs = [
    { id: "novo-min", criticidade: "minimo" },
    { id: "velho-critica", criticidade: "critica" },
    { id: "novo-medio", criticidade: "medio" },
  ];
  assert.deepEqual(
    ordenarPorGravidade(obs).map((o) => o.id),
    ["velho-critica", "novo-medio", "novo-min"],
  );
});

// --- ordenação de prioridades ------------------------------------------------

test("ordena por gravidade decrescente, estável no empate", () => {
  const obs = [
    { id: "a", criticidade: "minimo" },
    { id: "b", criticidade: "critico" },
    { id: "c", criticidade: "medio" },
    { id: "d", criticidade: "critico" },
  ];
  assert.deepEqual(
    ordenarPorGravidade(obs).map((o) => o.id),
    ["b", "d", "c", "a"],
  );
});

test("ordenação coloca não classificadas por último", () => {
  const obs = [{ id: "x" }, { id: "y", criticidade: "minimo" }];
  assert.deepEqual(
    ordenarPorGravidade(obs).map((o) => o.id),
    ["y", "x"],
  );
});

// --- prazos ------------------------------------------------------------------

test("prazo padrão por grau de risco", () => {
  assert.equal(prazoRecomendado("critico"), "Imediato");
  assert.equal(prazoRecomendado("medio"), "90 dias");
  assert.equal(prazoRecomendado("minimo"), "Próxima manutenção preventiva");
});

test("prazo é sobrescrevível por variável de ambiente", () => {
  process.env.PRAZO_CRITICO = "24 horas";
  assert.equal(prazoRecomendado("critico"), "24 horas");
  delete process.env.PRAZO_CRITICO;
});
