import { test } from "node:test";
import assert from "node:assert/strict";
import { hashFonteConclusao, conclusaoEstaStale } from "../conclusao.js";
import { validarParaExport, type LaudoValidavel } from "../validacaoLaudo.js";

const obs = (over: Record<string, unknown> = {}) => ({
  id: "o1",
  texto: "fissura na alvenaria",
  criticidade: "minimo",
  criticidadeOrigem: "perito",
  ...over,
});

const laudo = (over: Partial<LaudoValidavel> = {}): LaudoValidavel => ({
  status: "RASCUNHO",
  observacoes: [obs()],
  conteudoGerado: null,
  conclusaoSourceHash: null,
  ...over,
});

const codigos = (l: LaudoValidavel, plano?: string) =>
  validarParaExport(l, { plano }).map((p) => p.codigo);

// --- staleness ---------------------------------------------------------------

test("alterar a criticidade de uma anomalia invalida a conclusão", () => {
  const antes = [obs({ criticidade: "minimo" })];
  const hash = hashFonteConclusao(antes);
  const depois = [obs({ criticidade: "critico" })];

  assert.equal(
    conclusaoEstaStale({ conclusao: "texto", hashArmazenado: hash, observacoes: antes }),
    false,
  );
  assert.equal(
    conclusaoEstaStale({ conclusao: "texto", hashArmazenado: hash, observacoes: depois }),
    true,
  );
});

test("incluir ou remover anomalia invalida a conclusão", () => {
  const base = [obs({ id: "a" })];
  const hash = hashFonteConclusao(base);
  assert.equal(
    conclusaoEstaStale({
      conclusao: "t",
      hashArmazenado: hash,
      observacoes: [...base, obs({ id: "b" })],
    }),
    true,
  );
  assert.equal(
    conclusaoEstaStale({ conclusao: "t", hashArmazenado: hash, observacoes: [] }),
    true,
  );
});

test("editar o texto da anomalia invalida a conclusão", () => {
  const base = [obs({ textoEnriquecido: "texto original" })];
  const hash = hashFonteConclusao(base);
  assert.equal(
    conclusaoEstaStale({
      conclusao: "t",
      hashArmazenado: hash,
      observacoes: [obs({ textoEnriquecido: "texto revisado" })],
    }),
    true,
  );
});

test("sem conclusão, ou sem hash (laudo antigo), não é stale", () => {
  assert.equal(
    conclusaoEstaStale({ conclusao: "", hashArmazenado: "abc", observacoes: [obs()] }),
    false,
  );
  assert.equal(
    conclusaoEstaStale({ conclusao: "t", hashArmazenado: null, observacoes: [obs()] }),
    false,
  );
});

// --- guard de export ---------------------------------------------------------

test("export liberado quando tudo está consistente", () => {
  assert.deepEqual(codigos(laudo()), []);
});

test("export bloqueado quando a conclusão está stale", () => {
  const l = laudo({
    conteudoGerado: { conclusao: "conclusão antiga" },
    conclusaoSourceHash: hashFonteConclusao([obs({ criticidade: "critico" })]),
  });
  assert.deepEqual(codigos(l), ["CONCLUSAO_DESATUALIZADA"]);
});

test("export bloqueado quando anomalia está sem criticidade", () => {
  const l = laudo({ observacoes: [obs({ criticidade: undefined })] });
  const p = validarParaExport(l);
  assert.deepEqual(p.map((x) => x.codigo), ["CRITICIDADE_AUSENTE"]);
  assert.equal(p[0].anomalia, 1); // aponta qual anomalia
});

test("export bloqueado quando a criticidade da IA não foi confirmada", () => {
  const l = laudo({ observacoes: [obs({ criticidadeOrigem: "ia" })] });
  assert.deepEqual(codigos(l), ["CRITICIDADE_NAO_CONFIRMADA"]);
});

test("export bloqueado quando a conclusão classifica risco no texto", () => {
  const observacoes = [obs()];
  const l = laudo({
    observacoes,
    conteudoGerado: { conclusao: "A fissura apresenta criticidade alta e exige reparo." },
    conclusaoSourceHash: hashFonteConclusao(observacoes),
  });
  assert.deepEqual(codigos(l), ["CONCLUSAO_CLASSIFICA_RISCO"]);
});

test("anomalia vazia não bloqueia o export", () => {
  const l = laudo({ observacoes: [obs(), { id: "x", texto: "  " }] });
  assert.deepEqual(codigos(l), []);
});

// --- carve-outs / retrocompatibilidade ---------------------------------------

test("laudo já emitido (GERADO/FINALIZADO) não é revalidado", () => {
  const quebrado = { observacoes: [obs({ criticidade: undefined })] };
  assert.deepEqual(codigos(laudo({ ...quebrado, status: "GERADO" })), []);
  assert.deepEqual(codigos(laudo({ ...quebrado, status: "FINALIZADO" })), []);
  // ...mas em rascunho, bloqueia
  assert.deepEqual(codigos(laudo({ ...quebrado, status: "RASCUNHO" })), ["CRITICIDADE_AUSENTE"]);
});

test("laudo antigo sem os campos novos: só cobra a criticidade", () => {
  const antigo = laudo({
    observacoes: [{ id: "a", texto: "trinca", criticidade: "medio" }], // sem criticidadeOrigem
    conteudoGerado: { conclusao: "conclusão gerada antes do versionamento" },
    conclusaoSourceHash: null, // laudo anterior ao hash
  });
  assert.deepEqual(codigos(antigo), []);
});

test("guard vale para o plano GRATUITO (PDF real, apenas com marca d'água)", () => {
  const l = laudo({ observacoes: [obs({ criticidade: undefined })] });
  assert.deepEqual(codigos(l, "GRATUITO"), ["CRITICIDADE_AUSENTE"]);
});

test("cada problema aponta a anomalia correspondente", () => {
  const l = laudo({
    observacoes: [obs({ id: "a" }), obs({ id: "b", criticidade: undefined }), obs({ id: "c", criticidadeOrigem: "ia" })],
  });
  const p = validarParaExport(l);
  assert.deepEqual(
    p.map((x) => [x.codigo, x.anomalia]),
    [
      ["CRITICIDADE_AUSENTE", 2],
      ["CRITICIDADE_NAO_CONFIRMADA", 3],
    ],
  );
});
