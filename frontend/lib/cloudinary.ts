import { lerExif } from "./exif";

// Upload direto do browser para o Cloudinary, ASSINADO: o arquivo não passa
// pelo backend, mas cada envio precisa da assinatura que o backend só dá a
// usuário logado (POST /api/uploads/assinatura). Nos componentes, use o hook
// useUpload (lib/useUpload.ts).

/*
 * Fotos de vistoria são reduzidas no aparelho antes do upload.
 *
 * Câmeras e prints de celular passam fácil do limite por arquivo do
 * Cloudinary (10 MB no plano atual) — o engenheiro tinha de recortar a foto na
 * galeria para conseguir anexar. 2560 px no lado maior sobra para a ficha do
 * PDF e para a leitura da foto pela IA, e o arquivo cai para algumas centenas
 * de KB, o que também acelera o envio no 4G da vistoria.
 *
 * Reencodar descarta os metadados EXIF (inclusive GPS). O produto não usa
 * nenhum deles; a orientação já é aplicada pelo navegador ao decodificar.
 */
const LADO_MAX = 2560;
const QUALIDADE_JPEG = 0.85;
/** JPEG já leve e dentro do tamanho vai como está — reencodar só perderia qualidade. */
const LEVE_O_SUFICIENTE = 2.5 * 1024 * 1024;

function carregarImagem(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Formato de imagem não suportado pelo navegador."));
    };
    img.src = url;
  });
}

export async function otimizarFoto(file: File, forcar = false): Promise<File> {
  // GIF animado e SVG não são foto de vistoria; deixa o Cloudinary decidir.
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
    return file;
  }

  let img: HTMLImageElement;
  try {
    img = await carregarImagem(file);
  } catch {
    // Formato que o navegador não decodifica (ex.: HEIC no Chrome): envia o
    // original — melhor tentar do que bloquear.
    return file;
  }

  const largura = img.naturalWidth;
  const altura = img.naturalHeight;
  const maior = Math.max(largura, altura);
  if (!maior) return file;
  // `forcar`: JPEG com GPS no EXIF é reencodado mesmo leve — a localização
  // não pode ir para uma URL pública do Cloudinary.
  if (!forcar && file.type === "image/jpeg" && file.size <= LEVE_O_SUFICIENTE && maior <= LADO_MAX) return file;

  const escala = Math.min(1, LADO_MAX / maior);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(largura * escala);
  canvas.height = Math.round(altura * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  // Fundo branco: PNG com transparência viraria preto no JPEG.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", QUALIDADE_JPEG));
  if (!blob || (!forcar && blob.size >= file.size)) return file;

  const nome = file.name.replace(/\.[^.]+$/, "") || "foto";
  return new File([blob], `${nome}.jpg`, { type: "image/jpeg", lastModified: file.lastModified });
}

/** Autorização de envio emitida pelo backend (POST /api/uploads/assinatura). */
export interface AssinaturaUpload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  allowedFormats: string;
  /** Transformação de entrada assinada (HEIC → JPG). */
  transformacao?: string;
  assinatura: string;
}

export interface OpcoesAssinatura {
  /** HEIC/HEIF: o Cloudinary grava como JPG (o PDF não exibe HEIC). */
  converter?: "jpg";
}

export type PedirAssinatura = (opcoes?: OpcoesAssinatura) => Promise<AssinaturaUpload>;

