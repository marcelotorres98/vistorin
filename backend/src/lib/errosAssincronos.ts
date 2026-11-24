import type { NextFunction, Request, Response } from "express";
// Interno do Express 4 (sem tipos): a camada que chama cada handler.
// @ts-expect-error módulo CommonJS sem declaração de tipos
import Layer from "express/lib/router/layer.js";

/**
 * Express 4 não trata promessas: um `await` que falha num handler async (o
 * banco oscilou, por exemplo) virava rejeição não tratada — e o Node 15+
 * encerra o processo, derrubando a API para todos até o Render reiniciar.
 *
 * Este ajuste encaminha a rejeição para o tratador de erros (`next(err)`),
 * como o Express 5 faz nativamente. Importar uma vez, antes das rotas.
 */
type Handler = (req: Request, res: Response, next: NextFunction) => unknown;
interface CamadaExpress {
  handle: Handler & { length: number };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = (Layer as { prototype: { handle_request: (...a: any[]) => void } }).prototype;
const original = proto.handle_request;

proto.handle_request = function (this: CamadaExpress, req: Request, res: Response, next: NextFunction) {
  const fn = this.handle;
  // Tratadores de erro (4 argumentos) seguem o caminho original.
  if (fn.length > 3) return original.call(this, req, res, next);
  try {
    const r = fn(req, res, next);
    if (r && typeof (r as Promise<unknown>).catch === "function") (r as Promise<unknown>).catch(next);
  } catch (err) {
    next(err);
  }
};

/** Último middleware: responde sem expor detalhes internos (nem stack). */
export function tratadorDeErros(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const e = err as { status?: number; statusCode?: number; type?: string; message?: string };
  const status = e?.status ?? e?.statusCode ?? 500;
  if (status >= 500) console.error(`[erro] ${req.method} ${req.path}:`, err);
  if (res.headersSent) return;
  if (e?.type === "entity.parse.failed") return res.status(400).json({ erro: "Requisição inválida." });
  if (e?.type === "entity.too.large") return res.status(413).json({ erro: "Conteúdo grande demais." });
  res
    .status(status >= 400 && status < 600 ? status : 500)
    .json({ erro: status < 500 ? "Requisição inválida." : "Erro interno. Tente de novo em instantes." });
}

/** Rede de segurança: registra em vez de derrubar o processo. */
export function protegerProcesso() {
  process.on("unhandledRejection", (motivo) => console.error("[processo] rejeição não tratada:", motivo));
}
