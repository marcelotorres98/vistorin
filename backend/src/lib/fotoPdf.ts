import { urlImagemPermitida } from "./urlsImagem.js";

/**
 * v16: o PDF pede ao Cloudinary as fotos com no máximo 1600 px no lado maior.
 *
 * O Chrome do PDF decodifica cada foto inteira na memória (uma de 2560 px ocupa
 * ~20 MB; fotos antigas, de antes da redução no aparelho, passam de 4000 px).
 * Um laudo com muitas fotos estourava os 512 MB do Render. 1600 px na largura
 * útil da A4 (~17 cm) dão ~240 dpi, bom para impressão. Medido com 25 fotos
 * de 4000 px: pico do Chrome de 1,16 GB para ~610 MB (base sem fotos: 376 MB,
 * no Windows) e PDF de 121 MB para 30 MB.
 *
 * Emissões até a v15 continuam buscando o original: o documento emitido não
 * muda. A foto guardada no Cloudinary também não muda (é só a entrega).
 */
export const VERSAO_FOTO_PDF_REDUZIDA = 16;
export const LADO_MAX_FOTO_PDF = 1600;
const TRANSFORMACAO = `c_limit,w_${LADO_MAX_FOTO_PDF},h_${LADO_MAX_FOTO_PDF},q_85`;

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
  if (versao < VERSAO_FOTO_PDF_REDUZIDA || !urlImagemPermitida(url)) return url;
  // Entra como ÚLTIMA transformação (logo antes da versão "v123/"): o
  // Cloudinary aplica a cadeia em ordem, e o limite tem de valer no fim.
  const comVersao = url.replace(/(\/image\/upload\/(?:[^/]+\/)*?)(v\d+\/)/, `$1${TRANSFORMACAO}/$2`);
  return comVersao !== url ? comVersao : url.replace("/image/upload/", `/image/upload/${TRANSFORMACAO}/`);
}
