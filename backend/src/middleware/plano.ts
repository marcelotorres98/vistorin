import type { Request, Response, NextFunction } from "express";
import { LIMITES, type LimitePlano } from "../lib/limites.js";

/**
 * Garante que o plano do usuário habilita determinado recurso.
 * Usar após o middleware `comUsuario`.
 *
 * Ex: router.post("/conclusao", comUsuario, exigeRecurso("iaConclusao"), handler)
 */
export function exigeRecurso(recurso: keyof LimitePlano) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.usuario) {
      return res.status(401).json({ erro: "Não autenticado" });
    }

    const limite = LIMITES[req.usuario.plano];
    if (!limite[recurso]) {
      return res.status(403).json({
        erro: "Recurso não disponível no seu plano",
        recurso,
        plano: req.usuario.plano,
      });
    }

    next();
  };
}

/**
 * Verifica se o usuário ainda tem cota de laudos no mês corrente,
 * resetando o contador quando o mês de referência muda.
 */
export function temCotaDeLaudos(usuario: {
  plano: keyof typeof LIMITES;
  laudosMes: number;
  mesReferencia: string | null;
}): boolean {
  const mesAtual = new Date().toISOString().slice(0, 7); // "YYYY-MM"
  const limite = LIMITES[usuario.plano].laudosPorMes;

  if (limite === Infinity) return true;
  if (usuario.mesReferencia !== mesAtual) return true; // mês novo → cota renovada

  return usuario.laudosMes < limite;
}
