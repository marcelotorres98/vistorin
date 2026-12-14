import type { LiberacaoLaudo, Plano } from "@prisma/client";
import { LIMITES, type LimitePlano } from "./limites.js";
import {
  FOTOS_POR_LAUDO_AVULSO,
  FOTOS_POR_LAUDO_TESTE,
  REVISAO_AVULSO_MESES,
  somarMeses,
} from "./oferta.js";

/**
 * O que o usuário pode fazer EM UM LAUDO (docs/nova-oferta.md, seção 3).
 *
 * Antes da oferta de 12/2026, todo limite vinha do plano da conta. Agora o
 * direito pode ser do laudo: o teste gratuito e o laudo avulso dão os recursos
 * do Perito àquele laudo, sem assinatura. Toda rota que age sobre um laudo
 * (IA, anexos, prévia, emissão, DOCX) decide por aqui — nunca por
 * `LIMITES[usuario.plano]` direto.
 *
 * Módulo puro: a regra que decide o que o cliente pagou tem teste próprio.
 */

/** De onde vem o acesso. */
export type FonteAcesso =
  /** Assinatura ativa (ou conta de cortesia): recursos do plano. */
  | "ASSINATURA"
  /** O laudo de teste: tudo do Perito, exceto DOCX e emissão (só prévia). */
  | "TESTE"
  /** Liberado por crédito avulso: tudo do Perito naquele laudo. */
  | "AVULSO"
  /** Laudo anterior à oferta, de conta sem assinatura: regra antiga do Gratuito. */
  | "LEGADO"
  /** Sem assinatura, teste nem crédito: edita, mas sem IA, prévia nem emissão. */
  | "NENHUM";

export interface CotaFotos {
  /** "mes": teto mensal da conta (assinatura). "laudo": teto deste laudo. */
  escopo: "mes" | "laudo";
  limite: number;
  usadas: number;
}

export interface Acesso {
  fonte: FonteAcesso;
  /**
   * Plano cujos recursos valem neste laudo. É o que a emissão congela e o que
   * o renderizador usa (mapa, identidade, marca d'água, causa provável).
   */
  plano: Plano;
  limites: LimitePlano;
  /** Pode emitir (ou revisar) o PDF. */
  emitir: boolean;
  /** Gera prévia com marca "PRÉVIA" no lugar da emissão (laudo de teste). */
  previa: boolean;
  /** Pode exportar DOCX. */
  docx: boolean;
  /** Avulso emitido: revisões até esta data. */
  revisarAte: Date | null;
  /** Avulso emitido: endereço travado (o crédito é de um imóvel). */
  enderecoTravado: boolean;
  fotos: CotaFotos;
}

/** Nenhum recurso de assistência: o laudo continua editável à mão. */
const SEM_RECURSOS: LimitePlano = {
  ...LIMITES.GRATUITO,
  iaEnriquecimento: false,
  enriquecimentosPorLaudo: 0,
  googleMaps: false,
};

export interface UsuarioAcesso {
  plano: Plano;
  laudosMes?: number;
  analisesImagemMes: number;
  mesReferencia: string | null;
}

export interface LaudoAcesso {
  liberacao: LiberacaoLaudo | null;
  primeiraEmissaoEm: Date | null;
  analisesImagem: number;
}

export function mesAtual(agora = new Date()): string {
  return agora.toISOString().slice(0, 7);
}

/** Plano pago da conta (assinatura ativa ou cortesia), ou null. */
export function planoPago(u: Pick<UsuarioAcesso, "plano">): Plano | null {
  return u.plano === "GRATUITO" ? null : u.plano;
}

function cotaMensal(u: UsuarioAcesso, limites: LimitePlano, agora: Date): CotaFotos {
  return {
    escopo: "mes",
    limite: limites.iaAnaliseImagem ? limites.analisesImagemPorMes : 0,
    usadas: u.mesReferencia === mesAtual(agora) ? u.analisesImagemMes : 0,
  };
}

function pelaAssinatura(u: UsuarioAcesso, plano: Plano, agora: Date, fonte: FonteAcesso): Acesso {
  const limites = LIMITES[plano];
  return {
    fonte,
    plano,
    limites,
    emitir: true,
    previa: false,
    docx: limites.exportacaoDOCX,
    revisarAte: null,
    enderecoTravado: false,
    fotos: cotaMensal(u, limites, agora),
  };
}

