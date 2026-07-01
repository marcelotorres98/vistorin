import { Router, type Request, type Response } from "express";
import { z } from "zod";
import type Stripe from "stripe";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { getStripe, priceIdDoPlano } from "../lib/stripe.js";

export const stripeRouter = Router();

const FRONTEND = () =>
  (process.env.FRONTEND_URL ?? "http://localhost:3000").replace(/\/+$/, "");

// --- POST /api/stripe/create-checkout-session -------------------------------
const checkoutSchema = z.object({ plano: z.enum(["PROFISSIONAL", "PERITO"]) });

stripeRouter.post("/create-checkout-session", comUsuario, async (req, res) => {
  const parse = checkoutSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "Plano inválido" });

  const usuario = req.usuario!;
  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceIdDoPlano(parse.data.plano), quantity: 1 }],

      allow_promotion_codes: true,
      
      ...(usuario.stripeCustomerId
        ? { customer: usuario.stripeCustomerId }
        : { customer_email: usuario.email }),
      metadata: { usuarioId: usuario.id, plano: parse.data.plano },
      subscription_data: { metadata: { usuarioId: usuario.id, plano: parse.data.plano } },
      success_url: `${FRONTEND()}/dashboard?upgrade=success`,
      cancel_url: `${FRONTEND()}/configuracoes`,
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error("Erro ao criar checkout:", err);
    res.status(500).json({ erro: "Falha ao iniciar o checkout" });
  }
});

// --- GET /api/stripe/portal -------------------------------------------------
stripeRouter.get("/portal", comUsuario, async (req, res) => {
  const usuario = req.usuario!;
  if (!usuario.stripeCustomerId) {
    return res.status(400).json({ erro: "Nenhuma assinatura ativa encontrada" });
  }
  try {
    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: usuario.stripeCustomerId,
      return_url: `${FRONTEND()}/configuracoes`,
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error("Erro ao abrir portal:", err);
    res.status(500).json({ erro: "Falha ao abrir o portal" });
  }
});

// --- POST /api/stripe/webhook (sem auth, corpo raw) -------------------------
export async function stripeWebhookHandler(req: Request, res: Response) {
  const sig = req.headers["stripe-signature"];
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !sig) return res.status(400).send("Webhook não configurado");

  let stripe: Stripe;
  try {
    stripe = getStripe();
  } catch {
    return res.status(503).send("Stripe não configurado");
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, secret);
  } catch (err) {
    console.error("Assinatura de webhook inválida:", err);
    return res.status(400).send("Assinatura inválida");
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const usuarioId = session.metadata?.usuarioId;
        const plano = session.metadata?.plano as "PROFISSIONAL" | "PERITO" | undefined;
        if (usuarioId && plano) {
          let validoAte: Date | undefined;
          if (session.subscription) {
            const sub = await stripe.subscriptions.retrieve(session.subscription as string);
            // current_period_end pode estar na assinatura ou no item, conforme a versão da API
            const fim =
              (sub as unknown as { current_period_end?: number }).current_period_end ??
              sub.items?.data?.[0]?.current_period_end;
            if (fim) validoAte = new Date(fim * 1000);
          }
          await prisma.usuario.update({
            where: { id: usuarioId },
            data: {
              plano,
              stripeCustomerId: (session.customer as string) ?? undefined,
              stripeSubscriptionId: (session.subscription as string) ?? undefined,
              planoValidoAte: validoAte,
            },
          });
        }
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await prisma.usuario.updateMany({
          where: { stripeSubscriptionId: sub.id },
          data: { plano: "GRATUITO", stripeSubscriptionId: null, planoValidoAte: null },
        });
        break;
      }
      case "invoice.payment_failed": {
        const inv = event.data.object as Stripe.Invoice;
        console.warn("Pagamento falhou para o cliente:", inv.customer);
        break;
      }
    }
    res.json({ received: true });
  } catch (err) {
    console.error("Erro ao processar webhook:", err);
    res.status(500).send("Erro no processamento");
  }
}
