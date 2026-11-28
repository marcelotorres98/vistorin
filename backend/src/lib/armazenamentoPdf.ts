/**
 * PDFs emitidos no Supabase Storage, em bucket PRIVADO.
 *
 * Fala direto com a API REST do Storage (sem SDK): são quatro chamadas.
 * Só o backend tem a chave; o arquivo nunca tem URL pública — o download
 * passa pela rota autenticada /api/pdf/gerar, que confere o dono do laudo.
 *
 * Variáveis:
 *   SUPABASE_URL                https://<projeto>.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY   chave secreta (service_role ou sb_secret_...)
 *   SUPABASE_BUCKET_LAUDOS      opcional, padrão "laudos-emitidos"
 *
 * Sem as variáveis, `storageConfigurado()` é falso e o app segue como antes
 * (renderiza do snapshot a cada download).
 */

const BUCKET_PADRAO = "laudos-emitidos";

function config() {
  // A tela "Data API" do Supabase mostra a URL com /rest/v1 — que é a API do
  // banco, não a do Storage. Aceita colada assim e usa só a raiz do projeto.
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return null;
  return { url, chave, bucket: process.env.SUPABASE_BUCKET_LAUDOS || BUCKET_PADRAO };
}

export function storageConfigurado(): boolean {
  return config() !== null;
}

function cabecalhos(chave: string): Record<string, string> {
  // Chaves novas (sb_secret_...) não são JWT: vão só no `apikey`, e o gateway
  // monta o JWT. A service_role antiga (JWT) vai nos dois.
  return chave.startsWith("sb_")
    ? { apikey: chave }
    : { apikey: chave, Authorization: `Bearer ${chave}` };
}

function exigirConfig() {
  const c = config();
  if (!c) throw new Error("Storage de PDFs não configurado (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
  return c;
}

/** Caminho no bucket sem barra inicial; cada segmento codificado. */
function caminhoUrl(caminho: string): string {
  return caminho.split("/").map(encodeURIComponent).join("/");
}

let bucketPronto: Promise<void> | null = null;

/** Cria o bucket privado na primeira gravação do processo, se não existir. */
function garantirBucket(): Promise<void> {
  if (!bucketPronto) {
    bucketPronto = (async () => {
      const { url, chave, bucket } = exigirConfig();
      const r = await fetch(`${url}/storage/v1/bucket`, {
        method: "POST",
        headers: { ...cabecalhos(chave), "Content-Type": "application/json" },
        body: JSON.stringify({
          id: bucket,
          name: bucket,
          public: false,
          allowed_mime_types: ["application/pdf"],
        }),
      });
      if (r.ok) return;
      const corpo = await r.text().catch(() => "");
      // Já existe: 409, ou 400 com "already exists" em versões antigas da API.
      if (r.status === 409 || /already exists|Duplicate/i.test(corpo)) return;
      throw new Error(`Falha ao criar o bucket de PDFs (${r.status}): ${corpo.slice(0, 200)}`);
    })().catch((err) => {
      bucketPronto = null; // tenta de novo na próxima gravação
      throw err;
    });
  }
  return bucketPronto;
}

/** Grava o PDF. `upsert`: repetir a mesma gravação (retry) não falha. */
export async function guardarPdf(caminho: string, pdf: Buffer): Promise<void> {
  const { url, chave, bucket } = exigirConfig();
  await garantirBucket();
  const r = await fetch(`${url}/storage/v1/object/${bucket}/${caminhoUrl(caminho)}`, {
    method: "POST",
    headers: {
      ...cabecalhos(chave),
      "Content-Type": "application/pdf",
      "x-upsert": "true",
      "Cache-Control": "no-store",
    },
    body: new Uint8Array(pdf),
  });
  if (!r.ok) {
    const corpo = await r.text().catch(() => "");
    throw new Error(`Falha ao guardar o PDF (${r.status}): ${corpo.slice(0, 200)}`);
  }
}

/** Lê o PDF guardado. `null` se o arquivo não existe. */
export async function lerPdf(caminho: string): Promise<Buffer | null> {
  const { url, chave, bucket } = exigirConfig();
  const r = await fetch(
    `${url}/storage/v1/object/authenticated/${bucket}/${caminhoUrl(caminho)}`,
    { headers: cabecalhos(chave) },
  );
  if (r.ok) return Buffer.from(await r.arrayBuffer());
  const corpo = await r.text().catch(() => "");
  // O Storage responde 400 ou 404 com "not_found"/"Object not found".
  if (r.status === 404 || /not.?found/i.test(corpo)) return null;
  throw new Error(`Falha ao ler o PDF guardado (${r.status}): ${corpo.slice(0, 200)}`);
}

/** Apaga todos os PDFs de um laudo (todas as revisões). Devolve quantos. */
export async function apagarPdfsDoLaudo(laudoId: string): Promise<number> {
  const { url, chave, bucket } = exigirConfig();
  const lista = await fetch(`${url}/storage/v1/object/list/${bucket}`, {
    method: "POST",
    headers: { ...cabecalhos(chave), "Content-Type": "application/json" },
    body: JSON.stringify({ prefix: laudoId, limit: 1000, offset: 0 }),
  });
  if (!lista.ok) {
    const corpo = await lista.text().catch(() => "");
    // Bucket ainda não criado: não há o que apagar.
    if (/not.?found/i.test(corpo)) return 0;
    throw new Error(`Falha ao listar PDFs do laudo (${lista.status}): ${corpo.slice(0, 200)}`);
  }
  const itens = (await lista.json()) as { name: string; id: string | null }[];
  // `id` nulo = pasta; aqui só há arquivos, mas o filtro evita surpresa.
  const caminhos = itens.filter((i) => i.id).map((i) => `${laudoId}/${i.name}`);
  if (!caminhos.length) return 0;

  const r = await fetch(`${url}/storage/v1/object/${bucket}`, {
    method: "DELETE",
    headers: { ...cabecalhos(chave), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: caminhos }),
  });
  if (!r.ok) {
    const corpo = await r.text().catch(() => "");
    throw new Error(`Falha ao apagar PDFs do laudo (${r.status}): ${corpo.slice(0, 200)}`);
  }
  return caminhos.length;
}

/** Apaga um arquivo (documento anexo removido pelo perito). Ausente não é erro. */
export async function apagarArquivo(caminho: string): Promise<void> {
  const { url, chave, bucket } = exigirConfig();
  const r = await fetch(`${url}/storage/v1/object/${bucket}`, {
    method: "DELETE",
    headers: { ...cabecalhos(chave), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [caminho] }),
  });
  if (!r.ok) {
    const corpo = await r.text().catch(() => "");
    if (r.status === 404 || /not.?found/i.test(corpo)) return;
    throw new Error(`Falha ao apagar o arquivo (${r.status}): ${corpo.slice(0, 200)}`);
  }
}
