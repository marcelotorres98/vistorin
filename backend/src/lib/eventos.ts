import type { Plano, Prisma, TipoLaudo } from "@prisma/client";
import { prisma } from "./prisma.js";

/**
 * Registro das ações sobre os laudos — para responder perguntas de
 * atendimento ("criou e excluiu antes de assinar?", "esbarrou na validação?")
 * sem depender dos logs do Render, que não guardam as requisições.
 *
 * Nunca atrapalha a ação registrada: não é aguardado e uma falha ao gravar só
 * vai para o log. Guarda ids e metadados, nunca o texto do laudo.
 */
export type AcaoLaudo =
  | "criado"
  | "excluido"
  | "emitido"
  | "revisado"
  | "pdf_baixado"
  | "docx_exportado"
  /** Exportação barrada pela validação (422): o que o perito precisou ajustar. */
  | "exportacao_bloqueada"
  /** Tipo fora do plano (403). */
  | "fora_do_plano"
  /** Falha ao gerar ou servir o arquivo (500/503). */
  | "falha_exportacao"
  /** Oferta de 12/2026 (docs/nova-oferta.md). */
  | "teste_iniciado"
  | "previa_gerada"
  | "credito_usado"
  | "credito_devolvido"
  /** Laudo de teste (ou aguardando) liberado por crédito. */
  | "desbloqueado"
  /** Tentou emitir, revisar ou usar a IA sem acesso no laudo. */
  | "aguardando_liberacao";

export interface EventoLaudo {
  usuarioId: string;
  laudoId: string;
  numeroLaudo?: string | null;
  tipo: TipoLaudo;
  plano: Plano;
  acao: AcaoLaudo;
  detalhe?: Record<string, unknown>;
}

/** Retenção do registro (services/manutencao.ts apaga o que for mais antigo). */
export const RETENCAO_EVENTOS_MESES = 12;

type Gravar = (dados: Prisma.EventoLaudoUncheckedCreateInput) => Promise<unknown>;
const gravarNoBanco: Gravar = (dados) => prisma.eventoLaudo.create({ data: dados });

export function registrarEvento(e: EventoLaudo, gravar: Gravar = gravarNoBanco): void {
  const dados: Prisma.EventoLaudoUncheckedCreateInput = {
    usuarioId: e.usuarioId,
    laudoId: e.laudoId,
    numeroLaudo: e.numeroLaudo ?? null,
    tipo: e.tipo,
    plano: e.plano,
    acao: e.acao,
    ...(e.detalhe ? { detalhe: e.detalhe as Prisma.InputJsonObject } : {}),
  };
  try {
    Promise.resolve(gravar(dados)).catch((err: unknown) =>
      console.error(`[eventos] falha ao registrar ${e.acao} do laudo ${e.laudoId}:`, (err as Error)?.message ?? err),
    );
  } catch (err) {
    console.error(`[eventos] falha ao registrar ${e.acao} do laudo ${e.laudoId}:`, (err as Error)?.message ?? err);
  }
}

/** Data a partir da qual os eventos são mantidos. */
export function limiteRetencaoEventos(agora = new Date()): Date {
  const d = new Date(agora);
  d.setUTCMonth(d.getUTCMonth() - RETENCAO_EVENTOS_MESES);
  return d;
}
