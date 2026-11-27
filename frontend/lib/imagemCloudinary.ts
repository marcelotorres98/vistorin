import type { ImageLoaderProps } from "next/image";

/**
 * Miniaturas das fotos e logos geradas pelo próprio Cloudinary, não pelo
 * otimizador de imagens da Vercel.
 *
 * O otimizador da Vercel tem cota mensal: com laudos de dezenas de fotos ela
 * acaba e as fotos param de aparecer no editor. O Cloudinary já guarda as
 * fotos e entrega o tamanho pedido direto da CDN. `f_auto` ainda converte HEIC
 * para um formato que o navegador exibe.
 *
 * O ajuste entra como ÚLTIMA transformação (antes da versão "v123/").
 */
export function cloudinaryLoader({ src, width, quality }: ImageLoaderProps): string {
  const m = src.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/);
  if (!m) return src;
  const ajuste = `c_limit,w_${width},q_${quality ?? "auto"},f_auto`;
  const resto = m[2];
  const comVersao = resto.match(/^((?:[^/]+\/)*?)(v\d+\/.*)$/);
  return comVersao ? `${m[1]}${comVersao[1]}${ajuste}/${comVersao[2]}` : `${m[1]}${ajuste}/${resto}`;
}
