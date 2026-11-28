import "dotenv/config";
import express from "express";
import { protegerProcesso, tratadorDeErros } from "./lib/errosAssincronos.js";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";

import { usuariosRouter } from "./routes/usuarios.js";
import { laudosRouter } from "./routes/laudos.js";
import { iaRouter } from "./routes/ia.js";
import { pdfRouter } from "./routes/pdf.js";
import { mapasRouter } from "./routes/mapas.js";
import { stripeRouter, stripeWebhookHandler } from "./routes/stripe.js";
import { blogRouter } from "./routes/blog.js";
import { manutencaoRouter } from "./routes/manutencao.js";
import { suporteRouter } from "./routes/suporte.js";
import { uploadsRouter } from "./routes/uploads.js";
import { anexosRouter } from "./routes/anexos.js";
import { prisma } from "./lib/prisma.js";

protegerProcesso();
const app = express();
app.disable("x-powered-by");
const PORT = Number(process.env.PORT) || 3001;

// Remove barra(s) final(is) — o Origin do navegador nunca tem barra no fim
const FRONTEND_URL = (process.env.FRONTEND_URL ?? "http://localhost:3000").replace(/\/+$/, "");

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  }),
);

// Webhook do Stripe precisa do corpo cru (antes do express.json)
app.post("/api/stripe/webhook", express.raw({ type: "*/*" }), stripeWebhookHandler);

app.use(express.json({ limit: "5mb" }));

// Injeta o contexto de autenticação do Clerk em todas as requisições
app.use(clerkMiddleware());

// Healthcheck
app.get("/health", (_req, res) => res.json({ status: "ok", servico: "vistorin-api" }));

// Keep-alive: consulta leve ao banco — evita a pausa do Supabase por
// inatividade (free tier) e mantém o serviço do Render acordado.
app.get("/keepalive", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, db: true, at: new Date().toISOString() });
  } catch (err) {
    console.error("Keepalive falhou:", err);
    res.status(503).json({ ok: false, db: false });
  }
});

// Rotas
app.use("/api/usuarios", usuariosRouter);
app.use("/api/laudos", laudosRouter);
app.use("/api/ia", iaRouter);
app.use("/api/pdf", pdfRouter);
app.use("/api/mapas", mapasRouter);
app.use("/api/stripe", stripeRouter);
app.use("/api/blog", blogRouter);
app.use("/api/manutencao", manutencaoRouter);
app.use("/api/suporte", suporteRouter);
app.use("/api/uploads", uploadsRouter);
app.use("/api/anexos", anexosRouter);

// 404
app.use((_req, res) => res.status(404).json({ erro: "Rota não encontrada" }));

// Erros (inclusive de handlers async): resposta curta, sem stack.
app.use(tratadorDeErros);

app.listen(PORT, () => {
  console.log(`🚀 Vistorin API rodando em http://localhost:${PORT}`);
});
