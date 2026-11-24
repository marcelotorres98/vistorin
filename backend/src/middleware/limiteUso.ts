import type { NextFunction, Request, Response } from "express";

/**
 * Limite de uso por usuário nas rotas que custam dinheiro (Google Maps, IA) ou
 * pesam no servidor (PDF). Em memória: o backend roda numa instância só no
 * Render; um reinício zera as contagens, o que é aceitável para um freio de
 * abuso (as cotas de plano continuam no banco).
 *
 * Os tetos ficam bem acima do uso normal — "Redigir todas" dispara uma
 * chamada de IA por item, e o mapa do croqui pede uma imagem a cada arraste.
 * Usar depois de `comUsuario`.
 */
export interface Teto {
  porMinuto: number;
  porDia: number;
}

const JANELA_MINUTO = 60_000;
const JANELA_DIA = 24 * 60 * 60_000;

// chave "grupo:usuario" → horários das chamadas nas últimas 24 h
const chamadas = new Map<string, number[]>();

/** Registra a chamada e diz se passou do teto (exportado para teste). */
export function registrarChamada(chave: string, teto: Teto, agora = Date.now()): "minuto" | "dia" | null {
  const lista = (chamadas.get(chave) ?? []).filter((t) => agora - t < JANELA_DIA);
  const noMinuto = lista.filter((t) => agora - t < JANELA_MINUTO).length;
  if (noMinuto >= teto.porMinuto) {
    chamadas.set(chave, lista);
    return "minuto";
  }
  if (lista.length >= teto.porDia) {
    chamadas.set(chave, lista);
    return "dia";
  }
  lista.push(agora);
  chamadas.set(chave, lista);
  return null;
}

export function limparContagens() {
  chamadas.clear();
}

// Faxina de hora em hora: usuários que pararam de chamar não ocupam memória.
setInterval(() => {
  const agora = Date.now();
  for (const [chave, lista] of chamadas) {
    if (!lista.length || agora - lista[lista.length - 1] >= JANELA_DIA) chamadas.delete(chave);
  }
}, 60 * 60_000).unref();

export function limitarUso(grupo: string, teto: Teto) {
  return (req: Request, res: Response, next: NextFunction) => {
    const id = req.usuario?.id;
    if (!id) return res.status(401).json({ erro: "Não autenticado" });
    const excedeu = registrarChamada(`${grupo}:${id}`, teto);
    if (!excedeu) return next();
    console.warn(`[limite] ${grupo} ${excedeu} usuario=${id}`);
    res.status(429).json({
      erro:
        excedeu === "minuto"
          ? "Muitas solicitações em pouco tempo. Aguarde um minuto e tente de novo."
          : "Você chegou ao limite diário deste recurso. Se precisar de mais, escreva para contato@vistorin.com.br.",
      motivo: excedeu,
    });
  };
}

/** Tetos por grupo de rotas. */
export const TETOS = {
  ia: { porMinuto: 60, porDia: 800 },
  mapas: { porMinuto: 60, porDia: 600 },
  pdf: { porMinuto: 10, porDia: 150 },
  upload: { porMinuto: 60, porDia: 800 },
} satisfies Record<string, Teto>;
