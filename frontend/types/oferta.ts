import type { Plano } from "./laudo";

/**
 * Oferta de 12/2026 (docs/nova-oferta.md) — espelha o que o backend devolve
 * em /api/usuarios/me (`oferta`) e em cada laudo (`acesso`).
 */

export type LiberacaoLaudo = "ASSINATURA" | "TESTE" | "AVULSO";
export type FonteAcesso = "ASSINATURA" | "TESTE" | "AVULSO" | "LEGADO" | "NENHUM";

export interface OfertaConta {
  assinante: boolean;
  fundador: boolean;
  creditos: { disponiveis: number; proximoVencimento: string | null };
  testeDisponivel: boolean;
  /** Como nasce o próximo laudo; null = precisa comprar ou assinar. */
  novoLaudo: LiberacaoLaudo | null;
  /** Recursos que valem na criação do próximo laudo. */
  planoNovoLaudo: Plano;
  disponiveis: {
    avulso: boolean;
    pacote3: boolean;
    peritoMensal: boolean;
    peritoAnual: boolean;
    peritoMensalCentavos: number;
  };
}

export interface PerfilConta {
  plano: Plano;
  planoValidoAte?: string | null;
  stripeSubscriptionId?: string | null;
  /** Ausente se o backend ainda não tiver a oferta nova (deploy em andamento). */
  oferta?: OfertaConta;
}

export interface AcessoLaudo {
  fonte: FonteAcesso;
  /** Plano cujos recursos valem neste laudo. */
  plano: Plano;
  emitir: boolean;
  previa: boolean;
  docx: boolean;
  revisarAte: string | null;
  enderecoTravado: boolean;
  fotos: { escopo: "mes" | "laudo"; limite: number; usadas: number };
  /** Um crédito pode liberar este laudo (teste, legado ou aguardando). */
  podeLiberar: boolean;
}

/** Plano que vale para a tela: o do laudo, se houver; senão o da conta. */
export function planoDaTela(perfil: PerfilConta | null, acesso?: AcessoLaudo | null): Plano | null {
  if (acesso) return acesso.plano;
  if (!perfil) return null;
  return perfil.oferta?.planoNovoLaudo ?? perfil.plano;
}
