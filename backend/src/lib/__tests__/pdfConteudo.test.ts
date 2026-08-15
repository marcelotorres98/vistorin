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
  criticidade: "medio",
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

test("PDF imprime o maior grau de risco, não o grau manual do formulário", () => {
  const html = montarHTML(
    laudoBase([anomalia({ criticidade: "minimo" }), anomalia({ id: "a2", criticidade: "critico" })]),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Maior grau de risco identificado"));
  assert.ok(html.includes("Crítico"));
  assert.ok(!html.includes("Grau 1 — Baixo"), "grau manual não deve ser impresso");
});

test("sem anomalia classificada, nenhum grau é afirmado", () => {
  const html = montarHTML(laudoBase([anomalia({ criticidade: undefined })]), "PERITO", null);
  assert.ok(!html.includes("Maior grau de risco identificado"));
  assert.ok(!html.includes("Grau 1 — Baixo"));
});

test("badge de grau de risco sai em todos os planos (opção A)", () => {
  for (const plano of ["GRATUITO", "PROFISSIONAL", "PERITO"] as const) {
    const html = montarHTML(laudoBase([anomalia({ criticidade: "critico" })]), plano, null);
    const badges = [...html.matchAll(/class="ficha-badge[^"]*">([^<]+)</g)].map((m) => m[1].trim());
    assert.deepEqual(badges, ["CRÍTICO"], `badge ausente ou errado no plano ${plano}`);
  }
});

// --- seções normativas -------------------------------------------------------

test("o laudo de inspeção predial explica os critérios antes de aplicá-los", () => {
  const html = montarHTML(laudoBase([anomalia({ criticidade: "critico" })]), "PERITO", null);
  assert.ok(html.includes("Contextualização Técnico-Normativa"));
  assert.ok(html.includes("Classificação de Grau de Risco"));
  // Os três níveis e os três graus, com a fonte correta de cada conceito.
  for (const t of ["Nível 1", "Nível 2", "Nível 3", "CRÍTICO", "MÉDIO", "MÍNIMO"]) {
    assert.ok(html.includes(t), `faltou "${t}"`);
  }
  assert.ok(html.includes("IBAPE"));
});

test("a metodologia não promete mais a escala Grau 1/2/3", () => {
  const html = montarHTML(laudoBase([anomalia({ criticidade: "medio" })]), "PERITO", null);
  assert.ok(!html.includes("Grau 1, 2 ou 3"));
  assert.ok(!/grau de risco \(Grau/.test(html));
});

test("o rótulo congelado na emissão vence a tabela vigente", () => {
  // Anomalia gravada na escala anterior, assinada como "Baixa".
  const html = montarHTML(
    laudoBase([anomalia({ criticidade: "baixa", criticidadeLabel: "Baixa" } as never)]),
    "PERITO",
    null,
  );
  // A seção de critérios lista os três graus, então "MÍNIMO" aparece
  // legitimamente ali. O que não pode mudar é o rótulo DA ANOMALIA.
  const badges = [...html.matchAll(/class="ficha-badge[^"]*">([^<]+)</g)].map((m) => m[1].trim());
  assert.deepEqual(badges, ["BAIXA"], "a ficha deve imprimir o rótulo congelado");
});
