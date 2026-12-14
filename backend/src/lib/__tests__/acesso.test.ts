import { test } from "node:test";
import assert from "node:assert/strict";
import {
  acessoDoLaudo,
  liberacaoParaNovoLaudo,
  planoParaNovoLaudo,
  podeLiberarComCredito,
  type LaudoAcesso,
  type UsuarioAcesso,
} from "../acesso.js";
import { priceIdAssinatura, ofertasDisponiveis, somarMeses } from "../oferta.js";

const AGORA = new Date("2026-12-14T12:00:00Z");
const gratis: UsuarioAcesso = { plano: "GRATUITO", analisesImagemMes: 0, mesReferencia: null };
const perito: UsuarioAcesso = { plano: "PERITO", analisesImagemMes: 40, mesReferencia: "2026-12" };
const prof: UsuarioAcesso = { plano: "PROFISSIONAL", analisesImagemMes: 0, mesReferencia: null };
const laudo = (over: Partial<LaudoAcesso> = {}): LaudoAcesso => ({
  liberacao: null,
  primeiraEmissaoEm: null,
  analisesImagem: 0,
  ...over,
});

// --- assinatura ---------------------------------------------------------------

test("assinante: recursos do plano em qualquer laudo, cota de fotos mensal", () => {
  for (const liberacao of [null, "ASSINATURA", "TESTE", "AVULSO"] as const) {
    const a = acessoDoLaudo(perito, laudo({ liberacao }), AGORA);
    assert.equal(a.fonte, "ASSINATURA");
    assert.equal(a.plano, "PERITO");
    assert.equal(a.emitir, true);
    assert.equal(a.previa, false);
    assert.equal(a.docx, true);
    assert.equal(a.fotos.escopo, "mes");
    assert.equal(a.fotos.usadas, 40);
  }
});

test("Profissional legado continua com os recursos dele (sem DOCX)", () => {
  const a = acessoDoLaudo(prof, laudo({ liberacao: "ASSINATURA" }), AGORA);
  assert.equal(a.plano, "PROFISSIONAL");
  assert.equal(a.docx, false);
  assert.equal(a.emitir, true);
});

test("cota mensal zera quando o mês de referência é outro", () => {
  const a = acessoDoLaudo({ ...perito, mesReferencia: "2026-11" }, laudo(), AGORA);
  assert.equal(a.fotos.usadas, 0);
});

// --- teste --------------------------------------------------------------------

test("laudo de teste: tudo do Perito, só prévia, sem DOCX, 10 fotos no laudo", () => {
  const a = acessoDoLaudo(gratis, laudo({ liberacao: "TESTE", analisesImagem: 3 }), AGORA);
  assert.equal(a.fonte, "TESTE");
  assert.equal(a.plano, "PERITO");
  assert.equal(a.emitir, false);
  assert.equal(a.previa, true);
  assert.equal(a.docx, false);
  assert.equal(a.limites.iaEnriquecimento, true);
  assert.equal(a.limites.iaEsclarecimentos, true);
  assert.equal(a.limites.exportacaoDOCX, false);
  assert.deepEqual(a.fotos, { escopo: "laudo", limite: 10, usadas: 3 });
  assert.equal(podeLiberarComCredito(a), true);
});

// --- avulso -------------------------------------------------------------------

test("avulso antes de emitir: Perito completo, 100 fotos no laudo, endereço livre", () => {
  const a = acessoDoLaudo(gratis, laudo({ liberacao: "AVULSO" }), AGORA);
  assert.equal(a.fonte, "AVULSO");
  assert.equal(a.plano, "PERITO");
  assert.equal(a.emitir, true);
  assert.equal(a.docx, true);
  assert.equal(a.enderecoTravado, false);
  assert.equal(a.revisarAte, null);
  assert.deepEqual(a.fotos, { escopo: "laudo", limite: 100, usadas: 0 });
  assert.equal(podeLiberarComCredito(a), false);
});

