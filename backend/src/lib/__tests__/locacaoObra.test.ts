import { test } from "node:test";
import assert from "node:assert/strict";
import type { TipoLaudo } from "@prisma/client";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { PERFIL } from "../modalidade.js";
import { limitacoesDoTipo } from "../limitacoes.js";
import { constatacoesDocumentais } from "../constatacoesDocumentais.js";
import { textosDoLaudo } from "../../services/textosFixos.js";
import { instrucaoConclusao } from "../../services/openrouter.js";

/**
 * Entrega de Imóvel dividida em Vistoria de Locação (Lei 8.245/1991) e
 * Vistoria de Entrega e Recebimento de Obra (NBR 13752:2024, 7.3.3.6).
 */

const laudo = (tipo: TipoLaudo, respostasTemplate: Record<string, unknown>): LaudoCompleto =>
  ({
    numeroLaudo: "VL-2026-001",
    tipo,
    cliente: "Imobiliária Exemplo",
    cpfCnpj: null,
    endereco: "Rua Exemplo, 10, apto 21",
    dataVistoria: new Date("2026-11-10"),
    latitude: null,
    longitude: null,
    respostasTemplate,
    conteudoGerado: null,
    observacoes: [
      {
        id: "a",
        titulo: "Sala",
        texto: "piso porcelanato sem trincas",
        diagnostico: "DIAG",
        causa: "CAUSA",
        recomendacao: "RECOM",
      },
    ],
    usuario: { nome: "Eng. Teste", crea: "CREA-DF 1", formacao: "Engenheiro Civil", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

test("os dois tipos novos são constatação: sem causa, sem solução, sem prioridades", () => {
  for (const tipo of ["VISTORIA_LOCACAO", "ENTREGA_OBRA"] as TipoLaudo[]) {
    assert.equal(PERFIL[tipo].analiseCausal, false);
    const html = montarHTML(laudo(tipo, {}), "PERITO", null);
    for (const proibido of ["DIAG", "CAUSA", "RECOM", "Plano de Prioridades"]) {
      assert.ok(!html.includes(proibido), `${tipo}: ${proibido}`);
    }
  }
});

test("locação: partes na identificação, não na caracterização, e ciência ao final", () => {
  const html = montarHTML(
    laudo("VISTORIA_LOCACAO", {
      finalidadeLocacao: "Entrada (início da locação)",
      locador: "Fulano Locador",
      locatario: "Beltrano Locatário",
    }),
    "PERITO",
    null,
  );
  assert.ok(html.includes('>Locador</td><td colspan="3">Fulano Locador<'));
  assert.ok(html.includes('>Locatário</td><td colspan="3">Beltrano Locatário<'));
  assert.ok(!html.includes('<td class="label">Locador</td>'), "não repete na caracterização");
  assert.ok(html.includes("As partes declaram ciência do estado do imóvel"));
  assert.ok(html.includes("Vistoria de Locação"));
});

test("entrega de obra: sem ciência de locação e com o texto da NBR 13752", () => {
  const html = montarHTML(laudo("ENTREGA_OBRA", {}), "PERITO", null);
  assert.ok(!html.includes("As partes declaram ciência"));
  assert.ok(html.includes("7.3.3.6"));
  assert.ok(html.includes("A indicação de soluções técnicas de reparação não integra o escopo"));
});

test("textos: locação cita a Lei do Inquilinato; obra cita testes de simples funcionamento", () => {
  const loc = textosDoLaudo("VISTORIA_LOCACAO", 7, { temFotos: false });
  assert.ok(loc.objetivo.includes("Lei nº 8.245/1991"));
  const obra = textosDoLaudo("ENTREGA_OBRA", 7, { temFotos: false });
  assert.ok(obra.metodologia.includes("testes de simples funcionamento"));
  assert.ok(!/fotogr/i.test(obra.metodologia), "não afirma foto sem foto");
});

test("ressalvas: itens não testados e limite dos testes de funcionamento", () => {
  const itens = limitacoesDoTipo("ENTREGA_OBRA", { itensNaoTestados: "Instalação de gás\nAquecedor." });
  assert.ok(itens.includes("Instalações e equipamentos não testados: Instalação de gás; Aquecedor."));
  assert.ok(itens.some((i) => /simples funcionamento/.test(i)));
  assert.ok(limitacoesDoTipo("VISTORIA_LOCACAO", null).some((i) => /simples funcionamento/.test(i)));
});

test("manual de uso não entregue vira constatação documental; não informado não afirma ausência", () => {
  const nao = constatacoesDocumentais({ manualUsoRecebido: "Não" });
  assert.equal(nao[0]?.id, "manual-uso");
  assert.equal(nao[0]?.natureza, "ausencia");
  assert.equal(constatacoesDocumentais({ manualUsoRecebido: "Não informado" })[0]?.natureza, "nao_apurado");
  assert.deepEqual(constatacoesDocumentais({ manualUsoRecebido: "Sim" }), []);
});

test("conclusão da locação não qualifica desgaste ou mau uso", () => {
  const c = instrucaoConclusao(PERFIL.VISTORIA_LOCACAO, false, true);
  assert.ok(c.includes("desgaste natural, uso normal, mau uso"));
  assert.ok(!instrucaoConclusao(PERFIL.ENTREGA_OBRA).includes("mau uso"));
});
