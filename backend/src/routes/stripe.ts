import { Router, type Request, type Response } from "express";
import { z } from "zod";
import type Stripe from "stripe";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { getStripe } from "../lib/stripe.js";
import {
  atualizacaoDoUsuario,
  idAssinaturaDaFatura,
  resumirAssinatura,
} from "../lib/assinatura.js";
import {
  CREDITOS_DA_COMPRA,
  precosStripe,
  priceIdAssinatura,
  priceIdCompra,
  type Compra,
} from "../lib/oferta.js";
import { acessoDoLaudo, planoPago, podeLiberarComCredito } from "../lib/acesso.js";
import { concederCreditos, liberarLaudoComCredito, revogarPorEstorno } from "../lib/creditos.js";
import { registrarEvento } from "../lib/eventos.js";

export const stripeRouter = Router();

const FRONTEND = () =>
  (process.env.FRONTEND_URL ?? "http://localhost:3000").replace(/\/+$/, "");

// --- POST /api/stripe/create-checkout-session -------------------------------
// Assinatura do Perito, mensal ou anual (docs/nova-oferta.md). O Profissional
// saiu de venda em 12/2026; as assinaturas existentes seguem pelo webhook.
const checkoutSchema = z.object({
  plano: z.enum(["PROFISSIONAL", "PERITO"]).default("PERITO"),
  ciclo: z.enum(["mensal", "anual"]).default("mensal"),
});

stripeRouter.post("/create-checkout-session", comUsuario, async (req, res) => {
  const parse = checkoutSchema.safeParse(req.body ?? {});
  if (!parse.success) return res.status(400).json({ erro: "Plano inválido" });
  if (parse.data.plano === "PROFISSIONAL") {
    return res.status(410).json({ erro: "O plano Profissional não está mais à venda. Conheça o Perito e o laudo avulso." });
  }

  const usuario = req.usuario!;
  if (planoPago(usuario) && usuario.stripeSubscriptionId) {
    return res.status(409).json({ erro: "Você já tem uma assinatura. Para mudar, use “Gerenciar assinatura”." });
  }
  const { ciclo } = parse.data;
  const preco = priceIdAssinatura(ciclo, usuario.fundador);
  if (!preco) return res.status(503).json({ erro: "Esta opção ainda não está disponível." });

  try {
    const stripe = getStripe();
    const metadata = { usuarioId: usuario.id, plano: "PERITO", ciclo };
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: preco, quantity: 1 }],
      allow_promotion_codes: true,
      ...(usuario.stripeCustomerId
        ? { customer: usuario.stripeCustomerId }
        : { customer_email: usuario.email }),
      metadata,
      subscription_data: { metadata },
      // plano e sessão vão na URL para a conversão de assinatura no Analytics.
      success_url: `${FRONTEND()}/dashboard?upgrade=success&plano=PERITO&ciclo=${ciclo}&sessao={CHECKOUT_SESSION_ID}`,
      cancel_url: `${FRONTEND()}/planos`,
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error("Erro ao criar checkout:", err);
    res.status(500).json({ erro: "Falha ao iniciar o checkout" });
  }
});

// --- POST /api/stripe/comprar -----------------------------------------------
// Laudo avulso (1 crédito) ou pacote de 3. Pagamento único: cartão ou Pix,
// conforme os métodos ativos no painel do Stripe. Com laudoId, o crédito é
// aplicado nesse laudo assim que o pagamento é confirmado.
const compraSchema = z.object({
  compra: z.enum(["AVULSO", "PACOTE3"]),
  laudoId: z.string().min(1).optional(),
});

stripeRouter.post("/comprar", comUsuario, async (req, res) => {
  const parse = compraSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "Compra inválida" });

  const usuario = req.usuario!;
  const { compra, laudoId } = parse.data;
  const preco = priceIdCompra(compra);
  if (!preco) return res.status(503).json({ erro: "Esta opção ainda não está disponível." });

  if (laudoId) {
    const laudo = await prisma.laudo.findFirst({ where: { id: laudoId, usuarioId: usuario.id }, select: { id: true } });
    if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });
  }

  const volta = laudoId ? `/laudo/${laudoId}/preview` : "/novo-laudo";
  try {
    const stripe = getStripe();
    const metadata: Record<string, string> = { usuarioId: usuario.id, compra, ...(laudoId ? { laudoId } : {}) };
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: preco, quantity: 1 }],
      allow_promotion_codes: true,
      ...(usuario.stripeCustomerId
        ? { customer: usuario.stripeCustomerId }
        : { customer_email: usuario.email, customer_creation: "always" as const }),
      metadata,
      payment_intent_data: { metadata },
      success_url: `${FRONTEND()}${volta}?compra=ok&item=${compra}&sessao={CHECKOUT_SESSION_ID}`,
      cancel_url: `${FRONTEND()}${volta}?compra=cancelada`,
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error("Erro ao criar compra:", err);
    res.status(500).json({ erro: "Falha ao iniciar a compra" });
  }
});

