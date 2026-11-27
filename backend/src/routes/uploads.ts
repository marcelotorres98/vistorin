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

/** Transformação de entrada: o Cloudinary grava o arquivo já como JPG. */
export const CONVERTER_PARA_JPG = "f_jpg,q_90";

/**
 * Parâmetros assinados do envio. Arquivo HEIC/HEIF (iPhone, alguns Samsung)
 * chega como está quando o navegador não consegue convertê-lo — e o Chrome do
 * PDF não exibe HEIC. Para ele (`converter: "jpg"`), o Cloudinary grava JPG.
 * Os demais ficam como vieram: JPG não é recomprimido e logo/carimbo em PNG
 * mantêm a transparência. (O parâmetro `format` do upload NÃO converte HEIC —
 * testado; a transformação de entrada sim.)
 */
export function parametrosUpload(converter: unknown, timestamp: number): Record<string, string | number> {
  return converter === "jpg"
    ? { allowed_formats: FORMATOS_UPLOAD, timestamp, transformation: CONVERTER_PARA_JPG }
    : { allowed_formats: FORMATOS_UPLOAD, timestamp };
}

// POST /api/uploads/assinatura — uma assinatura vale para um lote inteiro de
// fotos (o Cloudinary aceita por até 1 hora): um pedido por lote, não por foto.
uploadsRouter.post("/assinatura", (req, res) => {
  const c = configCloudinary();
  if (!c) return res.status(503).json({ erro: "Envio de fotos indisponível no momento." });

  const timestamp = Math.floor(Date.now() / 1000);
  const params = parametrosUpload(req.body?.converter, timestamp);
  res.json({
    cloudName: c.cloud,
    apiKey: c.chave,
    timestamp,
    allowedFormats: FORMATOS_UPLOAD,
    ...(params.transformation ? { transformacao: params.transformation } : {}),
    assinatura: assinarParametros(params, c.segredo),
  });
});
