import { test } from "node:test";
import assert from "node:assert/strict";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { validarParaExport, type LaudoValidavel } from "../validacaoLaudo.js";
import { lerCapitulos, romano, tipoNoPlano } from "../pericial.js";
import { textoFormatado } from "../textoFormatado.js";

/** Laudo Pericial (layout v19). */

process.env.CLOUDINARY_URL = "cloudinary://chave:segredo@minhaconta";
const foto = (n: number) => `https://res.cloudinary.com/minhaconta/image/upload/v1/f${n}.jpg`;

const respostas = {
  papelPerito: "Perito do juízo",
  finalidade: "Judicial",
  processo: "1000000-00.2026.8.26.0000",
  juizo: "2ª Vara Cível",
  objetoPericia: "Muro de fechamento e talude",
  capitulos: [
    { id: "a", chave: "objeto", titulo: "Objeto, Objetivo e Finalidade", texto: "Apurar a causa da queda do muro." },
    { id: "b", chave: "pressupostos", titulo: "Pressupostos", texto: "" },
    { id: "c", chave: "historico", titulo: "Histórico", texto: "5.1. Eventos\n25/10/2026\tQueda do muro\n16/11/2026\tInundação", numeroOriginal: "5" },
    { id: "d", chave: "ocorrencias", titulo: "Descrição das Ocorrências", texto: "" },
    { id: "e", chave: "nexo", titulo: "Análise do Nexo Causal", texto: "Hipótese 1: drenagem insuficiente." },
    { id: "f", chave: "reparos", titulo: "Reparos e Estimativa de Custos", texto: "" },
    { id: "g", chave: "quesitos", titulo: "Respostas aos Quesitos", texto: "" },
    { id: "h", chave: "conclusao", titulo: "Conclusão", texto: "Há nexo causal com a drenagem." },
  ],
  quesitos: [
    { id: "q1", parte: "Autor", quesito: "O muro caiu por falta de drenagem?", resposta: "Sim, conforme o capítulo de nexo causal." },
    { id: "q2", parte: "Réu", quesito: "Houve chuva excepcional?", resposta: "Não há registro de chuva excepcional." },
  ],
};

const laudo = (extra: Record<string, unknown> = {}) =>
  ({
    numeroLaudo: "PE-2026-001",
    tipo: "LAUDO_PERICIAL",
    cliente: "Solicitante",
    cpfCnpj: null,
    endereco: "Rua X, 1, Amparo/SP",
    dataVistoria: new Date("2026-11-17"),
    latitude: null,
    longitude: null,
    respostasTemplate: respostas,
    conteudoGerado: { artRrt: "2620260000001" },
    observacoes: [
      { id: "o1", titulo: "Ruptura do muro", texto: "Muro rompido em 12 m.", origem: "anomalia_exogena", natureza: "avaria", imagemUrl: foto(1) },
      { id: "x1", papel: "anexo", titulo: "Ocorrência de 2020", texto: "", imagemUrl: foto(2), imagens: [{ url: foto(3), legenda: "Canil inundado" }] },
      { id: "o2", titulo: "Erosão do talude", texto: "Erosão generalizada.", origem: "anomalia_exogena", natureza: "deterioracao" },
    ],
    usuario: { nome: "Ana", crea: "CREA 1", formacao: "Engenheira Civil", logoUrl: null, carimboUrl: null, empresaNome: null, emitirComoEmpresa: false },
    ...extra,
  }) as unknown as LaudoCompleto;

test("PDF: capítulos na ordem do perito, sem as seções automáticas dos outros tipos", () => {
  const html = montarHTML(laudo(), "PERITO", null);
  const titulos = [...html.matchAll(/<h2>(\d+)\. ([^<]+)<\/h2>/g)].map((m) => `${m[1]}. ${m[2]}`);
  assert.deepEqual(titulos, [
    "1. Objeto, Objetivo e Finalidade",
    "2. Pressupostos",
    "3. Histórico",
    "4. Descrição das Ocorrências",
    "5. Análise do Nexo Causal",
    "6. Respostas aos Quesitos",
    "7. Conclusão",
    "8. Anexos Fotográficos",
    "9. Relação de Anexos",
    "10. Encerramento",
  ]);
  assert.ok(!html.includes("<h2>1. Introdução</h2>"));
  assert.ok(html.includes("<h2>Sumário</h2>"));
});

test("PDF: identificação com atuação, processo e objeto; assinatura como Perito do Juízo", () => {
  const html = montarHTML(laudo(), "PERITO", null);
  assert.ok(html.includes(">Local do objeto<"));
  assert.ok(html.includes("Perito do juízo</td><td class=\"k\">Finalidade</td><td>Judicial"));
  assert.ok(html.includes("1000000-00.2026.8.26.0000"));
  assert.ok(html.includes("Muro de fechamento e talude"));
  assert.ok(html.includes('<div class="credencial">Perito do Juízo</div>'));
});

test("PDF: capítulo importado renumerado, tabela do histórico e ressalvas padrão no capítulo vazio", () => {
  const html = montarHTML(laudo(), "PERITO", null);
  assert.ok(html.includes('<p class="tx-subtitulo">3.1. Eventos</p>'), "5.1 vira 3.1");
  assert.ok(html.includes('<table class="tx-tabela">'));
  assert.ok(/<h2>2\. Pressupostos<\/h2><ul class="lista-limitacoes">/.test(html), "sem texto: ressalvas padrão");
});

