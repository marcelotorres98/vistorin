import { test } from "node:test";
import assert from "node:assert/strict";
import type { Plano, TipoLaudo } from "@prisma/client";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";
import { contrasteComBranco, corValida, COR_PADRAO } from "../identidade.js";
import { limitacoesDoTipo } from "../limitacoes.js";

/** Layout v15: identidade do PDF e verificações complementares da entrega. */

const usuario = {
  nome: "Ana Exemplo",
  crea: "CREA-DF 000000/D",
  logoUrl: null,
  carimboUrl: null,
  empresaNome: "Exemplo Engenharia Ltda",
  emitirComoEmpresa: true,
  corMarca: "#6B1E2E",
  contatoTelefone: "(61) 99999-0000",
  contatoEmail: "contato@exemplo.eng.br",
  contatoSite: "exemplo.eng.br",
  contatoEndereco: "SCS Quadra 2, Brasília - DF",
};

const laudo = (tipo: TipoLaudo = "LAUDO_CONSTATACAO", respostasTemplate: Record<string, unknown> = {}) =>
  ({
    numeroLaudo: "LC-2026-001",
    tipo,
    cliente: "Cliente",
    cpfCnpj: null,
    endereco: "Rua X, 1",
    dataVistoria: new Date("2026-11-10"),
    latitude: null,
    longitude: null,
    respostasTemplate,
    conteudoGerado: null,
    observacoes: [{ id: "a", titulo: "Fissura", texto: "texto" }],
    usuario,
  }) as unknown as LaudoCompleto;

const emitidoEm = (l: LaudoCompleto, versao: number, plano: Plano = "PROFISSIONAL") => {
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, plano);
  e.layoutVersion = versao;
  return { ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto;
};

test("cor da marca: só cores escuras o bastante para o texto branco", () => {
  assert.ok(corValida(COR_PADRAO));
  assert.ok(corValida("#6B1E2E"));
  assert.ok(!corValida("#F5D547"), "amarelo claro");
  assert.ok(!corValida("6B1E2E"), "sem #");
  assert.ok(contrasteComBranco("#000000") > 20);
});

test("Profissional: cor da marca, nome e contatos no cabeçalho", () => {
  const html = montarHTML(laudo(), "PROFISSIONAL", null);
  assert.ok(!html.includes(COR_PADRAO), "o azul-marinho padrão dá lugar à cor da marca");
  assert.ok(html.includes("#6B1E2E"));
  assert.ok(html.includes('<div class="marca-nome grande">Exemplo Engenharia Ltda</div>'));
  assert.ok(html.includes("(61) 99999-0000 &nbsp;·&nbsp; contato@exemplo.eng.br &nbsp;·&nbsp; exemplo.eng.br"));
  assert.ok(html.includes("SCS Quadra 2, Brasília - DF"));
});

test("em nome próprio, o cabeçalho leva o nome do profissional", () => {
  const html = montarHTML({ ...laudo(), usuario: { ...usuario, emitirComoEmpresa: false } } as LaudoCompleto, "PERITO", null);
  assert.ok(html.includes(">Ana Exemplo</div>"));
});

test("Gratuito: sem identidade — cor padrão e marca do Vistorin", () => {
  const html = montarHTML(laudo(), "GRATUITO", null);
  assert.ok(html.includes(COR_PADRAO));
  assert.ok(!html.includes(`class="marca-nome`));
  assert.ok(html.includes("Vistorin<small>"));
});

test("emissão v14 não ganha a identidade cadastrada depois", () => {
  const html = montarHTML(emitidoEm(laudo(), 14), "PROFISSIONAL", null);
  assert.ok(html.includes(COR_PADRAO));
  assert.ok(!html.includes(`class="marca-nome`));
});

test("entrega de obra: verificações complementares na seção de testes", () => {
  const html = montarHTML(
    laudo("ENTREGA_OBRA", {
      testesRealizados: ["Descargas"],
      verificacoesComplementares: ["Percussão em revestimentos (detecção de som cavo)", "Caimento de pisos para os ralos (teste com água)"],
    }),
    "PERITO",
    null,
  );
  assert.ok(/<h2>\d+\. Testes e Verificações<\/h2>/.test(html));
  assert.ok(html.includes("<strong>Verificações:</strong> Percussão em revestimentos (detecção de som cavo), Caimento de pisos"));
  assert.ok(!html.includes('<td class="label">Verificações complementares realizadas</td>'), "não repete na caracterização");
  const r = limitacoesDoTipo("ENTREGA_OBRA", { verificacoesComplementares: ["Percussão em revestimentos (detecção de som cavo)"] }, 15);
  assert.ok(r[0].includes("instrumentos indicados"));
});
