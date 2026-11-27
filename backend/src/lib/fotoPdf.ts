import { urlImagemPermitida } from "./urlsImagem.js";

/**
 * Tamanho e qualidade das fotos pedidas ao Cloudinary para o PDF.
 *
 * v16: no máximo 1600 px no lado maior, qualidade 85. O Chrome do PDF
 * decodifica cada foto inteira na memória (uma de 2560 px ocupa ~20 MB; fotos
 * antigas passam de 4000 px) e um laudo com muitas fotos estourava os 512 MB
 * do Render. Medido com 25 fotos de 4000 px: pico do Chrome de 1,16 GB para
 * ~610 MB e PDF de 121 MB para 30 MB.
 *
 * v17: no máximo 1200 px, qualidade 80. O Chrome embute o JPG como recebe, então
 * o peso do PDF é o das fotos entregues. Num laudo real de 73 fotos: 49 MB no
 * original, 28,7 MB na v16 e 18,2 MB na v17 — abaixo dos ~25 MB que o e-mail
 * aceita e bem mais rápido de baixar no celular. 1200 px dão ~180 dpi na
 * largura útil da A4 e ~380 dpi nas fotos lado a lado.
 *
 * Emissões até a v15 buscam o original e as da v16 seguem com 1600 px: o
 * documento emitido não muda. A foto guardada no Cloudinary também não muda
 * (é só a entrega).
 */
export const VERSAO_FOTO_PDF_REDUZIDA = 16;
export const VERSAO_FOTO_PDF_LEVE = 17;

export function transformacaoFotoPdf(versao: number): string | null {
  if (versao >= VERSAO_FOTO_PDF_LEVE) return "c_limit,w_1200,h_1200,q_80";
  if (versao >= VERSAO_FOTO_PDF_REDUZIDA) return "c_limit,w_1600,h_1600,q_85";
  return null;
}

/**
 * Foto HEIC/HEIF (iPhone, alguns Samsung) pedida ao Cloudinary como JPG.
 *
 * O Chrome do PDF não exibe HEIC: a foto vinha com largura 0, o PDF falhava
 * com "fotos indisponíveis" a cada tentativa e o laudo nunca saía. O
 * Cloudinary converte pela extensão da URL. Vale para todas as versões —
 * nenhum documento com HEIC chegou a ser emitido. Também usado no DOCX e na IA.
 */
export function semHeic(url: string): string {
  if (!urlImagemPermitida(url)) return url;
  return url.replace(/\.(heic|heif)(?=$|[?#])/i, ".jpg");
}

export function fotoParaPdf(urlOriginal: string, versao: number): string {
  const url = semHeic(urlOriginal);
  const t = transformacaoFotoPdf(versao);
  if (!t || !urlImagemPermitida(url)) return url;
  // Entra como ÚLTIMA transformação (logo antes da versão "v123/"): o
  // Cloudinary aplica a cadeia em ordem, e o limite tem de valer no fim.
  const comVersao = url.replace(/(\/image\/upload\/(?:[^/]+\/)*?)(v\d+\/)/, `$1${t}/$2`);
  return comVersao !== url ? comVersao : url.replace("/image/upload/", `/image/upload/${t}/`);
}
