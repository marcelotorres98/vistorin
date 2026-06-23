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

// Mapeia plano → Price ID configurado no painel do Stripe
export function priceIdDoPlano(plano: "PROFISSIONAL" | "PERITO"): string {
  const id =
    plano === "PROFISSIONAL"
      ? process.env.STRIPE_PRICE_PROFISSIONAL
      : process.env.STRIPE_PRICE_PERITO;
  if (!id) throw new Error(`Price ID não configurado para o plano ${plano}`);
  return id;
}
