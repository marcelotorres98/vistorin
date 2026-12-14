import { test } from "node:test";
import assert from "node:assert/strict";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";

/**
 * Laudo de inspeção predial emitido antes da v11 (IBAPE 2025): escala de
 * grau de risco. A partir da v11 vale o patamar de prioridade (inspecao2025.test).
 */
const emitidoV10 = (l: LaudoCompleto): LaudoCompleto =>
  ({
    ...l,
    conteudoGerado: {
      emissao: { layoutVersion: 10, revisao: 1, emitidoEm: "2026-11-01T12:00:00.000Z", numeroExibido: "IP-1", hash: "x", snapshot: {} },
    },
  }) as unknown as LaudoCompleto;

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

test("o título da ficha é o que o perito escreveu", () => {
  const html = montarHTML(
    laudoBase([anomalia({ titulo: "Eflorescência no muro externo" })]),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Anomalia 01 — Eflorescência no muro externo"));
});

test("sistema e ambiente viram contexto secundário, não o título", () => {
  const html = montarHTML(
    laudoBase([anomalia({ titulo: "Trinca na alvenaria", sistema: "Cobertura", ambiente: "Suíte 2" })]),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Anomalia 01 — Trinca na alvenaria"));
  assert.match(html, /class="ficha-contexto">Cobertura · Suíte 2</);
  // O contexto não pode disputar o título.
  assert.ok(!html.includes("Anomalia 01 — Cobertura"));
});

test("sem título do perito, a ficha fica só com o número", () => {
  const html = montarHTML(laudoBase([anomalia()]), "PERITO", null);
  assert.ok(html.includes("Anomalia 01"));
  assert.ok(!html.includes("Anomalia 01 —"));
});

test("o quadro-resumo usa o título do perito quando existe", () => {
  const html = montarHTML(
    laudoBase([anomalia({ titulo: "Eflorescência no muro externo" })]),
    "PERITO",
    null,
  );
  const linhas = [...html.matchAll(/<tr>\s*<td class="num">01<\/td>\s*<td>([^<]+)</g)].map((m) =>
    m[1].trim(),
  );
  assert.ok(linhas.includes("Eflorescência no muro externo"), `linhas: ${linhas.join(" | ")}`);
});

// --- múltiplas fotos por anomalia --------------------------------------------

test("fotos adicionais entram na ficha, numeradas em sequência", () => {
  const html = montarHTML(
    laudoBase([
      anomalia({
        imagemUrl: "https://x/1.jpg",
        legenda: "Vista geral",
        imagens: [{ url: "https://x/2.jpg", legenda: "Detalhe" }],
      }),
      anomalia({ id: "a2", imagemUrl: "https://x/3.jpg" }),
    ]),
    "PERITO",
    null,
  );
  const figuras = [...html.matchAll(/Figura (\d+) — ([^<]+)</g)].map((m) => `${m[1]}:${m[2].trim()}`);
  assert.deepEqual(figuras, ["1:Vista geral", "2:Detalhe", "3:Registro fotográfico"]);
});

test("anexo fotográfico não se repete ao final", () => {
  const html = montarHTML(laudoBase([anomalia({ imagemUrl: "https://x/1.jpg" })]), "PERITO", null);
  assert.ok(!html.includes("Anexo Fotográfico"));
});

// --- NBR removida do documento -----------------------------------------------

test("a ficha não imprime mais chips de norma", () => {
  const html = montarHTML(
    laudoBase([anomalia({ normasAplicaveis: ["NBR 15575"], referenciaNBR: "NBR 9575" })]),
    "PERITO",
    null,
  );
  assert.ok(!html.includes("NBR 15575"));
  assert.ok(!html.includes("NBR 9575"));
});

// --- grau de risco unificado -------------------------------------------------

test("PDF imprime o maior grau de risco, não o grau manual do formulário", () => {
  const html = montarHTML(
    emitidoV10(laudoBase([anomalia({ criticidade: "minimo" }), anomalia({ id: "a2", criticidade: "critico" })])),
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
    const html = montarHTML(emitidoV10(laudoBase([anomalia({ criticidade: "critico" })])), plano, null);
    const badges = [...html.matchAll(/class="ficha-badge[^"]*">([^<]+)</g)].map((m) => m[1].trim());
    assert.deepEqual(badges, ["CRÍTICO"], `badge ausente ou errado no plano ${plano}`);
  }
});

// --- seções normativas -------------------------------------------------------

test("o laudo de inspeção predial explica os critérios antes de aplicá-los", () => {
  const html = montarHTML(emitidoV10(laudoBase([anomalia({ criticidade: "critico" })])), "PERITO", null);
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
    emitidoV10(laudoBase([anomalia({ criticidade: "baixa", criticidadeLabel: "Baixa" } as never)])),
    "PERITO",
    null,
  );
  // A seção de critérios lista os três graus, então "MÍNIMO" aparece
  // legitimamente ali. O que não pode mudar é o rótulo DA ANOMALIA.
  const badges = [...html.matchAll(/class="ficha-badge[^"]*">([^<]+)</g)].map((m) => m[1].trim());
  assert.deepEqual(badges, ["BAIXA"], "a ficha deve imprimir o rótulo congelado");
});

// --- prévia do laudo de teste -------------------------------------------------

test("prévia: marca PRÉVIA e aviso de que não tem validade; sem a marca do Gratuito", () => {
  const html = montarHTML(laudoBase([anomalia()]), "PERITO", null, { previa: true });
  assert.match(html, /<body class="com-previa"/);
  assert.match(html, /Prévia sem validade/);
  const normal = montarHTML(laudoBase([anomalia()]), "PERITO", null);
  assert.doesNotMatch(normal, /<body class="com-previa"/);
  assert.doesNotMatch(normal, /Prévia sem validade/);
});

// --- v20: timbre profissional no cabeçalho em nome próprio -------------------

test("v20: em nome próprio, o cabeçalho leva formação e registro sob o nome", () => {
  const base = laudoBase([anomalia()]) as unknown as Record<string, unknown>;
  const usuario = { ...(base.usuario as object), formacao: "Engenheiro Civil", crea: "12345 D/DF" };
  const v20 = { ...base, usuario, conteudoGerado: { emissao: { layoutVersion: 20, revisao: 1, numeroExibido: "X", emitidoEm: "2026-12-14T12:00:00Z", snapshot: {} } } };
  const html = montarHTML(v20 as unknown as LaudoCompleto, "PERITO", null);
  assert.match(html, /<div class="marca-credencial">Engenheiro Civil · CREA\/CAU 12345 D\/DF<\/div>/);
  assert.doesNotMatch(html, /marca-nome grande/);

  const v19 = { ...v20, conteudoGerado: { emissao: { layoutVersion: 19, revisao: 1, numeroExibido: "X", emitidoEm: "2026-12-14T12:00:00Z", snapshot: {} } } };
  const antigo = montarHTML(v19 as unknown as LaudoCompleto, "PERITO", null);
  assert.doesNotMatch(antigo, /<div class="marca-credencial">/, "laudo emitido antes da v20 não muda");

  const empresa = { ...v20, usuario: { ...usuario, emitirComoEmpresa: true, empresaNome: "Torres Engenharia Ltda" } };
  assert.doesNotMatch(montarHTML(empresa as unknown as LaudoCompleto, "PERITO", null), /<div class="marca-credencial">/);
});
