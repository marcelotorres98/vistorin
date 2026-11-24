import { z } from "zod";
import { configCloudinary } from "./cloudinaryAdmin.js";

/**
 * Origem permitida das imagens que o SERVIDOR busca (PDF, DOCX) ou repassa à
 * IA: só o Cloudinary da própria conta, por HTTPS.
 *
 * Sem isso, uma URL qualquer gravada como foto, logo ou carimbo fazia o
 * servidor do Render abrir endereços arbitrários — inclusive da rede interna
 * (SSRF) — e, no DOCX, devolver o conteúdo baixado dentro do arquivo.
 *
 * Sem CLOUDINARY_URL configurada (desenvolvimento), aceita qualquer conta do
 * Cloudinary: o host continua restrito.
 */
export function urlImagemPermitida(url: unknown): boolean {
  if (typeof url !== "string" || url.length > 2000) return false;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.hostname !== "res.cloudinary.com" || u.port || u.username || u.password) {
    return false;
  }
  const cloud = configCloudinary()?.cloud;
  return cloud ? u.pathname.startsWith(`/${cloud}/image/upload/`) : /^\/[^/]+\/image\/upload\//.test(u.pathname);
}

/** Mensagem única para o perito quando a URL é recusada. */
export const ERRO_URL_IMAGEM = "Imagem inválida: envie a foto pelo próprio Vistorin.";

/**
 * Requisição que o Chrome do PDF pode fazer: o HTML em si (about:blank),
 * imagens embutidas (data:) e as imagens do Cloudinary da conta. O mapa e o
 * croqui já chegam embutidos em base64.
 */
export function requisicaoPdfPermitida(url: string): boolean {
  return url.startsWith("data:") || url === "about:blank" || urlImagemPermitida(url);
}

/** Campo de URL de imagem nas rotas (zod). */
export const urlImagemSchema = z.string().refine(urlImagemPermitida, ERRO_URL_IMAGEM);
