import { test } from "node:test";
import assert from "node:assert/strict";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";

const laudoBase = (observacoes: unknown[]): LaudoCompleto =>
  ({
    numeroLaudo: "IP-2026-999",
    tipo: "INSPECAO_PREDIAL",
    cliente: "Cliente Teste",
    cpfCnpj: null,
    endereco: "Rua Teste, 1",
    dataVistoria: new Date("2026-07-01"),
    latitude: null,
    longitude: null,
    respostasTemplate: { grauRisco: "Grau 1 — Baixo", sistemasInspecionados: "Estrutura" },
    conteudoGerado: null,
    observacoes,
    usuario: { nome: "Eng. Teste", crea: "CREA-DF 1", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

const anomalia = (over: Record<string, unknown> = {}) => ({
  id: "a1",
  texto: "fissura",
  textoEnriquecido: "Fissura vertical observada na alvenaria.",
  criticidade: "media",
  ...over,
});

// --- informacoes_faltantes nunca no documento assinado -----------------------

test("informacoesFaltantes NUNCA aparece no PDF", () => {
  const segredo = "PERGUNTA_INTERNA_QUE_NAO_PODE_VAZAR";
  const html = montarHTML(
    laudoBase([anomalia({ informacoesFaltantes: [segredo], normasAplicaveis: ["NBR 16747"] })]),
    "PERITO",
    null,
  );
  assert.ok(!html.includes(segredo), "pergunta interna vazou para o PDF");
  assert.ok(!html.includes("informacoesFaltantes"));
});

test("metadados de geração não aparecem no PDF", () => {
  const html = montarHTML(
    laudoBase([
      anomalia({
        aiModelUsed: "openai/gpt-5.6-terra",
        aiPromptVersion: "enriquecimento-v2",
        qualidadeDegradada: true,
      }),
    ]),
    "PERITO",
    null,
  );
  assert.ok(!html.includes("gpt-5.6"), "nome do modelo vazou para o laudo assinado");
  assert.ok(!html.includes("enriquecimento-v2"));
  assert.ok(!html.includes("qualidadeDegradada"));
});

// --- numeração e vocabulário -------------------------------------------------

test("ficha usa 'Anomalia NN' — mesmo vocabulário da conclusão", () => {
  const html = montarHTML(laudoBase([anomalia(), anomalia({ id: "a2" })]), "PERITO", null);
  assert.ok(html.includes("Anomalia 01"));
  assert.ok(html.includes("Anomalia 02"));
  assert.ok(!html.includes("Observação 1"), "vocabulário antigo ainda presente");
});

test("título da ficha inclui sistema e ambiente quando informados", () => {
  const html = montarHTML(
    laudoBase([anomalia({ sistema: "Cobertura", ambiente: "Suíte 2" })]),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Anomalia 01 — Cobertura · Suíte 2"));
});

test("laudo antigo (sem sistema/ambiente) mantém o título simples", () => {
  const html = montarHTML(laudoBase([anomalia()]), "PERITO", null);
  assert.ok(html.includes("Anomalia 01"));
  assert.ok(!html.includes("Anomalia 01 —"));
});

// --- grau de risco unificado -------------------------------------------------

test("PDF imprime a criticidade máxima, não o grau manual do formulário", () => {
  const html = montarHTML(
    laudoBase([anomalia({ criticidade: "baixa" }), anomalia({ id: "a2", criticidade: "alta" })]),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Criticidade máxima identificada"));
  assert.ok(html.includes("Alta"));
  assert.ok(!html.includes("Grau de risco geral da edificação"));
  assert.ok(!html.includes("Grau 1 — Baixo"), "grau manual não deve ser impresso");
});

test("sem anomalia classificada, nenhum grau é afirmado", () => {
  const html = montarHTML(laudoBase([anomalia({ criticidade: undefined })]), "PERITO", null);
  assert.ok(!html.includes("Criticidade máxima identificada"));
  assert.ok(!html.includes("Grau 1 — Baixo"));
});

test("badge de criticidade sai em todos os planos (opção A)", () => {
  for (const plano of ["GRATUITO", "PROFISSIONAL", "PERITO"] as const) {
    const html = montarHTML(laudoBase([anomalia({ criticidade: "critica" })]), plano, null);
    assert.ok(html.includes("obs-criticidade"), `badge ausente no plano ${plano}`);
    assert.ok(html.includes("CRÍTICA"), `rótulo ausente no plano ${plano}`);
  }
});
