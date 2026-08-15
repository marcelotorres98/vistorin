import { test } from "node:test";
import assert from "node:assert/strict";
import { planoDePrioridades } from "../prioridades.js";
import { montarLimitacoes } from "../limitacoes.js";
import { constatacoesDocumentais } from "../constatacoesDocumentais.js";

const anom = (over: Record<string, unknown> = {}) => ({
  texto: "manifestação observada no elemento",
  criticidade: "medio",
  sistema: "Estrutura",
  ...over,
});

// --- plano de prioridades ----------------------------------------------------

test("ordena por criticidade decrescente e mantém o número da ficha", () => {
  const plano = planoDePrioridades([
    anom({ criticidade: "minimo" }), // ficha 1
    anom({ criticidade: "critico" }), // ficha 2
    anom({ criticidade: "medio" }), // ficha 3
    anom({ criticidade: "critico" }), // ficha 4
  ]);
  assert.deepEqual(
    plano.map((p) => [p.ordem, p.numero, p.criticidade]),
    [
      [1, 2, "critico"],
      [2, 4, "critico"],
      [3, 3, "medio"],
      [4, 1, "minimo"],
    ],
  );
});

test("empate mantém a ordem original do laudo", () => {
  const plano = planoDePrioridades([
    anom({ criticidade: "critico", texto: "primeira" }),
    anom({ criticidade: "critico", texto: "segunda" }),
  ]);
  assert.deepEqual(plano.map((p) => p.numero), [1, 2]);
});

test("prazo vem da tabela por grau de risco", () => {
  const plano = planoDePrioridades([
    anom({ criticidade: "critico" }),
    anom({ criticidade: "medio" }),
    anom({ criticidade: "minimo" }),
  ]);
  assert.deepEqual(
    plano.map((p) => p.prazo),
    ["Imediato", "90 dias", "Próxima manutenção preventiva"],
  );
});

test("anomalia gravada na escala anterior entra no plano sem quebrar", () => {
  const plano = planoDePrioridades([
    anom({ criticidade: "baixa" }), // escala anterior
    anom({ criticidade: "critico" }),
  ]);
  assert.deepEqual(plano.map((p) => [p.numero, p.criticidade]), [
    [2, "critico"],
    [1, "minimo"],
  ]);
});

test("prazo definido pelo perito sobrescreve a tabela", () => {
  const plano = planoDePrioridades([anom({ criticidade: "critico", prazoIntervencao: "48 horas" })]);
  assert.equal(plano[0].prazo, "48 horas");
});

test("anomalia sem criticidade fica por último e sem prazo afirmado", () => {
  const plano = planoDePrioridades([anom({ criticidade: undefined }), anom({ criticidade: "minimo" })]);
  assert.equal(plano[0].numero, 2);
  assert.equal(plano[1].criticidadeRotulo, "Não classificada");
  assert.equal(plano[1].prazo, "A definir");
});

test("anomalias vazias não entram no plano; lista vazia é tratada", () => {
  assert.deepEqual(planoDePrioridades([{ texto: "  " }]), []);
  assert.deepEqual(planoDePrioridades([]), []);
  assert.deepEqual(planoDePrioridades(null), []);
});

test("resumo é cortado em palavra inteira", () => {
  const longo = "palavra ".repeat(40);
  const [item] = planoDePrioridades([anom({ texto: longo })]);
  assert.ok(item.resumo.length <= 92);
  assert.ok(item.resumo.endsWith("…"));
  assert.ok(!item.resumo.includes("  "));
});

test("o plano bate com as criticidades das fichas", () => {
  const obs = [anom({ criticidade: "critico" }), anom({ criticidade: "minimo" })];
  const plano = planoDePrioridades(obs);
  for (const item of plano) {
    assert.equal(item.criticidade, obs[item.numero - 1].criticidade);
  }
});

// --- limitações --------------------------------------------------------------

test("limitações usam o template padrão quando o perito não escreveu", () => {
  const { itens, personalizado } = montarLimitacoes({});
  assert.equal(personalizado, false);
  assert.ok(itens.length >= 5);
  assert.ok(itens.some((i) => /visual e não destrutivo/i.test(i)));
});

test("áreas não acessadas entram como item extra", () => {
  const { itens } = montarLimitacoes({ areasNaoAcessadas: "Cobertura e fundo do lote" });
  assert.ok(itens.some((i) => i.includes("Cobertura e fundo do lote")));
});

