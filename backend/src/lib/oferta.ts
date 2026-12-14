/**
 * A oferta comercial (docs/nova-oferta.md, aprovada em 14/12/2026).
 *
 * - Teste: 1 laudo completo por conta, só com prévia.
 * - Laudo avulso: 1 crédito = 1 laudo completo (R$ 89; pacote de 3 por R$ 199).
 * - Perito: R$ 129/mês ou R$ 1.188/ano. Fundadores (assinantes no lançamento)
 *   mantêm o preço antigo, R$ 99/mês, para sempre.
 * - Profissional: fora de venda; as assinaturas existentes continuam.
 *
 * Preços exibidos ficam aqui e no frontend (lib/planos.ts); quem cobra é o
 * Stripe, pelos IDs das variáveis de ambiente. Sem a variável, a opção some
 * da tela e o checkout recusa — nunca cobra um preço diferente do exibido.
 */

/** Preços em centavos — só para exibição e conferência do webhook. */
export const PRECO_CENTAVOS = {
  avulso: 8_900,
  pacote3: 19_900,
  peritoMensal: 12_900,
  peritoAnual: 118_800,
  peritoFundador: 9_900,
} as const;

/** Compras de pagamento único (créditos). */
export type Compra = "AVULSO" | "PACOTE3";
export const CREDITOS_DA_COMPRA: Record<Compra, number> = { AVULSO: 1, PACOTE3: 3 };
export const VALOR_DA_COMPRA: Record<Compra, number> = {
  AVULSO: PRECO_CENTAVOS.avulso,
  PACOTE3: PRECO_CENTAVOS.pacote3,
};

/** Validade do crédito não usado, a partir da compra. */
export const VALIDADE_CREDITO_MESES = 12;

/** Revisões do laudo avulso: até este prazo após a primeira emissão. */
export const REVISAO_AVULSO_MESES = 6;

/** Leituras de foto ("Preencher pela foto") por laudo. */
export const FOTOS_POR_LAUDO_TESTE = 10;
export const FOTOS_POR_LAUDO_AVULSO = 100;

export type CicloAssinatura = "mensal" | "anual";

/** IDs de preço do Stripe, lidos a cada uso (o Render pode mudar sem deploy). */
export function precosStripe() {
  return {
    avulso: process.env.STRIPE_PRICE_AVULSO || undefined,
    pacote3: process.env.STRIPE_PRICE_PACOTE3 || undefined,
    peritoMensal: process.env.STRIPE_PRICE_PERITO_MENSAL || undefined,
    peritoAnual: process.env.STRIPE_PRICE_PERITO_ANUAL || undefined,
    /** O preço original do Perito (R$ 99/mês): hoje, só para fundadores. */
    peritoFundador: process.env.STRIPE_PRICE_PERITO || undefined,
    /** Legado: só para reconhecer as assinaturas que ainda existem. */
    profissional: process.env.STRIPE_PRICE_PROFISSIONAL || undefined,
  };
}

/** Preço da assinatura do Perito para este usuário, ou null se não configurado. */
export function priceIdAssinatura(ciclo: CicloAssinatura, fundador: boolean): string | null {
  const p = precosStripe();
  if (ciclo === "anual") return p.peritoAnual ?? null;
  if (fundador) return p.peritoFundador ?? p.peritoMensal ?? null;
  return p.peritoMensal ?? null;
}

export function priceIdCompra(compra: Compra): string | null {
  const p = precosStripe();
  return (compra === "AVULSO" ? p.avulso : p.pacote3) ?? null;
}

/** O que a tela de planos pode oferecer a este usuário agora. */
export interface OfertasDisponiveis {
  avulso: boolean;
  pacote3: boolean;
  peritoMensal: boolean;
  peritoAnual: boolean;
  /** Preço mensal do Perito que este usuário paga, em centavos. */
  peritoMensalCentavos: number;
}

export function ofertasDisponiveis(fundador: boolean): OfertasDisponiveis {
  return {
    avulso: Boolean(priceIdCompra("AVULSO")),
    pacote3: Boolean(priceIdCompra("PACOTE3")),
    peritoMensal: Boolean(priceIdAssinatura("mensal", fundador)),
    peritoAnual: Boolean(priceIdAssinatura("anual", fundador)),
    peritoMensalCentavos:
      fundador && precosStripe().peritoFundador ? PRECO_CENTAVOS.peritoFundador : PRECO_CENTAVOS.peritoMensal,
  };
}

/** Soma meses a uma data (para validade de crédito e janela de revisão). */
export function somarMeses(d: Date, meses: number): Date {
  const r = new Date(d);
  r.setMonth(r.getMonth() + meses);
  return r;
}
