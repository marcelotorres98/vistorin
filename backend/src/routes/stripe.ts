import { Router, type Request, type Response } from "express";
import { z } from "zod";
import type Stripe from "stripe";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { getStripe, priceIdDoPlano } from "../lib/stripe.js";
import {
  atualizacaoDoUsuario,
  idAssinaturaDaFatura,
  resumirAssinatura,
} from "../lib/assinatura.js";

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
      // plano e sessão vão na URL para a conversão de assinatura no Analytics.
      success_url: `${FRONTEND()}/dashboard?upgrade=success&plano=${parse.data.plano}&sessao={CHECKOUT_SESSION_ID}`,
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

/**
 * Alinha o plano do usuário ao estado ATUAL da assinatura no Stripe.
 *
 * Relê a assinatura em vez de usar o corpo do evento: o Stripe não garante a
 * ordem de entrega, e um `subscription.updated` antigo chegando depois de um
 * `invoice.paid` regrediria o plano. Lendo a fonte, cada evento só serve de
 * gatilho, e a ordem deixa de importar.
 *
 * Atualiza por `stripeSubscriptionId`: contas sem assinatura (cortesias
 * concedidas à mão) nunca são tocadas por aqui.
 */
async function sincronizarAssinatura(stripe: Stripe, subId: string) {
  const sub = await stripe.subscriptions.retrieve(subId);
  const resumo = resumirAssinatura(sub);
  const precos = {
    PROFISSIONAL: process.env.STRIPE_PRICE_PROFISSIONAL,
    PERITO: process.env.STRIPE_PRICE_PERITO,
  };

  const dados = atualizacaoDoUsuario(resumo, precos);
  if (!dados) {
    console.warn(
      `Assinatura ${subId} (status ${resumo.status}, preço ${resumo.priceId ?? "?"}) sem plano mapeado — usuário mantido como está.`,
    );
    return;
  }

  const r = await prisma.usuario.updateMany({ where: { stripeSubscriptionId: subId }, data: dados });
  console.log(
    `Assinatura ${subId} sincronizada: status=${resumo.status} → ${dados.plano ?? "plano mantido"}` +
      `${dados.planoValidoAte ? `, válido até ${dados.planoValidoAte.toISOString().slice(0, 10)}` : ""}` +
      ` (${r.count} usuário)`,
  );
}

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
      // Troca de plano pelo portal, cancelamento agendado, passagem para
      // past_due/unpaid — e também o fim da assinatura.
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await sincronizarAssinatura(stripe, sub.id);
        break;
      }
      // Renovação paga: avança a validade. Sem isso a tela de Configurações
      // seguia mostrando a data do primeiro período depois de renovar.
      case "invoice.paid": {
        const subId = idAssinaturaDaFatura(event.data.object);
        if (subId) await sincronizarAssinatura(stripe, subId);
        break;
      }
      case "invoice.payment_failed": {
        // O acesso segue durante as retentativas do Stripe (status past_due).
        // Se elas se esgotarem, chega customer.subscription.updated/deleted.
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
