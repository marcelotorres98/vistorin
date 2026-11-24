import { Router } from "express";
import { createHash } from "node:crypto";
import { comUsuario } from "../middleware/auth.js";
import { limitarUso, TETOS } from "../middleware/limiteUso.js";
import { configCloudinary } from "../lib/cloudinaryAdmin.js";

/**
 * Upload ASSINADO para o Cloudinary.
 *
 * Antes o navegador enviava com um "upload preset" sem assinatura — cujo nome
 * fica visível no código do site, o que deixava qualquer pessoa subir arquivos
 * na conta. Agora só um usuário logado recebe a assinatura, válida para um
 * envio de imagem (o Cloudinary recusa assinatura com mais de 1 hora).
 *
 * Sem pasta e sem nome de arquivo: o Cloudinary gera o ID aleatório de 20
 * caracteres, o formato que a limpeza de órfãs reconhece (ID_DO_APP).
 */
export const uploadsRouter = Router();
uploadsRouter.use(comUsuario, limitarUso("upload", TETOS.upload));

/** Formatos aceitos: fotos e logos. SVG fica fora (pode carregar script). */
export const FORMATOS_UPLOAD = "jpg,jpeg,png,webp,heic,heif";

/** Assinatura do Cloudinary: parâmetros em ordem alfabética + segredo, SHA-1. */
export function assinarParametros(params: Record<string, string | number>, segredo: string): string {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(base + segredo).digest("hex");
}

// POST /api/uploads/assinatura
uploadsRouter.post("/assinatura", (_req, res) => {
  const c = configCloudinary();
  if (!c) return res.status(503).json({ erro: "Envio de fotos indisponível no momento." });

  const timestamp = Math.floor(Date.now() / 1000);
  const params = { allowed_formats: FORMATOS_UPLOAD, timestamp };
  res.json({
    cloudName: c.cloud,
    apiKey: c.chave,
    timestamp,
    allowedFormats: FORMATOS_UPLOAD,
    assinatura: assinarParametros(params, c.segredo),
  });
});
