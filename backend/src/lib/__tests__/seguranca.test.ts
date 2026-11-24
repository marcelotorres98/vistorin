import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import { tratadorDeErros } from "../errosAssincronos.js";
import { requisicaoPdfPermitida, urlImagemPermitida } from "../urlsImagem.js";
import { chaveConfere } from "../chaveSecreta.js";
import { registrarChamada, limparContagens } from "../../middleware/limiteUso.js";
import { assinarParametros } from "../../routes/uploads.js";

process.env.CLOUDINARY_URL = "cloudinary://chave:segredo@minhaconta";

test("imagens: só o Cloudinary da conta, por HTTPS", () => {
  assert.ok(urlImagemPermitida("https://res.cloudinary.com/minhaconta/image/upload/v1/abc.jpg"));
  assert.ok(urlImagemPermitida("https://res.cloudinary.com/minhaconta/image/upload/w_800/v1/abc.jpg"));
  for (const ruim of [
    "http://res.cloudinary.com/minhaconta/image/upload/v1/abc.jpg", // sem HTTPS
    "https://res.cloudinary.com/outraconta/image/upload/v1/abc.jpg", // outra conta
    "https://res.cloudinary.com.evil.com/minhaconta/image/upload/a.jpg",
    "https://user:senha@res.cloudinary.com/minhaconta/image/upload/a.jpg",
    "http://169.254.169.254/latest/meta-data/",
    "http://localhost:3001/health",
    "file:///etc/passwd",
    "javascript:alert(1)",
    "",
    null,
  ]) {
    assert.equal(urlImagemPermitida(ruim), false, String(ruim));
  }
});

test("PDF: Chrome só busca data:, a página e o Cloudinary da conta", () => {
  assert.ok(requisicaoPdfPermitida("data:image/png;base64,AAAA"));
  assert.ok(requisicaoPdfPermitida("about:blank"));
  assert.ok(requisicaoPdfPermitida("https://res.cloudinary.com/minhaconta/image/upload/v1/a.jpg"));
  assert.equal(requisicaoPdfPermitida("http://10.0.0.5/admin"), false);
  assert.equal(requisicaoPdfPermitida("https://fonts.googleapis.com/css"), false);
});

test("chave secreta: comparação correta, inclusive com tamanhos diferentes", () => {
  assert.ok(chaveConfere("abc123", "abc123"));
  assert.equal(chaveConfere("abc12", "abc123"), false);
  assert.equal(chaveConfere("", "abc123"), false);
  assert.equal(chaveConfere(undefined, "abc123"), false);
  assert.equal(chaveConfere("abc123", ""), false);
});

test("limite de uso: por minuto e por dia, contando só as chamadas aceitas", () => {
  limparContagens();
  const teto = { porMinuto: 3, porDia: 5 };
  const t0 = 1_000_000_000_000;
  assert.equal(registrarChamada("ia:u1", teto, t0), null);
  assert.equal(registrarChamada("ia:u1", teto, t0 + 1), null);
  assert.equal(registrarChamada("ia:u1", teto, t0 + 2), null);
  assert.equal(registrarChamada("ia:u1", teto, t0 + 3), "minuto");
  assert.equal(registrarChamada("ia:u2", teto, t0 + 3), null, "outro usuário não é afetado");
  // Passado o minuto, volta a aceitar até o teto do dia.
  assert.equal(registrarChamada("ia:u1", teto, t0 + 61_000), null);
  assert.equal(registrarChamada("ia:u1", teto, t0 + 61_001), null);
  assert.equal(registrarChamada("ia:u1", teto, t0 + 122_000), "dia");
  // No dia seguinte, renova.
  assert.equal(registrarChamada("ia:u1", teto, t0 + 24 * 3600_000 + 1), null);
  limparContagens();
});

test("assinatura do upload: parâmetros em ordem alfabética + segredo (SHA-1)", () => {
  const a = assinarParametros({ timestamp: 1700000000, allowed_formats: "jpg,png" }, "segredo");
  const b = assinarParametros({ allowed_formats: "jpg,png", timestamp: 1700000000 }, "segredo");
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{40}$/);
  assert.notEqual(a, assinarParametros({ allowed_formats: "jpg,png", timestamp: 1700000000 }, "outro"));
});

test("erro em handler async vira 500 em JSON, sem stack, e o servidor segue de pé", async () => {
  const app = express();
  app.use(express.json());
  app.get("/falha", async () => {
    throw new Error("banco fora do ar (detalhe interno)");
  });
  app.get("/ok", (_req, res) => res.json({ ok: true }));
  app.use(tratadorDeErros);

  const servidor = app.listen(0);
  try {
    const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
    const r = await fetch(`${base}/falha`);
    assert.equal(r.status, 500);
    const corpo = await r.text();
    assert.ok(!corpo.includes("detalhe interno") && !corpo.includes("at "), corpo);

    const json = await fetch(`${base}/ok`, { method: "GET" });
    assert.equal(json.status, 200);

    const invalido = await fetch(`${base}/ok`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{quebrado",
    });
    assert.equal(invalido.status, 400, "JSON quebrado responde 400, não página de erro");
    assert.deepEqual(await invalido.json(), { erro: "Requisição inválida." });
  } finally {
    servidor.close();
  }
});
