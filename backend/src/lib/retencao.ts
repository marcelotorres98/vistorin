import { emissaoDe } from "./emissao.js";

/**
 * Prazo de guarda das fotos originais de um laudo emitido.
 *
 * O PDF emitido fica guardado (ver services/pdfEmitido.ts) e já contém as
 * fotos; as originais só são necessárias para emitir uma REVISÃO. Passado o
 * prazo, elas são apagadas do Cloudinary e o laudo deixa de aceitar revisão.
 *
 * O prazo conta da emissão MAIS RECENTE: emitir a revisão 2 no 5º mês renova
 * os 6 meses, porque a revisão acabou de usar as fotos.
 *
 * Mudar este número muda o que está escrito nos Termos, na Política de
 * Privacidade e no aviso da tela de emissão — atualizar os três juntos.
 */
export const RETENCAO_FOTOS_MESES = 6;

/** Registro gravado em `conteudoGerado.retencao` quando as fotos são apagadas. */
export interface Retencao {
  fotosRemovidasEm: string;
  /** Quantas imagens foram apagadas no Cloudinary — para suporte/auditoria. */
  imagensApagadas: number;
}

export function retencaoDe(conteudoGerado: unknown): Retencao | null {
  const r = (conteudoGerado as { retencao?: Retencao } | null | undefined)?.retencao;
  return r && typeof r.fotosRemovidasEm === "string" ? r : null;
}

/** Soma meses no calendário (31/08 + 6 meses = 28/02 ou 29/02, não 03/03). */
export function somarMeses(data: Date, meses: number): Date {
  const d = new Date(data.getTime());
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimoDia = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimoDia));
  return d;
}

/**
 * Até quando as fotos originais ficam guardadas. `null` para rascunho e para
 * laudos emitidos antes do registro de emissão (sem data confiável).
 */
export function fotosGuardadasAte(conteudoGerado: unknown): Date | null {
  const e = emissaoDe(conteudoGerado);
  if (!e) return null;
  const emitidoEm = new Date(e.emitidoEm);
  if (Number.isNaN(emitidoEm.getTime())) return null;
  return somarMeses(emitidoEm, RETENCAO_FOTOS_MESES);
}

/** O prazo venceu e as fotos ainda não foram apagadas. */
export function fotosVencidas(conteudoGerado: unknown, agora = new Date()): boolean {
  if (retencaoDe(conteudoGerado)) return false;
  const ate = fotosGuardadasAte(conteudoGerado);
  return ate !== null && ate.getTime() <= agora.getTime();
}