// --- GET /api/stripe/compra/:sessao -----------------------------------------
// A tela de volta do checkout consulta aqui até o pagamento confirmar (o Pix
// pode levar alguns instantes). Se o webhook atrasou, concede daqui — a
// concessão é idempotente, então não há crédito em dobro.
stripeRouter.get("/compra/:sessao", comUsuario, async (req, res) => {
  const usuario = req.usuario!;
  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(req.params.sessao);
    if (session.mode !== "payment" || session.metadata?.usuarioId !== usuario.id) {
      return res.status(404).json({ erro: "Compra não encontrada" });
    }
    if (session.payment_status === "paid") {
      await concederDaSessao(session);
      return res.json({ status: "pago" });
    }
    if (session.status === "expired") return res.json({ status: "expirado" });
    res.json({ status: "pendente" });
  } catch (err) {
    console.error("Erro ao consultar compra:", err);
    res.status(502).json({ erro: "Não foi possível consultar o pagamento agora." });
  }
});

/**
 * Compra paga → créditos (e, se veio de um laudo, o desbloqueio dele).
 * Idempotente: pode ser chamada pelo webhook e pela consulta da tela.
 */
async function concederDaSessao(session: Stripe.Checkout.Session) {
  const usuarioId = session.metadata?.usuarioId;
  const compra = session.metadata?.compra as Compra | undefined;
  if (!usuarioId || !compra || !(compra in CREDITOS_DA_COMPRA)) {
    console.warn(`Sessão ${session.id} sem metadados de compra — ignorada.`);
    return;
  }
  const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
  if (!usuario) {
    console.error(`Sessão ${session.id}: usuário ${usuarioId} não existe — créditos NÃO concedidos.`);
    return;
  }

  const paymentIntent =
    typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
  const novos = await concederCreditos({
    usuarioId,
    compra,
    stripeSessionId: session.id,
    stripePaymentIntentId: paymentIntent,
    valorTotalCentavos: session.amount_total,
  });
  const customer = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (customer && !usuario.stripeCustomerId) {
    await prisma.usuario.update({ where: { id: usuarioId }, data: { stripeCustomerId: customer } });
  }
  if (novos) console.log(`Compra ${session.id}: ${novos} crédito(s) concedido(s) ao usuário ${usuarioId}.`);

  // Veio do botão "Desbloquear" de um laudo: aplica o crédito nele.
  const laudoId = session.metadata?.laudoId;
  if (!laudoId) return;
  const laudo = await prisma.laudo.findFirst({ where: { id: laudoId, usuarioId } });
  if (!laudo || !podeLiberarComCredito(acessoDoLaudo(usuario, laudo))) return;
  const r = await liberarLaudoComCredito(usuarioId, laudoId);
  if (r !== "ok") return;
  const base = { usuarioId, laudoId, numeroLaudo: laudo.numeroLaudo, tipo: laudo.tipo, plano: usuario.plano };
  registrarEvento({ ...base, acao: "credito_usado", detalhe: { compra } });
  registrarEvento({ ...base, acao: "desbloqueado", detalhe: { compra } });
}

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
  const p = precosStripe();
  const precos = {
    PROFISSIONAL: p.profissional,
    // Fundadores (R$ 99), mensal e anual da oferta de 12/2026.
    PERITO: [p.peritoFundador, p.peritoMensal, p.peritoAnual],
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
      // Compra avulsa. Com cartão, chega paga no "completed"; com Pix, o
      // "completed" vem pendente e a confirmação chega depois, no
      // "async_payment_succeeded".
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "payment" && session.payment_status === "paid") await concederDaSessao(session);
        break;
      }
      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.warn(`Pagamento da compra ${session.id} não foi concluído (usuário ${session.metadata?.usuarioId ?? "?"}).`);
        break;
      }
      // Estorno total de uma compra: os créditos ainda não usados são revogados.
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
        if (!pi) break;
        if (!charge.refunded) {
          console.warn(`Estorno parcial em ${pi}: créditos mantidos — revisar à mão.`);
          break;
        }
        const r = await revogarPorEstorno(pi);
        if (r.revogados || r.jaUsados) {
          console.log(`Estorno ${pi}: ${r.revogados} crédito(s) revogado(s); ${r.jaUsados} já usado(s) em laudo.`);
        }
        break;
      }
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "payment") {
          if (session.payment_status === "paid") await concederDaSessao(session);
          else console.log(`Compra ${session.id} aguardando pagamento (${session.payment_status}).`);
          break;
        }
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
