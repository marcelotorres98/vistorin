// Cliente de chamadas ao backend Express.
// O token do Clerk é injetado nos componentes que chamam estas funções
// (via getToken()) e repassado no header Authorization.

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type FetchOptions = RequestInit & {
  token?: string;
  /** POST que pode ser repetido sem efeito duplicado (ver api.postRepetivel). */
  repetivel?: boolean;
};

// Erros que valem uma nova tentativa: o servidor está indisponível ou
// acordando (o backend free do Render dorme após 15 min de inatividade).
const STATUS_TRANSITORIOS = new Set([502, 503, 504]);

// Esperas entre as tentativas. O total (~4s) cobre o tempo típico de
// religar o serviço sem deixar a tela travada indefinidamente.
const ESPERAS_MS = [1000, 3000];

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

// --- aviso de reconexão para a UI -------------------------------------------
// Componentes podem se inscrever para trocar o "carregando" por
// "conectando ao servidor..." quando uma tentativa falha.
type Ouvinte = (reconectando: boolean) => void;
const ouvintes = new Set<Ouvinte>();

export function aoReconectar(fn: Ouvinte): () => void {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

function avisar(reconectando: boolean) {
  ouvintes.forEach((fn) => fn(reconectando));
}

/**
 * fetch com repetição automática — APENAS para GET.
 *
 * Repetir POST/PUT/DELETE seria perigoso: uma requisição que chegou ao
 * servidor mas cuja resposta se perdeu criaria um laudo duplicado (ou uma
 * segunda cobrança no checkout). Por isso métodos de escrita nunca repetem.
 */
async function fetchComRetry(url: string, init: RequestInit, repetivel = false): Promise<Response> {
  const ehGet = (init.method ?? "GET").toUpperCase() === "GET";
  const podeRepetir = ehGet || repetivel;
  // Na escrita repetível, 502 é resposta do próprio backend (ex.: a IA falhou
  // em toda a cadeia de modelos) — repetir só dobraria a espera.
  const transitorio = (status: number) => (ehGet ? STATUS_TRANSITORIOS.has(status) : status === 503 || status === 504);
  let ultimoErro: unknown;

  for (let tentativa = 0; tentativa <= ESPERAS_MS.length; tentativa++) {
    try {
      const res = await fetch(url, init);
      // Erros definitivos (401, 403, 404...) não melhoram com repetição.
      if (res.ok || !podeRepetir || !transitorio(res.status)) {
        if (tentativa > 0) avisar(false);
        return res;
      }
      ultimoErro = new Error(`API ${res.status}`);
    } catch (err) {
      // Falha de rede (servidor fora do ar, conexão instável)
      if (!podeRepetir) throw err;
      ultimoErro = err;
    }

    if (tentativa < ESPERAS_MS.length) {
      avisar(true);
      await esperar(ESPERAS_MS[tentativa]);
    }
  }

  avisar(false);
  throw ultimoErro instanceof Error ? ultimoErro : new Error("Falha na requisição");
}

async function request<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { token, headers, repetivel, ...rest } = options;

  const res = await fetchComRetry(
    `${API_URL}${path}`,
    {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    },
    repetivel,
  );

  if (!res.ok) {
    const message = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${message}`);
  }

  // DELETE responde 204 sem corpo. Chamar res.json() num corpo vazio lança, e
  // a operação — que deu certo — aparecia para o usuário como falha.
  if (res.status === 204) return undefined as T;
  const corpo = await res.text();
  return (corpo ? JSON.parse(corpo) : undefined) as T;
}

/**
 * Mensagem do backend (`{ erro }`) embutida no Error da API, para mostrar ao
 * usuário o motivo em vez de um "falhou" genérico. `null` se não houver.
 */
export function mensagemDoErro(err: unknown): string | null {
  if (!(err instanceof Error)) return null;
  const i = err.message.indexOf("{");
  if (i === -1) return null;
  try {
    const corpo = JSON.parse(err.message.slice(i));
    return typeof corpo?.erro === "string" ? corpo.erro : null;
  } catch {
    return null;
  }
}

async function requestBlob(path: string, options: FetchOptions = {}): Promise<Blob> {
  const { token, headers, ...rest } = options;
  const res = await fetchComRetry(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });
  if (!res.ok) {
    const message = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${message}`);
  }
  return res.blob();
}

export const api = {
  get: <T>(path: string, token?: string) => request<T>(path, { method: "GET", token }),
  post: <T>(path: string, body: unknown, token?: string) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body), token }),
  /**
   * POST cuja repetição não duplica nada (redação por IA: regrava o mesmo
   * item ou a mesma conclusão, e a cota por laudo conta itens, não chamadas).
   * Repete em falha de rede e 503/504 — o servidor acordando ou reiniciando —,
   * como o GET.
   */
  postRepetivel: <T>(path: string, body: unknown, token?: string) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body), token, repetivel: true }),
  put: <T>(path: string, body: unknown, token?: string) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body), token }),
  delete: <T>(path: string, token?: string) =>
    request<T>(path, { method: "DELETE", token }),
  /** Envia um arquivo como corpo (ex.: PDF dos anexos), com o nome no cabeçalho. */
  postArquivo: <T>(path: string, arquivo: Blob, nome: string, token?: string) =>
    request<T>(path, {
      method: "POST",
      body: arquivo,
      token,
      headers: { "Content-Type": arquivo.type || "application/octet-stream", "X-Nome-Arquivo": encodeURIComponent(nome) },
    }),
  getBlob: (path: string, token?: string) =>
    requestBlob(path, { method: "GET", token }),
  postBlob: (path: string, body: unknown, token?: string) =>
    requestBlob(path, {
      method: "POST",
      body: JSON.stringify(body),
      token,
      headers: { "Content-Type": "application/json" },
    }),
};
