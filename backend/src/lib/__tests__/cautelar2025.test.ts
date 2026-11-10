import { test } from "node:test";
import assert from "node:assert/strict";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { limitacoesDoTipo } from "../limitacoes.js";

/** Vistoria cautelar conforme a norma do IBAPE/SP (2025) — layout v10. */

const respostas = {
  nivelVistoria: "Nível 2 — externa e interna",
  obraOrigem: "Edifício de 12 pavimentos com dois subsolos",
  enderecoObra: "Rua da Obra, 50 - Brasília, DF",
  estadoConservacao: "Regular",
  padraoConstrutivo: "Médio",
  autorizacaoAcesso: "Termo de autorização assinado",
};

const laudo = (r: Record<string, unknown> = respostas) =>
  ({
    numeroLaudo: "VC-2026-001",
    tipo: "VISTORIA_CAUTELAR",
    cliente: "Construtora Exemplo",
    cpfCnpj: null,
    endereco: "Rua Vizinha, 10 - Brasília, DF",
    dataVistoria: new Date("2026-11-10"),
    latitude: -15.8,
    longitude: -47.9,
    respostasTemplate: r,
    conteudoGerado: null,
    observacoes: [{ id: "a", texto: "fissura na fachada" }],
    usuario: { nome: "Eng.", crea: "CREA 1", formacao: "Engenheiro Civil", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

test("seção de nível de vistoria com o nível adotado", () => {
  const html = montarHTML(laudo(), "GRATUITO", null);
  assert.ok(html.includes("Nível de Vistoria</h2>"));
  assert.ok(html.includes("IBAPE/SP (2025), item 5"));
  assert.ok(html.includes('Nível 2 <span class="chip chip-adotado">Adotado neste laudo</span>'));
  assert.ok(!html.includes('<td class="label">Nível de vistoria</td>'), "não repete na caracterização");
});

test("estado de conservação do IBAPE/SP nas condições pré-existentes", () => {
  const html = montarHTML(laudo(), "GRATUITO", null);
  assert.ok(html.includes("<tr><td>Estado de conservação (IBAPE/SP)</td><td>Regular</td></tr>"));
});

test("croqui: legenda com imóvel e obra quando há endereço da obra", () => {
  const html = montarHTML(laudo(), "GRATUITO", "data:image/png;base64,AAA");
  assert.ok(html.includes("Croqui de localização — V: imóvel vistoriado · O: obra geradora da vistoria"));
  const sem = montarHTML(laudo({ ...respostas, enderecoObra: "" }), "PERITO", "data:image/png;base64,AAA");
  assert.ok(sem.includes("Localização do imóvel vistoriado"));
});

test("objetivo cita perpetuar a memória e as duas normas", () => {
  const html = montarHTML(laudo(), "GRATUITO", null);
  assert.ok(html.includes("perpetuar a memória"));
  assert.ok(html.includes("Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025)"));
});

test("ressalvas: abrangência sempre; nível 1 e acesso recusado quando for o caso", () => {
  const base = limitacoesDoTipo("VISTORIA_CAUTELAR", respostas);
  assert.ok(base.some((i) => i.startsWith("A área de abrangência da vistoria")));
  assert.ok(!base.some((i) => /nível 1/.test(i)));
  const restrita = limitacoesDoTipo("VISTORIA_CAUTELAR", {
    nivelVistoria: "Nível 1 — externa",
    autorizacaoAcesso: "Acesso recusado",
  });
  assert.ok(restrita.some((i) => /nível 1/.test(i)));
  assert.ok(restrita.some((i) => i.includes("(acesso recusado)")));
  assert.ok(!limitacoesDoTipo("VISTORIA_CAUTELAR", respostas, 9).some((i) => /abrangência/.test(i)));
});

test("cautelar emitida antes da v10 não muda", () => {
  const l = laudo();
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "PERITO");
  e.layoutVersion = 9;
  const html = montarHTML({ ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto, "PERITO", "data:x");
  assert.ok(!html.includes("Nível de Vistoria</h2>"));
  assert.ok(!html.includes("perpetuar a memória"));
  assert.ok(!html.includes("Croqui de localização"));
});
