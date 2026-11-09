import { test } from "node:test";
import assert from "node:assert/strict";
import { capitalizar, montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { textosDoLaudo, textosFixos } from "../../services/textosFixos.js";
import { registrarEmissao } from "../emissao.js";

const laudo = (observacoes: unknown[], tipo = "VISTORIA_CAUTELAR"): LaudoCompleto =>
  ({
    numeroLaudo: "VC-2026-999",
    tipo,
    cliente: "Cliente Teste",
    cpfCnpj: null,
    endereco: "Rua Teste, 1",
    dataVistoria: new Date("2026-11-04"),
    latitude: null,
    longitude: null,
    respostasTemplate: { descricaoObra: "construcao de predio com subsolo" },
    conteudoGerado: null,
    observacoes,
    usuario: { nome: "Eng. Teste", crea: "CREA-DF 1", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

const manual = {
  id: "a1",
  texto: "trinca na parede",
  criticidade: "medio",
  diagnostico: "DIAGNOSTICO_ESCRITO_A_MAO",
  causa: "CAUSA_ESCRITA_A_MAO",
  recomendacao: "RECOMENDACAO_ESCRITA_A_MAO",
};

// --- o plano limita a redação, não o documento --------------------------------

// Vale para os tipos com análise causal (inspeção predial, patologias). Na
// constatação esses campos não existem — ver modalidade.test.ts.
test("Gratuito: o que o perito escreveu à mão entra no PDF", () => {
  const html = montarHTML(laudo([manual], "INSPECAO_PREDIAL"), "GRATUITO", null);
  assert.ok(html.includes("DIAGNOSTICO_ESCRITO_A_MAO"));
  assert.ok(html.includes("CAUSA_ESCRITA_A_MAO"));
  assert.ok(html.includes("RECOMENDACAO_ESCRITA_A_MAO"));
});

test("Profissional: a causa escrita à mão entra no PDF", () => {
  const html = montarHTML(laudo([manual], "LAUDO_PATOLOGIAS"), "PROFISSIONAL", null);
  assert.ok(html.includes("CAUSA_ESCRITA_A_MAO"));
});

test("laudo emitido antes da v4 mantém a regra com que foi assinado", () => {
  const l = laudo([manual]);
  const e = registrarEmissao(l as unknown as Record<string, unknown>, 0, "GRATUITO");
  e.layoutVersion = 3;
  const emitido = { ...l, conteudoGerado: { emissao: e } } as unknown as LaudoCompleto;
  const html = montarHTML(emitido, "GRATUITO", null);
  assert.ok(!html.includes("DIAGNOSTICO_ESCRITO_A_MAO"));
  assert.ok(html.includes("à luz do dia"), "texto fixo antigo preservado");
});

// --- textos fixos sem afirmações não verificadas ------------------------------

test("textos v2 não afirmam fato não informado", () => {
  for (const tipo of Object.keys(textosFixos) as (keyof typeof textosFixos)[]) {
    const t = textosDoLaudo(tipo, 4, { temFotos: false });
    const tudo = `${t.introducao} ${t.metodologia}`;
    assert.ok(!/luz do dia/.test(tudo), `${tipo}: "luz do dia"`);
    assert.ok(!/registrado no CREA/.test(tudo), `${tipo}: exclui CAU`);
    if (tipo !== "RELATORIO_FOTOGRAFICO") {
      assert.ok(!/fotogr/i.test(t.metodologia), `${tipo}: afirma foto sem foto`);
    }
  }
});

test("laudo de patologias não afirma ensaios que a ressalva nega", () => {
  const t = textosDoLaudo("LAUDO_PATOLOGIAS", 4, { temFotos: true });
  assert.ok(!/ensaio/i.test(t.metodologia));
});

test("laudo de constatação não cita a NBR 16747", () => {
  const t = textosDoLaudo("LAUDO_CONSTATACAO", 4, { temFotos: true });
  assert.ok(!/16747/.test(t.metodologia));
});

test("com foto, a metodologia registra o registro fotográfico", () => {
  const t = textosDoLaudo("VISTORIA_CAUTELAR", 4, { temFotos: true });
  assert.ok(/registro fotográfico/.test(t.metodologia));
});

test("v1 continua idêntica (laudos emitidos)", () => {
  assert.equal(textosDoLaudo("VISTORIA_CAUTELAR", 3, { temFotos: false }), textosFixos.VISTORIA_CAUTELAR);
});

// --- texto cru ----------------------------------------------------------------

test("capitalizar só mexe na primeira letra", () => {
  assert.equal(capitalizar("piso da garagem com fissuras"), "Piso da garagem com fissuras");
  assert.equal(capitalizar("  ética"), "Ética");
  assert.equal(capitalizar(""), "");
});

test("quadro-resumo corta na palavra inteira", () => {
  const longo = "Foi constatada trinca inclinada a aproximadamente 45 graus, com abertura aproximada de 2 mm, iniciando no canto";
  const html = montarHTML(laudo([{ id: "a", texto: longo, criticidade: "minimo" }]), "PERITO", null);
  assert.ok(!html.includes("2 mm, in…"));
});

test("legenda não repete 'Figura' depois de 'Figura N —'", async () => {
  const { legendaLimpa } = await import("../../services/pdf.js");
  assert.equal(legendaLimpa("Figura registra extremidade de tubulação"), "Registra extremidade de tubulação");
  assert.equal(legendaLimpa("Foto 2 — fissura na parede"), "Fissura na parede");
  assert.equal(legendaLimpa("Fissura diagonal na alvenaria"), "Fissura diagonal na alvenaria");
  assert.equal(legendaLimpa(""), "Registro fotográfico");
});

// --- deterioração geral x grau de risco (Laudo de Patologias) ----------------

test("deterioração 'Crítico' sem nenhuma anomalia crítica bloqueia", async () => {
  const { validarParaExport } = await import("../validacaoLaudo.js");
  const p = validarParaExport({
    status: "RASCUNHO",
    tipo: "LAUDO_PATOLOGIAS",
    respostasTemplate: { grauDeterioracao: "Crítico — risco iminente" },
    observacoes: [{ texto: "fissura", criticidade: "medio", criticidadeOrigem: "perito" }],
  });
  assert.ok(p.some((x) => x.codigo === "DETERIORACAO_INCOERENTE"));
});

test("deterioração 'Baixo' com anomalia estrutural crítica bloqueia", async () => {
  const { validarParaExport } = await import("../validacaoLaudo.js");
  const p = validarParaExport({
    status: "RASCUNHO",
    tipo: "LAUDO_PATOLOGIAS",
    respostasTemplate: { grauDeterioracao: "Baixo — sem comprometimento estrutural" },
    observacoes: [{ texto: "trinca no pilar", criticidade: "critico", sistema: "Estrutura", criticidadeOrigem: "perito" }],
  });
  assert.ok(p.some((x) => x.codigo === "DETERIORACAO_INCOERENTE"));
});

test("deterioração 'Médio' com anomalia crítica não estrutural é aceita", async () => {
  const { validarParaExport } = await import("../validacaoLaudo.js");
  const p = validarParaExport({
    status: "RASCUNHO",
    tipo: "LAUDO_PATOLOGIAS",
    respostasTemplate: { grauDeterioracao: "Médio — comprometimento funcional" },
    observacoes: [{ texto: "pastilha caindo", criticidade: "critico", sistema: "Fachadas e revestimentos", criticidadeOrigem: "perito" }],
  });
  assert.ok(!p.some((x) => x.codigo === "DETERIORACAO_INCOERENTE"));
});

// --- redação com contexto do laudo e fotos -----------------------------------

test("a redação recebe a caracterização do laudo como contexto", async () => {
  const { montarMensagemUsuario } = await import("../../services/enriquecimento.js");
  const m = montarMensagemUsuario({
    texto: "trinca no muro",
    tipoLaudo: "Vistoria Cautelar",
    caracterizacao: [{ label: "Descrição da obra", valor: "escavação\ncom estacas" }],
  });
  assert.ok(m.includes("CARACTERIZAÇÃO DO LAUDO"));
  assert.ok(m.includes("- Descrição da obra: escavação com estacas"));
  assert.ok(m.includes('"""trinca no muro"""'));
});

test("sem texto, a redação parte das fotos e pede uma legenda por foto", async () => {
  const { montarMensagemUsuario, MAX_FOTOS } = await import("../../services/enriquecimento.js");
  const m = montarMensagemUsuario({
    texto: "",
    tipoLaudo: "Laudo de Patologias",
    imagens: ["https://x/1.jpg", "https://x/2.jpg", "https://x/3.jpg", "https://x/4.jpg"],
  });
  assert.ok(m.includes("a constatação parte apenas das fotos"));
  assert.ok(m.includes(`Fotos anexadas: ${MAX_FOTOS}`));
});

// --- sumário -----------------------------------------------------------------

const cincoComTitulo = () =>
  [1, 2, 3, 4, 5].map((n) => ({
    id: `a${n}`,
    titulo: `Titulo da anomalia ${n}`,
    texto: `descricao longa da anomalia numero ${n} que nao deve aparecer no sumario`,
    criticidade: "minimo",
    imagemUrl: n === 1 ? "https://x/foto.jpg" : undefined,
  }));

test("sumário usa o título da anomalia, não a descrição cortada", () => {
  const html = montarHTML(laudo(cincoComTitulo(), "INSPECAO_PREDIAL"), "PERITO", null);
  const sumario = html.slice(html.indexOf("<h2>Sumário</h2>"), html.indexOf("</table>", html.indexOf("<h2>Sumário</h2>")));
  assert.ok(sumario.includes("Anomalia 01 — Titulo da anomalia 1"));
  assert.ok(!sumario.includes("descricao longa"));
});

test("sumário não lista Anexo Fotográfico que o documento não tem", () => {
  const html = montarHTML(laudo(cincoComTitulo()), "PERITO", null);
  const sumario = html.slice(html.indexOf("<h2>Sumário</h2>"), html.indexOf("</table>", html.indexOf("<h2>Sumário</h2>")));
  assert.ok(!sumario.includes("Anexo Fotográfico"));
  assert.ok(!html.includes("<h2>Anexo Fotográfico</h2>"));
});
