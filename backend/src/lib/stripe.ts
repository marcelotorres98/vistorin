import Stripe from "stripe";

let cliente: Stripe | null = null;

export function getStripe(): Stripe {
  if (!cliente) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY não configurada");
    cliente = new Stripe(key);
  }
  return cliente;
}

// Os IDs de preço ficam em lib/oferta.ts (precosStripe).
