import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoLaudo } from "@prisma/client";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { LIMITACOES_ITENS_PADRAO, limitacoesDoTipo, limitacoesPadrao } from "../limitacoes.js";

/**
 * Itens mínimos do laudo na ABNT NBR 13752:2024 (layoutVersion 7):
 * solicitante e objeto identificados à parte, profissional com graduação,
 * documentos considerados e ressalvas coerentes com o que foi feito.
 */

const laudo = (
  tipo: TipoLaudo,
  respostasTemplate: Record<string, unknown> | null = null,
  formacao: string | null = "Engenheiro Civil",
): LaudoCompleto =>
  ({
    numeroLaudo: "XX-2026-001",
    tipo,
    cliente: "Construtora Exemplo",
    cpfCnpj: null,
    endereco: "Rua Vizinha, 10",
    dataVistoria: new Date("2026-11-04"),
    latitude: null,
    longitude: null,
    respostasTemplate,
    conteudoGerado: null,
    observacoes: [{ id: "a", texto: "fissura na parede", criticidade: "medio" }],
    usuario: { nome: "Eng. Teste", crea: "CREA-DF 1", formacao, logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

test("identificação separa solicitante e objeto e traz a graduação", () => {
  const html = montarHTML(laudo("VISTORIA_CAUTELAR"), "PERITO", null);
  assert.ok(html.includes("<h2>Identificação</h2>"));
  assert.ok(html.includes(">Solicitante</td><td>Construtora Exemplo<"));
  assert.ok(html.includes(">Objeto da vistoria</td><td colspan=\"3\">Rua Vizinha, 10<"));
  assert.ok(html.includes("Eng. Teste, Engenheiro Civil"));
  assert.ok(html.includes('<div class="credencial">Engenheiro Civil</div>'));
});

test("sem formação informada, nada é inventado", () => {
  const html = montarHTML(laudo("VISTORIA_CAUTELAR", null, null), "PERITO", null);
  assert.ok(!html.includes("Engenheiro Civil"));
  assert.ok(html.includes(">Responsável técnico</td><td>Eng. Teste<"));
});

test("documentos considerados viram seção própria", () => {
  const html = montarHTML(
    laudo("LAUDO_PATOLOGIAS", { documentosConsiderados: "Projeto estrutural\n- Laudo anterior de 2024" }),
    "PERITO",
    null,
  );
  assert.ok(html.includes("Documentos Considerados</h2>"));
  assert.ok(html.includes("<li>Projeto estrutural</li>"));
  assert.ok(html.includes("<li>Laudo anterior de 2024</li>"));
  assert.ok(!html.includes(">Documentos considerados</td>"), "não repete na caracterização");
});

test("inspeção predial: documentos disponibilizados vão para a seção de documentos", () => {
  const html = montarHTML(
    laudo("INSPECAO_PREDIAL", { documentosAnalisados: ["Habite-se", "AVCB (Bombeiros)"] }),
    "PERITO",
    null,
  );
  // v11 (IBAPE 2025): quadro de documentos solicitados e disponibilizados.
  assert.ok(html.includes("Documentos Solicitados e Disponibilizados</h2>"));
  assert.ok(html.includes("<td>Habite-se</td>"));
});

test("ressalvas: constatação não fala em inspeção nem em causa", () => {
  const itens = limitacoesDoTipo("LAUDO_CONSTATACAO", null);
  assert.match(itens[0], /^A vistoria teve caráter não destrutivo/);
  assert.ok(!itens.some((i) => /causas apontadas/.test(i)));
  assert.ok(!itens.some((i) => /exclusivamente visual/.test(i)));
});

test("ressalvas: inspeção predial fala em inspeção e em causa provável", () => {
  const itens = limitacoesDoTipo("INSPECAO_PREDIAL", null);
  assert.match(itens[0], /^A inspeção/);
  assert.ok(itens.some((i) => /causas apontadas como prováveis/.test(i)));
});

test("ressalvas: método destrutivo declarado não vira 'não destrutivo'", () => {
  const itens = limitacoesDoTipo("LAUDO_PATOLOGIAS", {
    ensaiosRealizados: ["Inspeção visual", "Extração de testemunho"],
  });
  assert.ok(!/não destrutivo/.test(itens[0]));
  assert.match(itens[0], /métodos e ensaios indicados/);
});

test("ressalvas: instrumentos declarados são mencionados", () => {
  const itens = limitacoesDoTipo("LAUDO_CONSTATACAO", { metodologiaUtilizada: ["Termografia (infravermelho)"] });
  assert.match(itens[0], /instrumentos indicados neste laudo/);
});

test("ressalvas: entrega registra o limite dos testes de funcionamento", () => {
  assert.ok(limitacoesDoTipo("ENTREGA_IMOVEL", null).some((i) => /simples funcionamento/.test(i)));
  assert.ok(!limitacoesDoTipo("LAUDO_CONSTATACAO", null).some((i) => /simples funcionamento/.test(i)));
});

test("ressalvas: clima informado entra", () => {
  const itens = limitacoesDoTipo("LAUDO_CONSTATACAO", { condicoesClimaticas: "Chuvoso" });
  assert.ok(itens.some((i) => i.startsWith("Condição climática no momento da vistoria: chuvoso.")));
});

test("laudo emitido antes da v7 mantém identificação e ressalvas com que saiu", () => {
  const l = laudo("VISTORIA_CAUTELAR");
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
  e.layoutVersion = 6;
  const html = montarHTML({ ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto, "PERITO", null);
  assert.ok(html.includes("<h2>Dados do Solicitante</h2>"));
  assert.ok(html.includes("Limitações e Ressalvas"));
  assert.ok(html.includes(LIMITACOES_ITENS_PADRAO[0]));
  assert.ok(!html.includes('<div class="credencial">Engenheiro Civil</div>'));
  assert.deepEqual(limitacoesPadrao("VISTORIA_CAUTELAR", null, 6), LIMITACOES_ITENS_PADRAO);
});

test("emissão congela a formação de quem assinou", () => {
  const l = laudo("LAUDO_CONSTATACAO");
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
  assert.equal(e.emitente?.formacao, "Engenheiro Civil");
});
