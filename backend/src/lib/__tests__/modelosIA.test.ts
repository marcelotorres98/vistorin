import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cadeiaEnriquecimento,
  cadeiaConclusao,
  custoUSD,
  MODELO_ENRICH_DEFAULT,
  MODELO_ENRICH_PREMIUM,
  MODELO_CONCLUSAO,
} from "../modelosIA.js";

test("mapa de planos: enriquecimento", () => {
  assert.equal(cadeiaEnriquecimento("GRATUITO")[0].modelo, MODELO_ENRICH_DEFAULT);
  assert.equal(cadeiaEnriquecimento("PROFISSIONAL")[0].modelo, MODELO_ENRICH_PREMIUM);
  assert.equal(cadeiaEnriquecimento("PERITO")[0].modelo, MODELO_ENRICH_PREMIUM);
});

test("conclusão usa o modelo premium em todos os planos", () => {
  assert.equal(cadeiaConclusao()[0].modelo, MODELO_CONCLUSAO);
  assert.equal(MODELO_CONCLUSAO, MODELO_ENRICH_PREMIUM);
});

test("fallback do Gratuito nunca desce de modelo", () => {
  for (const plano of ["GRATUITO"] as const) {
    const cadeia = cadeiaEnriquecimento(plano);
    assert.equal(cadeia[0].modelo, MODELO_ENRICH_DEFAULT);
    assert.equal(cadeia[1].modelo, MODELO_ENRICH_PREMIUM, "deve subir, não descer");
    assert.ok(!cadeia.some((c) => c.degradado), "não há degradação: só sobe");
  }
});

test("Perito e Profissional tentam o premium duas vezes antes de degradar", () => {
  for (const c of [cadeiaEnriquecimento("PERITO"), cadeiaEnriquecimento("PROFISSIONAL")]) {
  assert.equal(c.length, 3);
  assert.deepEqual(
    c.map((x) => [x.modelo, x.degradado]),
    [
      [MODELO_ENRICH_PREMIUM, false],
      [MODELO_ENRICH_PREMIUM, false],
      [MODELO_ENRICH_DEFAULT, true], // degradação nunca é silenciosa
    ],
  );
  }
});

test("toda cadeia termina — não há laço infinito e sempre há ao menos 2 tentativas", () => {
  for (const plano of ["GRATUITO", "PROFISSIONAL", "PERITO"] as const) {
    const c = cadeiaEnriquecimento(plano);
    assert.ok(c.length >= 2 && c.length <= 3);
    assert.ok(c.every((x) => typeof x.modelo === "string" && x.modelo.length > 0));
  }
});

test("custo por chamada usa a tabela de preços observada", () => {
  // GPT-6 Luna: $0.10/1M entrada, $0.50/1M saída
  const c = custoUSD("openai/gpt-6-luna", 1_000_000, 1_000_000);
  assert.equal(c, 0.6);
  // 1000 tokens de entrada + 500 de saída
  const real = custoUSD("openai/gpt-6-luna", 1000, 500);
  assert.ok(Math.abs(real! - 0.00035) < 1e-9);
});

test("custo de modelo desconhecido é null — não inventamos preço", () => {
  assert.equal(custoUSD("provedor/modelo-inexistente", 100, 100), null);
});

test("Terra custa 10x Luna na saída", () => {
  const luna = custoUSD("openai/gpt-6-luna", 0, 1_000_000)!;
  const terra = custoUSD("openai/gpt-6.1-terra", 0, 1_000_000)!;
  assert.equal(terra / luna, 10);
});

test("modelos padrão: GPT-6.1 Terra nos pagos, GPT-6 Luna no Gratuito", async () => {
  const { cadeiaEnriquecimento, cadeiaConclusao } = await import("../modelosIA.js");
  if (process.env.AI_MODEL_ENRICH_PREMIUM || process.env.AI_MODEL_ENRICH_DEFAULT) return; // sobrescrito por env
  assert.equal(cadeiaEnriquecimento("PERITO")[0].modelo, "openai/gpt-6.1-terra");
  assert.equal(cadeiaEnriquecimento("GRATUITO")[0].modelo, "openai/gpt-6-luna");
  assert.equal(cadeiaConclusao()[0].modelo, "openai/gpt-6.1-terra");
});
