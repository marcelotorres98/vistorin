import type { Plano } from "@prisma/client";

/**
 * Tradução de uma assinatura do Stripe para o plano no Vistorin.
 *
 * Módulo puro (sem chamada ao Stripe) para que a regra de acesso — a parte que
 * mexe com dinheiro de cliente — tenha teste próprio.
 *
 * O plano é decidido pelo PREÇO, não pelo metadata: o checkout grava
 * `metadata.plano`, mas uma troca de plano pelo portal do Stripe mantém o
 * metadata antigo. Ler o metadata faria quem desce de Perito para
 * Profissional continuar com o Perito pagando o Profissional.
 */

/** Status em que o cliente mantém o acesso. */
const COM_ACESSO = new Set([
  "active",
  "trialing",
  // Pagamento da renovação falhou e o Stripe está retentando. O acesso
  // continua durante as retentativas; se elas se esgotarem, o Stripe passa a
  // assinatura para `unpaid` ou `canceled`, e aí o plano cai.
  "past_due",
]);

/** Status em que o acesso acabou. */
const SEM_ACESSO = new Set(["canceled", "unpaid", "incomplete_expired", "paused"]);

export interface AssinaturaResumo {
  id: string;
  status: string;
  priceId?: string;
  /** Fim do período pago, em segundos Unix. */
  fimPeriodo?: number;
}

/**
 * Preços que dão cada plano. Uma lista: o Perito tem o preço dos fundadores
 * (o original, R$ 99/mês), o mensal e o anual da oferta de 12/2026.
 */
export interface PrecosPorPlano {
  PROFISSIONAL?: string | (string | undefined)[];
  PERITO?: string | (string | undefined)[];
}

function contem(precos: string | (string | undefined)[] | undefined, id: string): boolean {
  if (!precos) return false;
  return (Array.isArray(precos) ? precos : [precos]).some((p) => p && p === id);
}

/**
 * Plano que a assinatura dá direito, ou `null` quando não há o que mudar.
 *
 * `null` em dois casos, ambos deliberados:
 *  - status `incomplete`: o primeiro pagamento ainda não aconteceu, e quem
 *    ativa o plano é o `checkout.session.completed`;
 *  - preço desconhecido (ex.: um preço promocional criado no painel e não
 *    mapeado nas variáveis): trocar o plano por palpite é pior do que manter.
 */
export function planoDaAssinatura(
  a: Pick<AssinaturaResumo, "status" | "priceId">,
  precos: PrecosPorPlano,
): Plano | null {
  if (SEM_ACESSO.has(a.status)) return "GRATUITO";
  if (!COM_ACESSO.has(a.status)) return null;
  if (a.priceId && contem(precos.PERITO, a.priceId)) return "PERITO";
  if (a.priceId && contem(precos.PROFISSIONAL, a.priceId)) return "PROFISSIONAL";
  return null;
}

/**
 * Lê o que interessa de um objeto Subscription, aceitando os dois formatos da
 * API: nas versões recentes `current_period_end` mora no item da assinatura,
 * nas antigas, na própria assinatura.
 */
export function resumirAssinatura(sub: unknown): AssinaturaResumo {
  const s = sub as {
    id: string;
    status: string;
    current_period_end?: number;
    items?: { data?: { price?: { id?: string }; current_period_end?: number }[] };
  };
  const item = s.items?.data?.[0];
  return {
    id: s.id,
    status: s.status,
    priceId: item?.price?.id,
    fimPeriodo: item?.current_period_end ?? s.current_period_end,
  };
}

/**
 * Id da assinatura de uma fatura, nos dois formatos da API: nas versões
 * recentes ele saiu de `invoice.subscription` e foi para
 * `invoice.parent.subscription_details.subscription`.
 */
export function idAssinaturaDaFatura(inv: unknown): string | null {
  const i = inv as {
    subscription?: string | { id: string } | null;
    parent?: { subscription_details?: { subscription?: string | { id: string } | null } | null } | null;
  };
  const bruto = i.parent?.subscription_details?.subscription ?? i.subscription ?? null;
  if (!bruto) return null;
  return typeof bruto === "string" ? bruto : bruto.id;
}

/** Campos do usuário a gravar para refletir a assinatura. `null` = não mexer. */
export function atualizacaoDoUsuario(
  a: AssinaturaResumo,
  precos: PrecosPorPlano,
): {
  plano?: Plano;
  stripeSubscriptionId?: null;
  planoValidoAte?: Date | null;
} | null {
  const plano = planoDaAssinatura(a, precos);

  if (plano === "GRATUITO") {
    return { plano, stripeSubscriptionId: null, planoValidoAte: null };
  }

  // A validade avança mesmo com preço desconhecido: o cliente pagou, e a tela
  // de Configurações não pode mostrar data vencida.
  const validade =
    a.fimPeriodo && COM_ACESSO.has(a.status) ? new Date(a.fimPeriodo * 1000) : undefined;

  const dados = {
    ...(plano ? { plano } : {}),
    ...(validade ? { planoValidoAte: validade } : {}),
  };
  return Object.keys(dados).length ? dados : null;
}
