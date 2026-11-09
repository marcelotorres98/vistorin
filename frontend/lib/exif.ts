/**
 * Leitura mínima do EXIF de JPEG: data em que a foto foi tirada e se o
 * arquivo traz localização GPS.
 *
 * Precisa rodar ANTES de `otimizarFoto`: reencodar descarta todo o EXIF. A
 * data vai para a legenda do laudo; o GPS nunca é lido nem guardado — só
 * detectado, para que a foto seja reencodada e a localização não chegue ao
 * Cloudinary.
 *
 * Sem dependência: são poucos campos, e uma biblioteca de EXIF inteira pesaria
 * mais que o resto do editor de fotos.
 */

export interface InfoExif {
  /** "AAAA-MM-DDTHH:MM:SS", hora local da câmera. Null se não houver. */
  dataFoto: string | null;
  temGps: boolean;
}

const VAZIO: InfoExif = { dataFoto: null, temGps: false };

/** Só o começo do arquivo: o EXIF fica no segmento APP1, logo no início. */
const BYTES_LIDOS = 256 * 1024;

export async function lerExif(file: File): Promise<InfoExif> {
  if (file.type !== "image/jpeg" && !/\.jpe?g$/i.test(file.name)) return VAZIO;
  try {
    const buf = await file.slice(0, BYTES_LIDOS).arrayBuffer();
    return lerExifJpeg(new DataView(buf));
  } catch {
    return VAZIO;
  }
}

export function lerExifJpeg(v: DataView): InfoExif {
  if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return VAZIO;
  let p = 2;
  while (p + 4 <= v.byteLength) {
    const marcador = v.getUint16(p);
    const tamanho = v.getUint16(p + 2);
    if ((marcador & 0xff00) !== 0xff00) return VAZIO;
    // APP1 com cabeçalho "Exif\0\0"
    if (marcador === 0xffe1 && v.getUint32(p + 4) === 0x45786966 && v.getUint16(p + 8) === 0) {
      return lerTiff(v, p + 10);
    }
    if (marcador === 0xffda) return VAZIO; // início da imagem: não há EXIF
    p += 2 + tamanho;
  }
  return VAZIO;
}

function lerTiff(v: DataView, base: number): InfoExif {
  const le = v.getUint16(base) === 0x4949; // "II" = little endian
  const u16 = (o: number) => v.getUint16(base + o, le);
  const u32 = (o: number) => v.getUint32(base + o, le);
  if (u16(2) !== 42) return VAZIO;

  /** Entradas de um IFD: tag → deslocamento da entrada. */
  const entradas = (ifd: number) => {
    const m = new Map<number, number>();
    if (base + ifd + 2 > v.byteLength) return m;
    const n = u16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      if (base + e + 12 > v.byteLength) break;
      m.set(u16(e), e);
    }
    return m;
  };

  const texto = (e: number) => {
    const qtd = u32(e + 4);
    const off = qtd > 4 ? u32(e + 8) : e + 8;
    let s = "";
    for (let i = 0; i < qtd - 1 && base + off + i < v.byteLength; i++) {
      s += String.fromCharCode(v.getUint8(base + off + i));
    }
    return s;
  };

  const ifd0 = entradas(u32(4));
  const temGps = ifd0.has(0x8825);
  const ptrExif = ifd0.get(0x8769);
  const exif = ptrExif !== undefined ? entradas(u32(ptrExif + 8)) : new Map<number, number>();

  // DateTimeOriginal > DateTimeDigitized > DateTime (data de edição, último recurso)
  const e = exif.get(0x9003) ?? exif.get(0x9004) ?? ifd0.get(0x0132);
  return { dataFoto: e !== undefined ? normalizarData(texto(e)) : null, temGps };
}

/** "2026:11:09 14:32:05" → "2026-11-09T14:32:05". Data inválida vira null. */
export function normalizarData(s: string): string | null {
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(s.trim());
  if (!m) return null;
  const [, a, mes, d, h, min, seg = "00"] = m;
  const ano = Number(a);
  if (ano < 1990 || ano > 2100 || Number(mes) < 1 || Number(mes) > 12 || Number(d) < 1 || Number(d) > 31) {
    return null;
  }
  return `${a}-${mes}-${d}T${h}:${min}:${seg}`;
}

/** "2026-11-09T14:32:05" → "09/11/2026, 14:32". */
export function formatarDataFoto(iso: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}, ${m[4]}:${m[5]}` : null;
}
