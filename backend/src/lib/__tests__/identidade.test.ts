import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoLaudo } from "@prisma/client";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { PERFIL, perfilParaRender } from "../modalidade.js";

/** Identidade de cada tipo (layout v12): nomes de item e de seção próprios. */

const laudo = (tipo: TipoLaudo, respostasTemplate: Record<string, unknown> = {}, obs: Record<string, unknown> = {}) =>
  ({
    numeroLaudo: "XX-2026-001",
    tipo,
    cliente: "Cliente",
    cpfCnpj: null,
    endereco: "Rua X, 1",
    dataVistoria: new Date("2026-11-10"),
    latitude: null,
    longitude: null,
    respostasTemplate,
    conteudoGerado: null,
    observacoes: [{ id: "a", titulo: "Sala", texto: "texto", ambiente: "Sala", ...obs }],
    usuario: { nome: "Eng.", crea: "CREA 1", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

const secoes = (html: string) => [...html.matchAll(/<h2>(?:\d+\. )?([^<]+)<\/h2>/g)].map((m) => m[1]);

test("cada tipo tem título de seção dos itens próprio", () => {
  const esperado: Partial<Record<TipoLaudo, string>> = {
    INSPECAO_PREDIAL: "Anomalias e Falhas Constatadas",
    LAUDO_PATOLOGIAS: "Manifestações Patológicas",
    LAUDO_CONSTATACAO: "Constatações",
    VISTORIA_LOCACAO: "Descrição por Ambiente",
    ENTREGA_OBRA: "Ocorrências Constatadas",
    RELATORIO_FOTOGRAFICO: "Registro Fotográfico",
  };
  for (const [tipo, titulo] of Object.entries(esperado)) {
    assert.ok(secoes(montarHTML(laudo(tipo as TipoLaudo), "PERITO", null)).includes(titulo!), tipo);
  }
});

test("locação: itens são ambientes, com concordância e medidores em seção própria", () => {
  const html = montarHTML(laudo("VISTORIA_LOCACAO", { leituraAgua: "00123 m³", chavesEntregues: "2 chaves" }), "PERITO", null);
  assert.ok(html.includes("Ambiente 01 — Sala"));
  assert.ok(secoes(html).includes("Quadro-Resumo dos Ambientes"));
  assert.ok(secoes(html).includes("Medidores e Chaves"));
  assert.ok(html.includes("<tr><td>Hidrômetro</td><td>00123 m³</td></tr>"));
  assert.ok(!html.includes('<td class="label">Leitura do hidrômetro</td>'), "não repete na caracterização");
});

test("entrega de obra: ocorrências e testes de funcionamento", () => {
  const html = montarHTML(
    laudo("ENTREGA_OBRA", { testesRealizados: ["Tomadas e interruptores"], itensNaoTestados: "Aquecedor a gás" }),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Ocorrência 01 — Sala"));
  assert.ok(secoes(html).includes("Testes de Funcionamento"));
  assert.ok(html.includes("<strong>Testados:</strong> Tomadas e interruptores."));
  // Não testados: só na Ressalvas, com remissão na seção de testes.
  assert.ok(html.includes("relacionados em Ressalvas e Condições Limitantes"));
  assert.equal(html.split("Aquecedor a gás").length - 1, 1);
});

test("entrega de obra só com itens não testados não afirma que houve testes", () => {
  const html = montarHTML(laudo("ENTREGA_OBRA", { itensNaoTestados: "Aquecedor a gás" }), "PERITO", null);
  assert.ok(html.includes("Não foram realizados testes de simples funcionamento"));
  assert.ok(!html.includes("foram verificados por testes"));
});

test("patologias v12: campos que saíram do formulário não vão para o documento", () => {
  const html = montarHTML(
    laudo("LAUDO_PATOLOGIAS", { grauDeterioracao: "Crítico — risco iminente", hipoteseCausa: "Recalque" }),
    "PERITO",
    null,
  );
  assert.ok(!html.includes("Grau de deterioração geral"));
  assert.ok(!html.includes("Hipótese de causa principal"));
});

test("cautelar v12: estado geral antigo não convive com a escala do IBAPE/SP", () => {
  const html = montarHTML(
    laudo("VISTORIA_CAUTELAR", { estadoGeral: "Bom", estadoConservacao: "Regular" }),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Estado de conservação (IBAPE/SP)"));
  assert.ok(!html.includes("Estado geral de conservação"));
});

test("relatório fotográfico: índice com local, fotos e data", () => {
  const html = montarHTML(
    laudo("RELATORIO_FOTOGRAFICO", { finalidade: "Acompanhamento" }, { imagemUrl: "https://x/1.jpg", dataFoto: "2026-11-10T09:15:00" }),
    "PERITO",
    null,
  );
  const s = secoes(html);
  assert.ok(s.includes("Índice dos Registros"));
  assert.ok(!s.some((t) => t.startsWith("Quadro-Resumo")));
  assert.ok(s.includes("Finalidade e Abrangência"));
  assert.ok(html.includes("<td>10/11/2026, 09:15</td>"));
});

test("caracterização com nome próprio por tipo", () => {
  assert.equal(PERFIL.LAUDO_CONSTATACAO.tituloCaracterizacao, "Caracterização do Objeto");
  assert.equal(PERFIL.VISTORIA_CAUTELAR.tituloCaracterizacao, "Caracterização do Imóvel e da Obra");
  assert.equal(PERFIL.INSPECAO_PREDIAL.tituloCaracterizacao, "Caracterização da Edificação");
});

test("emissões anteriores à v12 mantêm os nomes com que saíram", () => {
  for (const tipo of ["VISTORIA_LOCACAO", "ENTREGA_OBRA", "RELATORIO_FOTOGRAFICO", "LAUDO_CONSTATACAO"] as TipoLaudo[]) {
    const l = laudo(tipo, { leituraAgua: "1" });
    const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
    e.layoutVersion = 11;
    const html = montarHTML({ ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto, "PERITO", null);
    const s = secoes(html);
    assert.ok(!s.includes("Medidores e Chaves") && !s.includes("Índice dos Registros"), tipo);
    if (tipo !== "RELATORIO_FOTOGRAFICO") assert.ok(html.includes("Constatação 01 — Sala"), tipo);
  }
  assert.equal(perfilParaRender("INSPECAO_PREDIAL", 11).tituloItens, "Constatações");
  assert.equal(perfilParaRender("VISTORIA_CAUTELAR", 11).tituloCaracterizacao, "Caracterização da Edificação");
});

test("complemento do endereço sai na identificação, logo abaixo do objeto", () => {
  const html = montarHTML(laudo("VISTORIA_CAUTELAR", { complemento: "Bloco B, apto 302" }), "PERITO", null);
  assert.ok(html.includes('<tr><td class="k">Complemento</td><td colspan="3">Bloco B, apto 302</td></tr>'));
  assert.ok(html.indexOf("Objeto da vistoria") < html.indexOf(">Complemento<"));
  assert.ok(!montarHTML(laudo("VISTORIA_CAUTELAR"), "PERITO", null).includes(">Complemento<"), "sem complemento, sem linha");
});
