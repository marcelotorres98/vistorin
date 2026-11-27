import { test } from "node:test";
import assert from "node:assert/strict";
import { ehSubtitulo, textoFormatado } from "../textoFormatado.js";
import { marcacoesProvisorias } from "../textoProvisorio.js";
import { validarParaExport, type LaudoValidavel } from "../validacaoLaudo.js";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { registrarEmissao } from "../emissao.js";

/** Layout v18: texto formatado e bloqueio de marcações para completar. */

test("subtítulo: numerado ou em maiúsculas, curto e sem ponto final", () => {
  assert.ok(ehSubtitulo("5.2. Histórico de ocorrência anterior – ano de 2020"));
  assert.ok(ehSubtitulo("17. CONCLUSÃO TÉCNICA"));
  assert.ok(ehSubtitulo("LAUDO TÉCNICO DE ENGENHARIA"));
  assert.ok(!ehSubtitulo("1. Verificar o muro da divisa."), "frase com ponto final é parágrafo");
  assert.ok(!ehSubtitulo("A elaboração do presente laudo fundamentou-se nos procedimentos"));
  assert.ok(!ehSubtitulo("NBR"), "sigla solta não é título");
});

test("texto colado do Word: subtítulo, lista, tabela e parágrafo", () => {
  const html = textoFormatado(
    "4. METODOLOGIA\nA elaboração do laudo.\n•\tVistoria técnica;\n•\tInspeção <visual>;\n\nGrupo de despesas\tValor\nServiços emergenciais\tR$ 14.550,00\nTotal\tA levantar",
  );
  assert.equal(
    html,
    '<p class="tx-subtitulo">4. METODOLOGIA</p>' +
      '<p class="tx-par">A elaboração do laudo.</p>' +
      '<ul class="tx-lista"><li>Vistoria técnica;</li><li>Inspeção &lt;visual&gt;;</li></ul>' +
      '<table class="tx-tabela"><thead><tr><th>Grupo de despesas</th><th>Valor</th></tr></thead>' +
      "<tbody><tr><td>Serviços emergenciais</td><td>R$ 14.550,00</td></tr><tr><td>Total</td><td>A levantar</td></tr></tbody></table>",
  );
});

test("tabela com linhas de tamanhos diferentes completa as colunas", () => {
  const html = textoFormatado("A\tB\tC\nx\ty");
  assert.ok(html.includes("<tr><td>x</td><td>y</td><td></td></tr>"));
});

test("marcações para completar: pega os campos de modelo, ignora referências", () => {
  assert.deepEqual(
    marcacoesProvisorias("ART nº [preencher] em Amparo/SP, [data]. [NOME DO RESPONSÁVEL TÉCNICO] — Eng. [modalidade]"),
    ["[preencher]", "[data]", "[NOME DO RESPONSÁVEL TÉCNICO]", "[modalidade]"],
  );
  assert.deepEqual(marcacoesProvisorias("Conforme a NBR 13752 [1] e o laudo anterior [sic]."), []);
  assert.deepEqual(marcacoesProvisorias("ART\t[Preencher]"), ["[Preencher]"]);
});

const rascunho = (extra: Partial<LaudoValidavel> = {}): LaudoValidavel => ({
  status: "RASCUNHO",
  tipo: "RELATORIO_FOTOGRAFICO",
  observacoes: [{ texto: "Registro", imagens: [{ legenda: "Fachada em [data]" }] }],
  conteudoGerado: { conclusao: "Amparo/SP, [data]." },
  respostasTemplate: { finalidade: "Instrução", art: "[preencher]" },
  ...extra,
});

test("emissão bloqueada com marcações no item, na conclusão e nos dados", () => {
  const p = validarParaExport(rascunho()).filter((x) => x.codigo === "TEXTO_PROVISORIO");
  assert.equal(p.length, 3);
  assert.equal(p[0].anomalia, 1);
  assert.match(p[1].mensagem, /^Conclusão: .*\[data\]/);
  assert.match(p[2].mensagem, /^Dados do laudo: .*\[preencher\]/);
});

test("laudo já emitido não é revalidado", () => {
  assert.equal(validarParaExport(rascunho({ status: "GERADO" })).length, 0);
});

const laudo = {
  numeroLaudo: "LC-2026-001",
  tipo: "LAUDO_CONSTATACAO",
  cliente: "Cliente",
  cpfCnpj: null,
  endereco: "Rua X, 1",
  dataVistoria: new Date("2026-11-10"),
  latitude: null,
  longitude: null,
  respostasTemplate: {},
  conteudoGerado: null,
  observacoes: [{ id: "a", titulo: "Item", texto: "1. OBJETO\nTexto.\nA\tB\nC\tD" }],
  usuario: { nome: "Ana", crea: "CREA 1", logoUrl: null, carimboUrl: null, empresaNome: null, emitirComoEmpresa: false },
} as unknown as LaudoCompleto;

test("v18 formata o texto do item; emissão v17 continua só com quebras de linha", () => {
  const v18 = montarHTML(laudo, "PROFISSIONAL", null);
  assert.ok(v18.includes('<p class="tx-subtitulo">1. OBJETO</p>'));
  assert.ok(v18.includes('<table class="tx-tabela">'));
  const e = registrarEmissao(laudo as unknown as Record<string, unknown>, 0, "PROFISSIONAL");
  e.layoutVersion = 17;
  const v17 = montarHTML({ ...laudo, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto, "PROFISSIONAL", null);
  assert.ok(!v17.includes('class="tx-subtitulo"'));
  assert.ok(v17.includes("1. OBJETO<br>Texto."));
});
