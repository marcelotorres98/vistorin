import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ESCALA_VERSAO,
  LAYOUT_VERSION,
  dadosParaRender,
  emissaoDe,
  hashSnapshot,
  montarSnapshot,
  numeroComRevisao,
  registrarEmissao,
} from "../emissao.js";

const laudoBase = () => ({
  id: "abc",
  numeroLaudo: "IP-2026-002",
  tipo: "INSPECAO_PREDIAL",
  cliente: "Cliente Teste",
  cpfCnpj: "000.000.000-00",
  endereco: "Rua X, 100",
  dataVistoria: new Date("2026-02-10T00:00:00Z"),
  latitude: -15.8,
  longitude: -47.9,
  imagemMapa: null,
  respostasTemplate: { possuiSPDA: "Não" },
  observacoes: [{ texto: "fissura", criticidade: "minimo" }],
  conteudoGerado: { conclusao: "Texto da conclusão." },
  status: "RASCUNHO",
});

test("registra layoutVersion, revisão 1 e hash na primeira emissão", () => {
  const e = registrarEmissao(laudoBase(), 0);
  assert.equal(e.layoutVersion, LAYOUT_VERSION);
  assert.equal(e.revisao, 1);
  assert.equal(e.numeroExibido, "IP-2026-002");
  assert.match(e.hash, /^[0-9a-f]{64}$/);
  assert.ok(e.emitidoEm);
});

test("revisão 1 mantém o número original; a partir da 2 ganha sufixo", () => {
  assert.equal(numeroComRevisao("IP-2026-002", 1), "IP-2026-002");
  assert.equal(numeroComRevisao("IP-2026-002", 2), "IP-2026-002-R2");
  assert.equal(numeroComRevisao("IP-2026-002", 3), "IP-2026-002-R3");
});

test("reemissão incrementa a revisão e nunca reusa o número anterior", () => {
  const primeira = registrarEmissao(laudoBase(), 0);
  const segunda = registrarEmissao(laudoBase(), primeira.revisao);
  assert.equal(segunda.revisao, 2);
  assert.equal(segunda.numeroExibido, "IP-2026-002-R2");
  assert.notEqual(primeira.numeroExibido, segunda.numeroExibido);
});

test("o snapshot congela os dados: editar o laudo depois não muda o documento", () => {
  const laudo = laudoBase();
  const emitido = {
    ...laudo,
    status: "GERADO",
    conteudoGerado: { ...laudo.conteudoGerado, emissao: registrarEmissao(laudo, 0) },
  };

  // Perito edita depois de emitir.
  const editado = {
    ...emitido,
    cliente: "OUTRO CLIENTE",
    observacoes: [{ texto: "fissura", criticidade: "critico" }],
  };

  const render = dadosParaRender(editado, true);
  assert.equal(render.cliente, "Cliente Teste");
  assert.deepEqual(render.observacoes, [
    { texto: "fissura", criticidade: "minimo", criticidadeLabel: "Mínimo", escalaVersao: 2 },
  ]);
});

// --- congelamento do rótulo do grau de risco ---------------------------------

test("a emissão congela o rótulo, não só a chave", () => {
  const e = registrarEmissao(laudoBase(), 0);
  const [obs] = e.snapshot.observacoes as Record<string, unknown>[];
  assert.equal(obs.criticidade, "minimo");
  assert.equal(obs.criticidadeLabel, "Mínimo");
  assert.equal(obs.escalaVersao, ESCALA_VERSAO);
});

test("laudo emitido na escala anterior guarda o rótulo em que foi assinado", () => {
  // O perito assinou vendo "Mínimo" — mesmo que a chave gravada seja da escala
  // antiga, o documento não pode passar a imprimir outro termo.
  const antigo = { ...laudoBase(), observacoes: [{ texto: "fissura", criticidade: "baixa" }] };
  const e = registrarEmissao(antigo, 0);
  const [obs] = e.snapshot.observacoes as Record<string, unknown>[];
  assert.equal(obs.criticidade, "baixa", "a chave original é preservada, não reescrita");
  assert.equal(obs.criticidadeLabel, "Mínimo");
});

test("rótulo já congelado não é sobrescrito numa reemissão", () => {
  const laudo = {
    ...laudoBase(),
    observacoes: [{ texto: "fissura", criticidade: "minimo", criticidadeLabel: "Baixa" }],
  };
  const e = registrarEmissao(laudo, 1);
  const [obs] = e.snapshot.observacoes as Record<string, unknown>[];
  assert.equal(obs.criticidadeLabel, "Baixa");
});

test("anomalia sem classificação não ganha rótulo inventado", () => {
  const laudo = { ...laudoBase(), observacoes: [{ texto: "fissura" }] };
  const e = registrarEmissao(laudo, 0);
  const [obs] = e.snapshot.observacoes as Record<string, unknown>[];
  assert.equal(obs.criticidadeLabel, undefined);
});

test("laudo não emitido renderiza os dados vivos", () => {
  const laudo = laudoBase();
  const render = dadosParaRender({ ...laudo, cliente: "Novo" }, false);
  assert.equal(render.cliente, "Novo");
});

test("laudo antigo sem snapshot renderiza normalmente (retrocompat)", () => {
  const antigo = { ...laudoBase(), status: "GERADO" };
  const render = dadosParaRender(antigo, true);
  assert.equal(render.cliente, "Cliente Teste");
  assert.equal(emissaoDe(antigo.conteudoGerado), null);
});

test("hash é estável à ordem das chaves e sensível ao conteúdo", () => {
  const a = montarSnapshot(laudoBase());
  const b = montarSnapshot({ ...laudoBase() });
  assert.equal(hashSnapshot(a), hashSnapshot(b));

  const c = montarSnapshot({ ...laudoBase(), cliente: "Outro" });
  assert.notEqual(hashSnapshot(a), hashSnapshot(c));
});

test("o snapshot não contém a si mesmo", () => {
  const laudo = laudoBase();
  const primeira = registrarEmissao(laudo, 0);
  const comEmissao = {
    ...laudo,
    conteudoGerado: { ...laudo.conteudoGerado, emissao: primeira },
  };
  const segunda = registrarEmissao(comEmissao, 1);
  assert.equal(
    (segunda.snapshot.conteudoGerado as Record<string, unknown>).emissao,
    undefined,
  );
});

test("o snapshot preserva a conclusão e as respostas do template", () => {
  const e = registrarEmissao(laudoBase(), 0);
  assert.deepEqual(e.snapshot.respostasTemplate, { possuiSPDA: "Não" });
  assert.deepEqual(e.snapshot.conteudoGerado, { conclusao: "Texto da conclusão." });
});

test("emissaoDe ignora valor malformado", () => {
  assert.equal(emissaoDe(null), null);
  assert.equal(emissaoDe({}), null);
  assert.equal(emissaoDe({ emissao: { revisao: "1" } }), null);
  assert.equal(emissaoDe({ emissao: { revisao: 1 } }), null); // sem snapshot
});