test("texto do perito substitui o padrão inteiro", () => {
  const { itens, personalizado } = montarLimitacoes({
    textoDoPerito: "Primeira ressalva.\nSegunda ressalva.",
    areasNaoAcessadas: "ignorado",
  });
  assert.equal(personalizado, true);
  assert.deepEqual(itens, ["Primeira ressalva.", "Segunda ressalva."]);
});

// --- constatações documentais ------------------------------------------------

test("ausência de plano de manutenção vira constatação com a NBR 5674", () => {
  const c = constatacoesDocumentais({ possuiPlanoManutencao: "Não" });
  assert.equal(c.length, 1);
  assert.equal(c[0].norma, "NBR 5674");
  assert.equal(c[0].natureza, "ausencia");
  assert.match(c[0].texto, /Plano de Manutenção/);
});

test("SPDA ausente referencia a NBR 5419", () => {
  const c = constatacoesDocumentais({ possuiSPDA: "Não" });
  assert.equal(c[0].norma, "NBR 5419");
  assert.equal(c[0].natureza, "ausencia");
});

test("resposta positiva não gera constatação", () => {
  assert.deepEqual(constatacoesDocumentais({ possuiPlanoManutencao: "Sim", possuiSPDA: "Sim" }), []);
});

// --- ausência de dado não é constatação negativa -----------------------------
// Os quatro estados de cada campo. O laudo não pode afirmar que a edificação
// não possui algo quando ninguém verificou.

for (const [campo, naoApurado, norma] of [
  ["possuiPlanoManutencao", "Não informado", "NBR 5674"],
  ["possuiART", "Não informado", undefined],
  ["possuiSPDA", "Não verificável", "NBR 5419"],
] as const) {
  test(`${campo}: "Sim" não gera constatação`, () => {
    assert.deepEqual(constatacoesDocumentais({ [campo]: "Sim" }), []);
  });

  test(`${campo}: "Não" afirma ausência apurada`, () => {
    const [c] = constatacoesDocumentais({ [campo]: "Não" });
    assert.equal(c.natureza, "ausencia");
    assert.equal(c.norma, norma);
  });

  test(`${campo}: "${naoApurado}" registra não-apuração, sem afirmar ausência`, () => {
    const [c] = constatacoesDocumentais({ [campo]: naoApurado });
    assert.equal(c.natureza, "nao_apurado");
    // Não pode reusar o texto de ausência apurada.
    const ausencia = constatacoesDocumentais({ [campo]: "Não" })[0].texto;
    assert.notEqual(c.texto, ausencia);
    assert.match(c.texto, /não foi possível (apurar|verificar)/i);
    // O texto de não-apuração não pode afirmar que o item inexiste.
    assert.doesNotMatch(c.texto, /\bA ausência\b|não dispõe|não foi apresentad/i);
  });

  for (const vazio of [null, undefined, "", "   "]) {
    test(`${campo}: ${JSON.stringify(vazio)} não gera constatação (silêncio)`, () => {
      assert.deepEqual(constatacoesDocumentais({ [campo]: vazio }), []);
    });
  }
}

test("campo ausente do objeto não gera constatação", () => {
  assert.deepEqual(constatacoesDocumentais({ tipoEdificacao: "Residencial" }), []);
});

test("valor desconhecido não gera constatação", () => {
  assert.deepEqual(constatacoesDocumentais({ possuiSPDA: "Talvez" }), []);
});

test("rascunho parcial só gera constatação do que foi respondido", () => {
  // Perito respondeu só o primeiro campo e parou.
  const c = constatacoesDocumentais({ possuiPlanoManutencao: "Não", possuiART: "", possuiSPDA: null });
  assert.deepEqual(c.map((x) => x.id), ["plano-manutencao"]);
});

test("perito pode remover uma constatação", () => {
  const respostas = { possuiPlanoManutencao: "Não", possuiSPDA: "Não" };
  assert.equal(constatacoesDocumentais(respostas).length, 2);
  assert.deepEqual(
    constatacoesDocumentais(respostas, ["spda"]).map((c) => c.id),
    ["plano-manutencao"],
  );
});

test("laudo sem respostas não gera constatações", () => {
  assert.deepEqual(constatacoesDocumentais(null), []);
  assert.deepEqual(constatacoesDocumentais({}), []);
});
