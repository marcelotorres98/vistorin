import { test } from "node:test";
import assert from "node:assert/strict";
import { capitulosDaImportacao, importarTexto, tituloLegivel, verificarNorma } from "../pericial";

const TEXTO = `LAUDO TÉCNICO DE ENGENHARIA
Identificação\tInformações
Proprietário\tFulano
1. OBJETO DO LAUDO
Constatação dos danos.
2. OBJETIVO E FINALIDADE
Subsidiar procedimento.
3. METODOLOGIA E PROCEDIMENTOS TÉCNICOS
Vistoria técnica.
1. Verificar o muro.
4. HISTÓRICO E DESCRIÇÃO DOS FATOS
4.1. Primeiro evento
Queda do muro em 25/10/2026.
5. CARACTERIZAÇÃO E QUANTIFICAÇÃO DOS PREJUÍZOS MATERIAIS
Serviços\tValor
6. ANÁLISE DO NEXO CAUSAL
Drenagem.
7. CONCLUSÃO TÉCNICA
Há nexo causal.
8. RELAÇÃO DE ANEXOS
I\tFotos
9. ENCERRAMENTO
Amparo/SP, [data].`;

test("importação: capítulos de primeiro nível, subitens dentro e destino sugerido", () => {
  const imp = importarTexto(TEXTO);
  assert.ok(imp.preambulo.startsWith("LAUDO TÉCNICO DE ENGENHARIA"));
  assert.deepEqual(
    imp.capitulos.map((c) => [c.numeroOriginal, c.destino]),
    [
      ["1", "objeto"],
      ["2", "livre"], // "objeto" já usado: vira capítulo próprio, não se funde
      ["3", "metodologia"],
      ["4", "historico"],
      ["5", "reparos"],
      ["6", "nexo"],
      ["7", "conclusao"],
      ["8", "ignorar"],
      ["9", "ignorar"],
    ],
  );
  // "1. Verificar o muro." (frase, numeração que volta) fica no texto do capítulo 3.
  assert.match(imp.capitulos[2].texto, /1\. Verificar o muro\./);
  assert.match(imp.capitulos[3].texto, /^4\.1\. Primeiro evento/);
});

test("importação: os capítulos da norma que faltam entram vazios antes da conclusão", () => {
  const caps = capitulosDaImportacao(importarTexto(TEXTO));
  const chaves = caps.map((c) => c.chave);
  assert.equal(chaves[chaves.length - 1], "conclusao");
  for (const k of ["pressupostos", "documentos", "ocorrencias", "quesitos"]) assert.ok(chaves.includes(k as never), k);
  const hist = caps.find((c) => c.chave === "historico")!;
  assert.equal(hist.titulo, "Histórico e Descrição dos Fatos");
  assert.equal(hist.numeroOriginal, "4");
});

test("título em caixa alta fica legível", () => {
  assert.equal(tituloLegivel("ANÁLISE DO NEXO CAUSAL"), "Análise do Nexo Causal");
  assert.equal(tituloLegivel("Já está bom"), "Já está bom");
});

test("verificação da norma: aponta o que falta", () => {
  const itens = verificarNorma({
    respostas: {
      finalidade: "Judicial",
      capitulos: [{ id: "1", chave: "objeto", titulo: "Objeto", texto: "x" }],
      quesitos: [{ id: "q", parte: "Autor", quesito: "Qual a causa?", resposta: "" }],
    },
    observacoes: [{ id: "o", texto: "Fissura", origem: "anomalia_endogena" }],
  });
  const pendentes = itens.filter((i) => !i.ok).map((i) => i.rotulo);
  assert.deepEqual(pendentes, [
    "Procedimentos adotados na vistoria",
    "Documentos considerados",
    "Análise do nexo causal",
    "Classificação das ocorrências (origem e natureza)",
    "Relatório fotográfico",
    "Conclusão",
    "Método e sua aceitação na área",
    "Resposta a cada quesito",
  ]);
});