export function acessoDoLaudo(u: UsuarioAcesso, l: LaudoAcesso, agora = new Date()): Acesso {
  const pago = planoPago(u);

  // A assinatura cobre todos os laudos da conta enquanto vale — inclusive o
  // de teste e os avulsos (o crédito já gasto não volta).
  if (pago) return pelaAssinatura(u, pago, agora, "ASSINATURA");

  switch (l.liberacao) {
    case null:
      // Laudo anterior à oferta: a regra de antes (Gratuito, com marca d'água).
      return pelaAssinatura(u, "GRATUITO", agora, "LEGADO");

    case "TESTE": {
      const limites: LimitePlano = {
        ...LIMITES.PERITO,
        exportacaoDOCX: false,
        analisesImagemPorMes: FOTOS_POR_LAUDO_TESTE,
      };
      return {
        fonte: "TESTE",
        plano: "PERITO",
        limites,
        emitir: false,
        previa: true,
        docx: false,
        revisarAte: null,
        enderecoTravado: false,
        fotos: { escopo: "laudo", limite: FOTOS_POR_LAUDO_TESTE, usadas: l.analisesImagem },
      };
    }

    case "AVULSO": {
      const limites: LimitePlano = { ...LIMITES.PERITO, analisesImagemPorMes: FOTOS_POR_LAUDO_AVULSO };
      const revisarAte = l.primeiraEmissaoEm ? somarMeses(l.primeiraEmissaoEm, REVISAO_AVULSO_MESES) : null;
      return {
        fonte: "AVULSO",
        plano: "PERITO",
        limites,
        emitir: !revisarAte || agora < revisarAte,
        previa: false,
        docx: true,
        revisarAte,
        enderecoTravado: Boolean(l.primeiraEmissaoEm),
        fotos: { escopo: "laudo", limite: FOTOS_POR_LAUDO_AVULSO, usadas: l.analisesImagem },
      };
    }

    case "ASSINATURA":
    default:
      // Criado com assinatura que acabou: aguarda crédito ou nova assinatura.
      return {
        fonte: "NENHUM",
        plano: "GRATUITO",
        limites: SEM_RECURSOS,
        emitir: false,
        previa: false,
        docx: false,
        revisarAte: null,
        enderecoTravado: false,
        fotos: { escopo: "laudo", limite: 0, usadas: l.analisesImagem },
      };
  }
}

/** Um crédito pode liberar este laudo? (teste, legado ou aguardando liberação) */
export function podeLiberarComCredito(a: Acesso): boolean {
  return a.fonte === "TESTE" || a.fonte === "LEGADO" || a.fonte === "NENHUM";
}

/**
 * Como nasce o próximo laudo. `preferir` deixa o usuário escolher o teste
 * quando ele também tem crédito.
 */
export function liberacaoParaNovoLaudo(
  u: Pick<UsuarioAcesso, "plano"> & { testeUsadoEm: Date | null },
  creditosDisponiveis: number,
  preferir?: "TESTE" | "AVULSO",
): LiberacaoLaudo | null {
  if (planoPago(u)) return "ASSINATURA";
  const temTeste = !u.testeUsadoEm;
  const temCredito = creditosDisponiveis > 0;
  if (preferir === "TESTE" && temTeste) return "TESTE";
  if (preferir === "AVULSO" && temCredito) return "AVULSO";
  if (temCredito) return "AVULSO";
  if (temTeste) return "TESTE";
  return null;
}

/** Recursos que valem na criação do laudo (etapa 1, antes de o laudo existir). */
export function planoParaNovoLaudo(liberacao: LiberacaoLaudo | null, u: Pick<UsuarioAcesso, "plano">): Plano {
  const pago = planoPago(u);
  if (pago) return pago;
  return liberacao === "TESTE" || liberacao === "AVULSO" ? "PERITO" : "GRATUITO";
}

/** Versão do acesso que vai para o frontend. */
export function acessoParaCliente(a: Acesso) {
  return {
    fonte: a.fonte,
    plano: a.plano,
    emitir: a.emitir,
    previa: a.previa,
    docx: a.docx,
    revisarAte: a.revisarAte?.toISOString() ?? null,
    enderecoTravado: a.enderecoTravado,
    fotos: a.fotos,
    podeLiberar: podeLiberarComCredito(a),
  };
}
