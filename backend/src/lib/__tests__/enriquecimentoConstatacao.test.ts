import { test } from "node:test";
import assert from "node:assert/strict";
import { EnriquecimentoInvalidoError, parseResposta } from "../../services/enriquecimento.js";

/**
 * Regressão (11/2026): na constatação o prompt avisa que diagnóstico, causa e
 * recomendação são descartados, e o GPT-6.1 os devolve vazios. A validação não
 * pode recusar a resposta por isso — recusava toda redação de cautelar,
 * locação, entrega de obra, constatação e relatório.
 */
const resposta = (extra: Record<string, unknown> = {}) => ({
  conteudo: JSON.stringify({
    titulo: "Rejunte falhado no box",
    constatacao: "No box do banheiro da suíte, observa-se falha de rejunte em cerca de 60 cm.",
    diagnostico: "",
    causa_provavel: "",
    recomendacao: "",
    normas_aplicaveis: [],
    informacoes_faltantes: [],
    legendas: [],
    ...extra,
  }),
});

test("constatação: diagnóstico, causa e recomendação vazios são aceitos", () => {
  const d = parseResposta(resposta(), true);
  assert.match(d.constatacao, /rejunte/);
  assert.equal(d.diagnostico, "");
});

test("análise causal continua exigindo diagnóstico, causa e recomendação", () => {
  assert.throws(() => parseResposta(resposta(), false), EnriquecimentoInvalidoError);
});

test("constatação vazia continua sendo recusada", () => {
  assert.throws(() => parseResposta(resposta({ constatacao: "" }), true), EnriquecimentoInvalidoError);
});
