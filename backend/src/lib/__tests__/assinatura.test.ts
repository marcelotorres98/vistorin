import { test } from "node:test";
import assert from "node:assert/strict";
import {
  atualizacaoDoUsuario,
  idAssinaturaDaFatura,
  planoDaAssinatura,
  resumirAssinatura,
} from "../assinatura.js";

const PRECOS = { PROFISSIONAL: "price_prof", PERITO: "price_perito" };
const FIM = 1796256000; // 2026-12-03T00:00:00Z

// --- plano pelo preço, não pelo metadata -------------------------------------

test("assinatura ativa no preço do Perito dá Perito", () => {
  assert.equal(planoDaAssinatura({ status: "active", priceId: "price_perito" }, PRECOS), "PERITO");
});

test("troca de plano pelo portal: vale o preço novo", () => {
  // O metadata da assinatura continuaria dizendo PERITO; o preço é o que manda.
  assert.equal(planoDaAssinatura({ status: "active", priceId: "price_prof" }, PRECOS), "PROFISSIONAL");
});

test("preço desconhecido não muda o plano", () => {
  assert.equal(planoDaAssinatura({ status: "active", priceId: "price_promo" }, PRECOS), null);
  assert.equal(planoDaAssinatura({ status: "active" }, PRECOS), null);
});

// --- status ------------------------------------------------------------------

test("past_due mantém o acesso durante as retentativas do Stripe", () => {
  assert.equal(planoDaAssinatura({ status: "past_due", priceId: "price_perito" }, PRECOS), "PERITO");
});

test("trialing dá acesso", () => {
  assert.equal(planoDaAssinatura({ status: "trialing", priceId: "price_perito" }, PRECOS), "PERITO");
});

for (const status of ["canceled", "unpaid", "incomplete_expired", "paused"]) {
  test(`status ${status} volta para Gratuito`, () => {
    assert.equal(planoDaAssinatura({ status, priceId: "price_perito" }, PRECOS), "GRATUITO");
  });
}

test("incomplete não mexe: quem ativa é o checkout", () => {
  assert.equal(planoDaAssinatura({ status: "incomplete", priceId: "price_perito" }, PRECOS), null);
});

// --- atualização do usuário --------------------------------------------------

test("renovação avança a validade e mantém o plano", () => {
  const d = atualizacaoDoUsuario(
    { id: "sub_1", status: "active", priceId: "price_perito", fimPeriodo: FIM },
    PRECOS,
  );
  assert.equal(d?.plano, "PERITO");
  assert.equal(d?.planoValidoAte?.toISOString().slice(0, 10), "2026-12-03");
});

test("cancelamento limpa assinatura e validade", () => {
  const d = atualizacaoDoUsuario({ id: "sub_1", status: "canceled", priceId: "price_perito" }, PRECOS);
  assert.deepEqual(d, { plano: "GRATUITO", stripeSubscriptionId: null, planoValidoAte: null });
});

test("preço desconhecido ainda avança a validade de quem pagou", () => {
  const d = atualizacaoDoUsuario(
    { id: "sub_1", status: "active", priceId: "price_promo", fimPeriodo: FIM },
    PRECOS,
  );
  assert.equal(d?.plano, undefined);
  assert.ok(d?.planoValidoAte);
});

test("incomplete não grava nada", () => {
  assert.equal(
    atualizacaoDoUsuario({ id: "sub_1", status: "incomplete", priceId: "price_perito", fimPeriodo: FIM }, PRECOS),
    null,
  );
});

// --- formatos da API ---------------------------------------------------------

test("resumo lê current_period_end no item (API recente)", () => {
  const r = resumirAssinatura({
    id: "sub_1",
    status: "active",
    items: { data: [{ price: { id: "price_perito" }, current_period_end: FIM }] },
  });
  assert.deepEqual(r, { id: "sub_1", status: "active", priceId: "price_perito", fimPeriodo: FIM });
});

test("resumo lê current_period_end na assinatura (API antiga)", () => {
  const r = resumirAssinatura({
    id: "sub_1",
    status: "active",
    current_period_end: FIM,
    items: { data: [{ price: { id: "price_perito" } }] },
  });
  assert.equal(r.fimPeriodo, FIM);
});

test("id da assinatura na fatura, nos dois formatos", () => {
  assert.equal(idAssinaturaDaFatura({ parent: { subscription_details: { subscription: "sub_novo" } } }), "sub_novo");
  assert.equal(idAssinaturaDaFatura({ subscription: "sub_antigo" }), "sub_antigo");
  assert.equal(idAssinaturaDaFatura({ subscription: { id: "sub_expandido" } }), "sub_expandido");
  assert.equal(idAssinaturaDaFatura({}), null); // fatura avulsa, sem assinatura
});

// --- oferta de 12/2026: vários preços dão o Perito ---------------------------

test("Perito com vários preços: fundador, mensal e anual", () => {
  const precos = { PROFISSIONAL: "price_prof", PERITO: ["price_99", "price_129", undefined, "price_1188"] };
  for (const priceId of ["price_99", "price_129", "price_1188"]) {
    assert.equal(planoDaAssinatura({ status: "active", priceId }, precos), "PERITO");
  }
  assert.equal(planoDaAssinatura({ status: "active", priceId: "price_prof" }, precos), "PROFISSIONAL");
  assert.equal(planoDaAssinatura({ status: "active", priceId: "price_outro" }, precos), null);
});
