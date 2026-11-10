import { test } from "node:test";
import assert from "node:assert/strict";
import { montarHTML, type LaudoCompleto } from "../../services/pdf.js";
import { limitacoesDoTipo } from "../limitacoes.js";
import { textosDoLaudo } from "../../services/textosFixos.js";

/** Inspeção predial conforme a Norma de Inspeção Predial do IBAPE (2025) — v11. */

const respostas = {
  nivelInspecao: "Nível 2 — média complexidade",
  sistemasInspecionados: ["Estrutura", "Cobertura"],
  sistemasNaoInspecionados: "Elevadores: casa de máquinas trancada.",
  responsavelLegal: "Fulano, síndico",
  equipe: "Eng. Civil Fulano (CREA 1)\nEng. Eletricista Beltrano (CREA 2)",
  documentosSolicitados: ["Habite-se", "AVCB (Bombeiros)", "Livro de manutenção"],
  documentosAnalisados: ["Habite-se"],
  analiseDocumentacao: "O AVCB não foi apresentado.",
  manutProgramaSistemas: "Não atende",
  manutNbr5674: "Atende",
  usoSistemas: "Regular",
  periodicidadeProximaInspecao: "5 anos",
};

const laudo = () =>
  ({
    numeroLaudo: "IP-2026-001",
    tipo: "INSPECAO_PREDIAL",
    cliente: "Condomínio Exemplo",
    cpfCnpj: null,
    endereco: "Rua X, 1",
    dataVistoria: new Date("2026-11-10"),
    latitude: null,
    longitude: null,
    respostasTemplate: respostas,
    conteudoGerado: { conclusao: "Conclusão." },
    observacoes: [
      { id: "a", titulo: "Infiltração na garagem", texto: "infiltração", criticidade: "critico", origem: "falha_manutencao", causa: "CAUSA_X" },
      { id: "b", titulo: "Fissura no muro", texto: "fissura", criticidade: "minimo", origem: "anomalia_endogena" },
    ],
    usuario: { nome: "Eng.", crea: "CREA 1", formacao: "Engenheiro Civil", logoUrl: null, carimboUrl: null },
  }) as unknown as LaudoCompleto;

const html = montarHTML(laudo(), "PERITO", null);

test("patamares de prioridade no lugar do grau de risco", () => {
  assert.ok(html.includes("Patamares de Prioridade</h2>"));
  assert.ok(html.includes("Norma de Inspeção Predial do IBAPE (2025), item 5.6"));
  assert.ok(!html.includes("Classificação de Grau de Risco"));
  const badges = [...html.matchAll(/class="ficha-badge[^"]*">([^<]+)</g)].map((m) => m[1].trim());
  assert.deepEqual(badges, ["PRIORIDADE 1", "PRIORIDADE 3"]);
  assert.ok(html.includes("<th>Prioridade</th>"));
  assert.ok(html.includes("Maior prioridade identificada nesta edificação:</strong> Prioridade 1."));
});

test("nível de inspeção mantido", () => {
  assert.ok(html.includes("Contextualização Técnico-Normativa"));
  assert.ok(html.includes("Nível 2"));
});

test("documentos solicitados x disponibilizados", () => {
  assert.ok(html.includes("Documentos Solicitados e Disponibilizados</h2>"));
  assert.ok(html.includes("<tr><td>AVCB (Bombeiros)</td><td>Sim</td><td>Não</td></tr>"));
  assert.ok(html.includes("<tr><td>Habite-se</td><td>Sim</td><td>Sim</td></tr>"));
  assert.ok(html.includes("O AVCB não foi apresentado."));
});

test("avaliação da manutenção só com os aspectos avaliados", () => {
  assert.ok(html.includes("Avaliação da Manutenção</h2>"));
  assert.ok(html.includes("<td>Não atende</td>"));
  assert.ok(html.includes("<td>Conformidade da gestão de manutenção com a ABNT NBR 5674</td><td>Atende</td>"));
  assert.ok(!html.includes("Atualização do programa de manutenção ao longo"), "aspecto em branco não é impresso");
});

test("avaliação do uso, periodicidade, escopo e identificação", () => {
  assert.ok(html.includes("Avaliação do Uso</h2>"));
  assert.ok(html.includes("<strong>Uso dos sistemas construtivos:</strong> regular."));
  assert.ok(html.includes("Periodicidade recomendada para nova inspeção predial:</strong> 5 anos."));
  assert.ok(html.includes("<strong>Sistemas não inspecionados:</strong> Elevadores"));
  assert.ok(html.includes(">Responsável legal pela edificação</td><td colspan=\"3\">Fulano, síndico<"));
  assert.ok(html.includes("Eng. Civil Fulano (CREA 1)<br>Eng. Eletricista Beltrano (CREA 2)"));
  assert.ok(!html.includes('<td class="label">Equipe da inspeção</td>'), "não repete na caracterização");
});

test("causa provável sai como hipótese", () => {
  assert.ok(html.includes(">Hipótese de causa<"));
  assert.ok(html.includes("CAUSA_X"));
});

test("metodologia com as etapas da norma e ressalva do que a inspeção não é", () => {
  const t = textosDoLaudo("INSPECAO_PREDIAL", 11, { temFotos: false });
  assert.match(t.metodologia, /\(g\) avaliação da manutenção/);
  assert.match(t.metodologia, /\(h\) avaliação do uso/);
  assert.ok(!/fotogr/i.test(t.metodologia));
  assert.ok(limitacoesDoTipo("INSPECAO_PREDIAL", null, 11).some((i) => /não se destina à apuração de nexos causais/.test(i)));
  assert.ok(!limitacoesDoTipo("INSPECAO_PREDIAL", null, 10).some((i) => /nexos causais/.test(i)));
});

test("patologias continuam com grau de risco", () => {
  const p = montarHTML(
    { ...laudo(), tipo: "LAUDO_PATOLOGIAS", respostasTemplate: null } as unknown as LaudoCompleto,
    "PERITO",
    null,
  );
  assert.ok(p.includes("<th>Grau de risco</th>"));
  assert.ok(!p.includes("PRIORIDADE 1"));
});
