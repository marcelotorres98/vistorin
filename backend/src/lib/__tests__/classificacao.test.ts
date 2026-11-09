import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoLaudo } from "@prisma/client";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { validarParaExport } from "../validacaoLaudo.js";
import { textosDoLaudo } from "../../services/textosFixos.js";

/**
 * Classificação das ocorrências (layout v8): origem na inspeção predial
 * (IBAPE 2025, 5.4) e origem + natureza nas patologias (NBR 13752:2024,
 * 7.3.3.4.5).
 */

const item = (extra: Record<string, unknown> = {}) => ({
  id: "a",
  titulo: "Fissura na viga",
  texto: "fissura na viga do térreo",
  criticidade: "medio",
  ...extra,
});

const laudo = (tipo: TipoLaudo, observacoes: unknown[], respostasTemplate: Record<string, unknown> | null = null) =>
  ({
    numeroLaudo: "LP-2026-001",
    tipo,
    cliente: "Cliente",
    cpfCnpj: null,
    endereco: "Rua X, 1",
    dataVistoria: new Date("2026-11-10"),
    latitude: null,
    longitude: null,
    respostasTemplate,
    conteudoGerado: null,
    observacoes,
    usuario: { nome: "Eng.", crea: "CREA 1", formacao: "Engenheiro Civil", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

test("patologias: origem e natureza na ficha, no quadro e com as definições", () => {
  const html = montarHTML(
    laudo("LAUDO_PATOLOGIAS", [item({ origem: "anomalia_endogena", natureza: "vicio_oculto" })]),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Origem: Anomalia endógena · Natureza: Vício oculto"));
  assert.ok(html.includes("<th>Origem</th>"));
  assert.ok(html.includes("Classificação das Ocorrências</h2>"));
  assert.ok(html.includes("NBR 13752:2024, item 7.3.3.4.5"));
  assert.ok(html.includes("Originada em projeto, especificação de materiais ou execução."));
  assert.ok(!html.includes("Avaria"), "só define as classes usadas");
});

test("inspeção predial: só origem, com a fonte do IBAPE 2025", () => {
  const html = montarHTML(
    laudo("INSPECAO_PREDIAL", [item({ origem: "falha_manutencao", natureza: "vicio_oculto" })]),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Origem: Falha de manutenção"));
  assert.ok(!html.includes("Natureza:"));
  assert.ok(html.includes("Norma de Inspeção Predial do IBAPE (2025), item 5.4"));
});

test("constatação não classifica", () => {
  const html = montarHTML(laudo("LAUDO_CONSTATACAO", [item({ origem: "anomalia_endogena" })]), "PERITO", null);
  assert.ok(!html.includes("Origem:"));
  assert.ok(!html.includes("<th>Origem</th>"));
});

test("emissão anterior à v8 não ganha classificação", () => {
  const l = laudo("LAUDO_PATOLOGIAS", [item({ origem: "anomalia_endogena", natureza: "vicio_oculto" })]);
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
  e.layoutVersion = 7;
  const html = montarHTML({ ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto, "PERITO", null);
  assert.ok(!html.includes("Origem:"));
  assert.ok(!html.includes("Classificação das Ocorrências"));
});

test("validação: patologias exigem origem e natureza", () => {
  const p = validarParaExport({ status: "RASCUNHO", tipo: "LAUDO_PATOLOGIAS", observacoes: [item()] });
  assert.ok(p.some((x) => x.codigo === "ORIGEM_AUSENTE"));
  assert.ok(p.some((x) => x.codigo === "NATUREZA_AUSENTE"));
  const ok = validarParaExport({
    status: "RASCUNHO",
    tipo: "LAUDO_PATOLOGIAS",
    observacoes: [item({ origem: "forca_maior", natureza: "fenomenos_naturais", criticidadeOrigem: "perito" })],
  });
  assert.deepEqual(ok, []);
});

test("validação: inspeção exige origem do IBAPE e aceita 'não classificável'", () => {
  const sem = validarParaExport({ status: "RASCUNHO", tipo: "INSPECAO_PREDIAL", observacoes: [item()] });
  assert.ok(sem.some((x) => x.codigo === "ORIGEM_AUSENTE"));
  assert.ok(!sem.some((x) => x.codigo === "NATUREZA_AUSENTE"));
  const fortuito = validarParaExport({
    status: "RASCUNHO",
    tipo: "INSPECAO_PREDIAL",
    observacoes: [item({ origem: "caso_fortuito" })],
  });
  assert.ok(fortuito.some((x) => x.codigo === "ORIGEM_AUSENTE"), "caso fortuito não é classe do IBAPE");
  const nc = validarParaExport({
    status: "RASCUNHO",
    tipo: "INSPECAO_PREDIAL",
    observacoes: [item({ origem: "nao_classificavel" })],
  });
  assert.ok(!nc.some((x) => x.codigo === "ORIGEM_AUSENTE"));
});

test("patologias: anamnese e ensaios em seções próprias e na metodologia", () => {
  const html = montarHTML(
    laudo("LAUDO_PATOLOGIAS", [item({ origem: "anomalia_endogena", natureza: "vicio_oculto" })], {
      anamnese: "Fissura surgiu em 2024, após reforma do pavimento superior.",
      ensaiosRealizados: ["Inspeção visual", "Pacômetro (cobrimento)"],
      resultadosEnsaios: "Cobrimento medido entre 12 e 18 mm.",
    }),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Anamnese</h2>"));
  assert.ok(html.includes("Ensaios e Resultados</h2>"));
  assert.ok(html.includes("Cobrimento medido entre 12 e 18 mm."));
  assert.ok(!html.includes('<td class="label">Anamnese</td>'), "não repete na caracterização");

  const t = textosDoLaudo("LAUDO_PATOLOGIAS", 8, { temFotos: false, ensaios: true, anamnese: true });
  assert.match(t.metodologia, /\(a\) anamnese/);
  assert.match(t.metodologia, /métodos e ensaios indicados/);
  assert.match(t.metodologia, /origem e à natureza/);
  const sem = textosDoLaudo("LAUDO_PATOLOGIAS", 8, { temFotos: false });
  assert.ok(!/anamnese|ensaios indicados/.test(sem.metodologia), "não afirma o que não foi feito");
});
