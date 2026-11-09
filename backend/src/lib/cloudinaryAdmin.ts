/**
 * Exclusão de imagens no Cloudinary (Admin API).
 *
 * O upload continua unsigned, direto do navegador. Apagar exige a chave
 * secreta, que só existe no backend: CLOUDINARY_URL=cloudinary://KEY:SECRET@CLOUD
 *
 * Só é apagado o que o APP enviou: imagens na raiz cujo public_id é o ID
 * aleatório de 20 caracteres que o upload unsigned gera. Amostras da conta,
 * pastas e qualquer arquivo com nome dado à mão ficam fora — o que não foi
 * enviado pelo app não é responsabilidade desta rotina.
 */

export interface ConfigCloudinary {
  cloud: string;
  chave: string;
  segredo: string;
}

export function configCloudinary(): ConfigCloudinary | null {
  const bruto = process.env.CLOUDINARY_URL;
  if (!bruto) return null;
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(bruto.trim());
  if (!m) return null;
  return { chave: m[1], segredo: m[2], cloud: m[3] };
}

/** public_id gerado pelo upload unsigned do app. */
export const ID_DO_APP = /^[a-z0-9]{20}$/;

function escaparRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * public_ids de imagens desta conta citados em qualquer texto (JSON do laudo,
 * URL de logo...). Aceita URL com transformações (`/upload/w_800/v123/id.jpg`)
 * e sem versão. Só devolve IDs no formato do app.
 */
export function idsReferenciados(texto: string, cloud: string): Set<string> {
  const re = new RegExp(
    `res\\.cloudinary\\.com/${escaparRegex(cloud)}/image/upload/(?:[^"'\\s?#]*/)?([a-z0-9]{20})(?:\\.[a-z0-9]+)?(?=["'\\s?#]|$)`,
    "gi",
  );
  const ids = new Set<string>();
  for (const m of texto.matchAll(re)) ids.add(m[1]);
  return ids;
}

function autorizacao(c: ConfigCloudinary): string {
  return "Basic " + Buffer.from(`${c.chave}:${c.segredo}`).toString("base64");
}

export interface ImagemCloudinary {
  publicId: string;
  criadaEm: Date;
  bytes: number;
}

/** Todas as imagens do app na conta (paginado, 500 por chamada). */
export async function listarImagensDoApp(c: ConfigCloudinary): Promise<ImagemCloudinary[]> {
  const saida: ImagemCloudinary[] = [];
  let cursor: string | undefined;
  do {
    const qs = new URLSearchParams({ max_results: "500" });
    if (cursor) qs.set("next_cursor", cursor);
    const r = await fetch(
      `https://api.cloudinary.com/v1_1/${c.cloud}/resources/image/upload?${qs}`,
      { headers: { Authorization: autorizacao(c) } },
    );
    if (!r.ok) {
      const corpo = await r.text().catch(() => "");
      throw new Error(`Cloudinary: falha ao listar imagens (${r.status}): ${corpo.slice(0, 200)}`);
    }
    const dados = (await r.json()) as {
      resources: { public_id: string; created_at: string; bytes: number }[];
      next_cursor?: string;
    };
    for (const x of dados.resources) {
      if (!ID_DO_APP.test(x.public_id)) continue;
      saida.push({ publicId: x.public_id, criadaEm: new Date(x.created_at), bytes: x.bytes });
    }
    cursor = dados.next_cursor;
  } while (cursor);
  return saida;
}

/**
 * Apaga as imagens (lotes de 100, limite da API) e invalida o cache da CDN —
 * sem isso a URL pública ainda responderia por um tempo.
 * Devolve quantas a API confirmou como apagadas ou já inexistentes.
 */
export async function apagarImagens(c: ConfigCloudinary, publicIds: string[]): Promise<number> {
  const ids = publicIds.filter((id) => ID_DO_APP.test(id));
  let apagadas = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const lote = ids.slice(i, i + 100);
    const qs = new URLSearchParams({ invalidate: "true" });
    for (const id of lote) qs.append("public_ids[]", id);
    const r = await fetch(
      `https://api.cloudinary.com/v1_1/${c.cloud}/resources/image/upload?${qs}`,
      { method: "DELETE", headers: { Authorization: autorizacao(c) } },
    );
    if (!r.ok) {
      const corpo = await r.text().catch(() => "");
      throw new Error(`Cloudinary: falha ao apagar imagens (${r.status}): ${corpo.slice(0, 200)}`);
    }
    const dados = (await r.json()) as { deleted?: Record<string, string> };
    for (const estado of Object.values(dados.deleted ?? {})) {
      if (estado === "deleted" || estado === "not_found") apagadas++;
    }
  }
  return apagadas;
}
