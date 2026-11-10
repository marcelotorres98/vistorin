import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoLaudo } from "@prisma/client";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { PERFIL, perfilParaRender, tipoPeloNome } from "../modalidade.js";
import { validarParaExport } from "../validacaoLaudo.js";
import { NOME_LAUDO } from "../../services/textosFixos.js";
import { montarMensagemUsuario, AVISO_CONSTATACAO } from "../../services/enriquecimento.js";
import { instrucaoConclusao } from "../../services/openrouter.js";

/**
 * Cada tipo de laudo segue a sua modalidade (ABNT NBR 13752:2024, 6.4):
 * constatação sem causa nem solução; causalidade e inspeção predial com
 * diagnóstico, causa, recomendação e plano de prioridades.
 */

const laudo = (tipo: TipoLaudo, observacoes: unknown[]): LaudoCompleto =>
  ({
    numeroLaudo: "XX-2026-001",
    tipo,
    cliente: "Cliente Teste",
    cpfCnpj: null,
    endereco: "Rua Teste, 1",
    dataVistoria: new Date("2026-11-04"),
    latitude: null,
    longitude: null,
    respostasTemplate: null,
    conteudoGerado: null,
    observacoes,
    usuario: { nome: "Eng. Teste", crea: "CREA-DF 1", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

const comAnalise = (criticidade?: string) => ({
  id: "a1",
  titulo: "Fissura na sala",
  texto: "fissura vertical na parede da sala",
  ...(criticidade ? { criticidade } : {}),
  diagnostico: "DIAGNOSTICO_X",
  causa: "CAUSA_X",
  recomendacao: "RECOMENDACAO_X",
});

const CONSTATACAO: TipoLaudo[] = ["LAUDO_CONSTATACAO", "VISTORIA_CAUTELAR", "ENTREGA_IMOVEL", "VISTORIA_LOCACAO", "ENTREGA_OBRA", "RELATORIO_FOTOGRAFICO"];
const CAUSAL: TipoLaudo[] = ["INSPECAO_PREDIAL", "LAUDO_PATOLOGIAS"];

test("constatação: sem diagnóstico, causa, recomendação e plano de prioridades", () => {
  for (const tipo of CONSTATACAO) {
    const html = montarHTML(laudo(tipo, [comAnalise("medio")]), "PERITO", null);
    for (const proibido of ["DIAGNOSTICO_X", "CAUSA_X", "RECOMENDACAO_X", "Plano de Prioridades"]) {
      assert.ok(!html.includes(proibido), `${tipo}: imprimiu ${proibido}`);
    }
  }
});

test("inspeção predial e patologias mantêm análise causal e prioridades", () => {
  for (const tipo of CAUSAL) {
    const html = montarHTML(laudo(tipo, [comAnalise("medio")]), "PERITO", null);
    for (const esperado of ["DIAGNOSTICO_X", "CAUSA_X", "RECOMENDACAO_X", "Plano de Prioridades"]) {
      assert.ok(html.includes(esperado), `${tipo}: faltou ${esperado}`);
    }
    assert.ok(html.includes("Anomalia 01 — Fissura na sala"));
  }
});

test("rótulo do item segue a modalidade", () => {
  const c = montarHTML(laudo("VISTORIA_CAUTELAR", [comAnalise()]), "PERITO", null);
  assert.ok(c.includes("Constatação 01 — Fissura na sala"));
  assert.ok(!c.includes("Anomalia 01"));
  assert.ok(c.includes("Quadro-Resumo das Constatações"));

  const r = montarHTML(laudo("RELATORIO_FOTOGRAFICO", [comAnalise()]), "PERITO", null);
  assert.ok(r.includes("Registro 01 — Fissura na sala"));
  assert.ok(r.includes(". Registro Fotográfico</h2>"));
});

test("grau opcional: sem classificação, sem coluna nem critério de grau de risco", () => {
  const html = montarHTML(laudo("LAUDO_CONSTATACAO", [comAnalise()]), "PERITO", null);
  assert.ok(!html.includes("<th>Grau de risco</th>"));
  assert.ok(!html.includes("Classificação de Grau de Risco"));
});

test("grau opcional usado: o critério do IBAPE é explicado", () => {
  const html = montarHTML(laudo("LAUDO_CONSTATACAO", [comAnalise("critico")]), "PERITO", null);
  assert.ok(html.includes("<th>Grau de risco</th>"));
  assert.ok(html.includes("Classificação de Grau de Risco"));
  assert.ok(html.includes("critério baseado no item 12 da Norma de Inspeção Predial Nacional do IBAPE (2012)"));
});

test("patologias explicam o critério do grau de risco que usam", () => {
  const html = montarHTML(laudo("LAUDO_PATOLOGIAS", [comAnalise("medio")]), "PERITO", null);
  assert.ok(html.includes("Classificação de Grau de Risco"));
});

test("laudo emitido antes da v6 mantém o esqueleto com que foi assinado", () => {
  const l = laudo("VISTORIA_CAUTELAR", [comAnalise("medio")]);
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
  e.layoutVersion = 5;
  const emitido = { ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto;
  const html = montarHTML(emitido, "PERITO", null);
  assert.ok(html.includes("CAUSA_X"));
  assert.ok(html.includes("Plano de Prioridades"));
  assert.ok(html.includes("Anomalia 01"));
  assert.equal(perfilParaRender("VISTORIA_CAUTELAR", 5).analiseCausal, true);
});

test("validação: grau de risco obrigatório só na inspeção e nas patologias", () => {
  const base = { status: "RASCUNHO", observacoes: [{ id: "a", texto: "fissura" }] };
  for (const tipo of CONSTATACAO) {
    assert.deepEqual(validarParaExport({ ...base, tipo }), [], tipo);
  }
  for (const tipo of CAUSAL) {
    const p = validarParaExport({ ...base, tipo }).find((x) => x.codigo === "CRITICIDADE_AUSENTE");
    assert.ok(p, tipo);
    assert.match(p.mensagem, /^Anomalia 01:/);
  }
});

test("IA: aviso de constatação só na modalidade de constatação", () => {
  const msg = (somenteConstatacao: boolean) =>
    montarMensagemUsuario({ texto: "fissura", tipoLaudo: "x", somenteConstatacao });
  assert.ok(msg(true).includes(AVISO_CONSTATACAO));
  assert.ok(!msg(false).includes("MODALIDADE"));
});

test("conclusão: constatação não remete a prioridades nem recomenda", () => {
  const c = instrucaoConclusao(PERFIL.LAUDO_CONSTATACAO);
  assert.ok(c.includes("NBR 13752"));
  assert.ok(!c.includes("Remissão à tabela de prioridades"));
  assert.ok(c.includes('"Constatação 01"'));
  assert.ok(instrucaoConclusao(PERFIL.VISTORIA_CAUTELAR, true).includes("pré-existente"));
  assert.ok(instrucaoConclusao(PERFIL.INSPECAO_PREDIAL).includes("Remissão à tabela de prioridades"));
});

test("tipo pelo nome exibido no editor", () => {
  assert.equal(tipoPeloNome("Laudo de Constatação", NOME_LAUDO), "LAUDO_CONSTATACAO");
  assert.equal(tipoPeloNome("Inspeção Predial", NOME_LAUDO), "INSPECAO_PREDIAL");
  assert.equal(tipoPeloNome("Outro", NOME_LAUDO), null);
});