test("PDF: ocorrências numeradas sem os anexos; anexo com figuras I.1 e I.2 e relação de anexos", () => {
  const html = montarHTML(laudo(), "PERITO", null);
  assert.ok(html.includes("Ocorrência 01"));
  assert.ok(html.includes("Ocorrência 02"));
  assert.ok(!html.includes("Ocorrência 03"));
  assert.ok(html.includes("Anexo I — Ocorrência de 2020"));
  assert.ok(html.includes("Figura I.1 — Registro fotográfico"));
  assert.ok(html.includes("Figura I.2 — Canil inundado"));
  assert.ok(html.includes("Anexo I — Ocorrência de 2020 (2 fotos)."));
  assert.ok(html.includes("Anotação ou Registro de Responsabilidade Técnica nº 2620260000001."));
  assert.ok(html.includes("composto de 10 capítulos, 3 figuras e 1 anexo fotográfico"));
});

test("PDF: quesitos agrupados por parte, com resposta", () => {
  const html = montarHTML(laudo(), "PERITO", null);
  assert.ok(html.includes("Quesitos — Autor"));
  assert.ok(html.includes("<strong>Quesito 1:</strong> O muro caiu por falta de drenagem?"));
  assert.ok(html.includes("Quesitos — Réu"));
});

const validavel = (extra: Record<string, unknown> = {}) =>
  ({ ...(laudo() as unknown as Record<string, unknown>), status: "RASCUNHO", ...extra }) as unknown as LaudoValidavel;

test("validação: anexo não precisa de classificação; quesito sem resposta bloqueia", () => {
  assert.deepEqual(validarParaExport(validavel()), []);
  const semResposta = { ...respostas, quesitos: [{ id: "q", parte: "Juízo", quesito: "Qual a causa?", resposta: "" }] };
  const p = validarParaExport(validavel({ respostasTemplate: semResposta }));
  assert.equal(p.length, 1);
  assert.equal(p[0].codigo, "QUESITO_SEM_RESPOSTA");
  assert.match(p[0].mensagem, /^Quesito 1 \(Juízo\) sem resposta: "Qual a causa\?"/);
});

test("validação: quesitos numerados por parte, como no PDF", () => {
  const qs = [
    { id: "1", parte: "Autor", quesito: "A?", resposta: "Sim." },
    { id: "2", parte: "Réu", quesito: "B?", resposta: "Não." },
    { id: "3", parte: "Réu", quesito: "C?", resposta: "" },
  ];
  const p = validarParaExport(validavel({ respostasTemplate: { ...respostas, quesitos: qs } }));
  assert.match(p[0].mensagem, /^Quesito 2 \(Réu\) sem resposta: "C\?"/);
});

test("PDF: capítulos apagados não somem — ressalvas após o objeto; fichas e quesitos antes da conclusão", () => {
  const caps = [
    { id: "a", chave: "objeto", titulo: "Objeto", texto: "Apurar a causa." },
    { id: "h", chave: "historico", titulo: "Histórico", texto: "7.1. Eventos\nQueda do muro.", numeroOriginal: "7" },
    { id: "z", chave: "conclusao", titulo: "Conclusão", texto: "Há nexo." },
  ];
  const html = montarHTML(laudo({ respostasTemplate: { ...respostas, capitulos: caps } }), "PERITO", null);
  const titulos = [...html.matchAll(/<h2>(\d+)\. ([^<]+)<\/h2>/g)].map((m) => `${m[1]}. ${m[2]}`);
  assert.deepEqual(titulos.slice(0, 6), [
    "1. Objeto",
    "2. Pressupostos, Ressalvas e Condições Limitantes",
    "3. Histórico",
    "4. Descrição das Ocorrências",
    "5. Respostas aos Quesitos",
    "6. Conclusão",
  ]);
  assert.ok(html.includes('<p class="tx-subtitulo">3.1. Eventos</p>'), "renumeração certa depois da inserção");
});

test("validação: marcação para completar dentro de capítulo bloqueia", () => {
  const caps = [{ id: "z", chave: "conclusao", titulo: "Conclusão", texto: "Amparo/SP, [data]." }];
  const p = validarParaExport(validavel({ respostasTemplate: { ...respostas, capitulos: caps } }));
  assert.ok(p.some((x) => x.codigo === "TEXTO_PROVISORIO" && x.mensagem.includes("[data]")));
});

test("plano: Laudo Pericial fora do Gratuito", () => {
  assert.equal(tipoNoPlano("LAUDO_PERICIAL", "GRATUITO"), false);
  assert.equal(tipoNoPlano("LAUDO_PERICIAL", "PROFISSIONAL"), true);
  assert.equal(tipoNoPlano("LAUDO_CONSTATACAO", "GRATUITO"), true);
});

test("capítulos: sem dado gravado, os da norma; dado malformado não derruba", () => {
  assert.equal(lerCapitulos(null).length, 12);
  assert.deepEqual(
    lerCapitulos({ capitulos: [null, { chave: "xyz", texto: 3 }, { chave: "nexo", titulo: "" }] }).map((c) => [c.chave, c.titulo, c.texto]),
    [
      ["livre", "Capítulo", ""],
      ["nexo", "Análise do Nexo Causal", ""],
    ],
  );
  assert.equal(romano(14), "XIV");
});

test("renumeração só mexe nos subitens do capítulo de origem", () => {
  const html = textoFormatado("5.2. Título\n5. Outro\n15.2. Não mexe", { renumerar: { de: "5", para: "9" } });
  assert.ok(html.includes("9.2. Título"));
  assert.ok(html.includes("5. Outro"));
  assert.ok(html.includes("15.2. Não mexe"));
});