/** HEIC/HEIF — às vezes sem `type` no Windows, por isso a extensão também. */
export function ehHeic(file: File): boolean {
  return /hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

/**
 * O Cloudinary aceita a mesma assinatura por até 1 hora. Pedir uma por foto
 * esbarrava no limite de 60 por minuto: num lote de 70 fotos, da 61ª em diante
 * dava erro e o lote inteiro se perdia. Agora o lote reaproveita uma só
 * (renovada a cada 30 min, com folga).
 */
const VALIDADE_ASSINATURA_MS = 30 * 60_000;

export function assinadorComCache(pedirAoServidor: PedirAssinatura): PedirAssinatura {
  const cache = new Map<string, { promessa: Promise<AssinaturaUpload>; ate: number }>();
  return (opcoes) => {
    const chave = opcoes?.converter ?? "original";
    const atual = cache.get(chave);
    if (atual && Date.now() < atual.ate) return atual.promessa;
    const promessa = pedirAoServidor(opcoes);
    cache.set(chave, { promessa, ate: Date.now() + VALIDADE_ASSINATURA_MS });
    // Falhou: a próxima tentativa pede de novo.
    promessa.catch(() => cache.delete(chave));
    return promessa;
  };
}

/**
 * Executa `tarefa` para cada item com no máximo `simultaneas` ao mesmo tempo,
 * sem que a falha de um derrube os outros. Devolve na ordem de entrada.
 *
 * Com 70 fotos de uma vez, reduzir todas ao mesmo tempo no celular estourava a
 * memória do navegador, e um único erro descartava o lote inteiro.
 */
export async function emLote<T, R>(
  itens: T[],
  tarefa: (item: T) => Promise<R>,
  simultaneas: number,
  aoConcluir?: (feitas: number) => void,
): Promise<({ ok: true; valor: R } | { ok: false; erro: unknown })[]> {
  const resultados: ({ ok: true; valor: R } | { ok: false; erro: unknown })[] = new Array(itens.length);
  let proximo = 0;
  let feitas = 0;
  const trabalhador = async () => {
    while (proximo < itens.length) {
      const i = proximo++;
      try {
        resultados[i] = { ok: true, valor: await tarefa(itens[i]) };
      } catch (erro) {
        resultados[i] = { ok: false, erro };
      }
      aoConcluir?.(++feitas);
    }
  };
  await Promise.all(Array.from({ length: Math.min(simultaneas, itens.length) }, trabalhador));
  return resultados;
}

/**
 * Envio ASSINADO: o backend (só para usuário logado) autoriza o envio.
 * Os campos assinados (allowed_formats, timestamp, transformation) têm de ir
 * idênticos.
 */
export async function uploadFoto(file: File, pedirAssinatura: PedirAssinatura): Promise<string> {
  let a: AssinaturaUpload;
  try {
    a = await pedirAssinatura(ehHeic(file) ? { converter: "jpg" } : undefined);
  } catch (err) {
    const msg = err instanceof Error && /API 429/.test(err.message)
      ? "Muitos envios em pouco tempo. Aguarde um minuto e tente de novo."
      : "Não foi possível autorizar o envio da foto. Tente de novo.";
    throw new Error(msg);
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", a.apiKey);
  formData.append("timestamp", String(a.timestamp));
  formData.append("allowed_formats", a.allowedFormats);
  if (a.transformacao) formData.append("transformation", a.transformacao);
  formData.append("signature", a.assinatura);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${a.cloudName}/image/upload`,
    { method: "POST", body: formData },
  );

  if (!response.ok) {
    const erro = await response.json().catch(() => null);
    const msg: string = erro?.error?.message ?? "";
    if (/file size too large/i.test(msg)) {
      throw new Error("A foto é grande demais para enviar. Tente outra foto ou um print menor.");
    }
    if (/format not allowed|invalid image file/i.test(msg)) {
      throw new Error("Formato não aceito. Envie a foto em JPG, PNG, WEBP ou HEIC.");
    }
    throw new Error(msg || "Falha no upload da foto.");
  }

  const data = await response.json();
  return data.secure_url as string;
}

/**
 * Foto de vistoria: lê a data da câmera (EXIF), reduz no aparelho e envia.
 * A leitura vem antes porque reencodar descarta o EXIF.
 */
export async function uploadFotoVistoria(
  file: File,
  pedirAssinatura: PedirAssinatura,
): Promise<{ url: string; dataFoto: string | null }> {
  const { dataFoto, temGps } = await lerExif(file);
  const url = await uploadFoto(await otimizarFoto(file, temGps), pedirAssinatura);
  return { url, dataFoto };
}