test("avulso emitido: revisões por 6 meses, endereço travado", () => {
  const emitido = new Date("2026-12-01T12:00:00Z");
  const a = acessoDoLaudo(gratis, laudo({ liberacao: "AVULSO", primeiraEmissaoEm: emitido }), AGORA);
  assert.equal(a.emitir, true);
  assert.equal(a.enderecoTravado, true);
  assert.equal(a.revisarAte?.toISOString(), somarMeses(emitido, 6).toISOString());

  const depois = acessoDoLaudo(
    gratis,
    laudo({ liberacao: "AVULSO", primeiraEmissaoEm: emitido }),
    new Date("2027-06-02T12:00:00Z"),
  );
  assert.equal(depois.emitir, false, "fora do prazo de revisões");
  assert.equal(depois.docx, true, "o DOCX do laudo emitido continua");
});

// --- sem acesso ---------------------------------------------------------------

test("assinatura encerrada: laudo aguarda liberação, sem IA nem emissão", () => {
  const a = acessoDoLaudo(gratis, laudo({ liberacao: "ASSINATURA" }), AGORA);
  assert.equal(a.fonte, "NENHUM");
  assert.equal(a.emitir, false);
  assert.equal(a.previa, false);
  assert.equal(a.limites.iaEnriquecimento, false);
  assert.equal(a.limites.iaAnaliseImagem, false);
  assert.equal(podeLiberarComCredito(a), true);
});

test("laudo anterior à oferta, conta gratuita: regra antiga do Gratuito", () => {
  const a = acessoDoLaudo(gratis, laudo(), AGORA);
  assert.equal(a.fonte, "LEGADO");
  assert.equal(a.plano, "GRATUITO");
  assert.equal(a.emitir, true);
  assert.equal(podeLiberarComCredito(a), true);
});

// --- novo laudo ---------------------------------------------------------------

test("como nasce o próximo laudo", () => {
  const novo = { plano: "GRATUITO" as const, testeUsadoEm: null };
  const usado = { plano: "GRATUITO" as const, testeUsadoEm: AGORA };
  assert.equal(liberacaoParaNovoLaudo({ plano: "PERITO", testeUsadoEm: null }, 5), "ASSINATURA");
  assert.equal(liberacaoParaNovoLaudo(novo, 0), "TESTE");
  assert.equal(liberacaoParaNovoLaudo(novo, 2), "AVULSO", "com crédito, usa o crédito");
  assert.equal(liberacaoParaNovoLaudo(novo, 2, "TESTE"), "TESTE", "a pessoa pode preferir o teste");
  assert.equal(liberacaoParaNovoLaudo(usado, 1), "AVULSO");
  assert.equal(liberacaoParaNovoLaudo(usado, 0), null);
  assert.equal(liberacaoParaNovoLaudo(usado, 0, "TESTE"), null);
  assert.equal(planoParaNovoLaudo("TESTE", novo), "PERITO");
  assert.equal(planoParaNovoLaudo(null, usado), "GRATUITO");
  assert.equal(planoParaNovoLaudo("ASSINATURA", { plano: "PROFISSIONAL" }), "PROFISSIONAL");
});

// --- preços -------------------------------------------------------------------

test("fundador paga o preço antigo no mensal; anual é o mesmo para todos", () => {
  const antes = { ...process.env };
  try {
    process.env.STRIPE_PRICE_PERITO = "price_99";
    process.env.STRIPE_PRICE_PERITO_MENSAL = "price_129";
    process.env.STRIPE_PRICE_PERITO_ANUAL = "price_1188";
    assert.equal(priceIdAssinatura("mensal", true), "price_99");
    assert.equal(priceIdAssinatura("mensal", false), "price_129");
    assert.equal(priceIdAssinatura("anual", true), "price_1188");
    assert.equal(ofertasDisponiveis(true).peritoMensalCentavos, 9_900);
    assert.equal(ofertasDisponiveis(false).peritoMensalCentavos, 12_900);

    delete process.env.STRIPE_PRICE_PERITO_MENSAL;
    delete process.env.STRIPE_PRICE_AVULSO;
    assert.equal(priceIdAssinatura("mensal", false), null, "sem o preço novo, a opção some");
    assert.equal(ofertasDisponiveis(false).peritoMensal, false);
    assert.equal(ofertasDisponiveis(false).avulso, false);
  } finally {
    process.env = antes;
  }
});
