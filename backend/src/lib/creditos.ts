import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./prisma.js";
import { CREDITOS_DA_COMPRA, somarMeses, VALIDADE_CREDITO_MESES, VALOR_DA_COMPRA, type Compra } from "./oferta.js";

/**
 * Créditos de laudo avulso (model CreditoLaudo).
 *
 * Um crédito disponível: sem laudo, não revogado, dentro da validade. Usar =
 * ligar a um laudo; devolver = desligar (laudo excluído antes de emitir).
 * Usa sempre o que vence primeiro.
 */

type Db = PrismaClient | Prisma.TransactionClient;

const disponivel = (usuarioId: string, agora: Date): Prisma.CreditoLaudoWhereInput => ({
  usuarioId,
  laudoId: null,
  revogadoEm: null,
  validoAte: { gt: agora },
});

export async function resumoCreditos(usuarioId: string, agora = new Date(), db: Db = prisma) {
  const lista = await db.creditoLaudo.findMany({
    where: disponivel(usuarioId, agora),
    select: { validoAte: true },
    orderBy: { validoAte: "asc" },
  });
  return { disponiveis: lista.length, proximoVencimento: lista[0]?.validoAte ?? null };
}

/**
 * Liga um crédito ao laudo. Devolve false se não havia crédito livre.
 * O `updateMany` condicionado a `laudoId: null` impede que duas requisições
 * simultâneas gastem o mesmo crédito.
 */
export async function usarCredito(db: Db, usuarioId: string, laudoId: string, agora = new Date()): Promise<boolean> {
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const c = await db.creditoLaudo.findFirst({
      where: disponivel(usuarioId, agora),
      orderBy: { validoAte: "asc" },
      select: { id: true },
    });
    if (!c) return false;
    const r = await db.creditoLaudo.updateMany({
      where: { id: c.id, laudoId: null, revogadoEm: null },
      data: { laudoId, usadoEm: agora },
    });
    if (r.count === 1) return true;
  }
  return false;
}

/** Laudo avulso excluído antes da primeira emissão: o crédito volta. */
export async function devolverCredito(db: Db, laudoId: string): Promise<number> {
  const r = await db.creditoLaudo.updateMany({
    where: { laudoId, revogadoEm: null },
    data: { laudoId: null, usadoEm: null },
  });
  return r.count;
}

export interface CompraPaga {
  usuarioId: string;
  compra: Compra;
  stripeSessionId: string;
  stripePaymentIntentId: string | null;
  valorTotalCentavos: number | null;
}

/**
 * Cria os créditos de uma compra paga. Idempotente: o Stripe reentrega
 * eventos, e a chave (sessão, sequência) garante um crédito por unidade.
 */
export async function concederCreditos(c: CompraPaga, agora = new Date(), db: Db = prisma): Promise<number> {
  const n = CREDITOS_DA_COMPRA[c.compra];
  const valor = c.valorTotalCentavos ?? VALOR_DA_COMPRA[c.compra];
  const validoAte = somarMeses(agora, VALIDADE_CREDITO_MESES);
  const r = await db.creditoLaudo.createMany({
    data: Array.from({ length: n }, (_, i) => ({
      usuarioId: c.usuarioId,
      origem: "STRIPE",
      stripeSessionId: c.stripeSessionId,
      stripePaymentIntentId: c.stripePaymentIntentId,
      sequencia: i + 1,
      valorCentavos: Math.round(valor / n),
      validoAte,
    })),
    skipDuplicates: true,
  });
  return r.count;
}

/** Créditos de cortesia (parceiros, cursos, compensações): por script. */
export async function concederCortesia(
  usuarioId: string,
  quantidade: number,
  observacao: string,
  agora = new Date(),
  db: Db = prisma,
): Promise<number> {
  const validoAte = somarMeses(agora, VALIDADE_CREDITO_MESES);
  const r = await db.creditoLaudo.createMany({
    data: Array.from({ length: quantidade }, () => ({
      usuarioId,
      origem: "CORTESIA",
      validoAte,
      observacao,
    })),
  });
  return r.count;
}

/**
 * Estorno total no Stripe: revoga os créditos NÃO usados daquela compra.
 * Os já usados ficam — o laudo foi feito; o caso vai para decisão do dono.
 */
export async function revogarPorEstorno(stripePaymentIntentId: string, agora = new Date(), db: Db = prisma) {
  const [revogados, usados] = await Promise.all([
    db.creditoLaudo.updateMany({
      where: { stripePaymentIntentId, laudoId: null, revogadoEm: null },
      data: { revogadoEm: agora },
    }),
    db.creditoLaudo.count({ where: { stripePaymentIntentId, laudoId: { not: null } } }),
  ]);
  return { revogados: revogados.count, jaUsados: usados };
}

/**
 * Libera um laudo com 1 crédito (teste → avulso, ou laudo aguardando
 * liberação). Quem chama confere antes se o laudo pode ser liberado
 * (lib/acesso.ts, podeLiberarComCredito).
 */
export async function liberarLaudoComCredito(
  usuarioId: string,
  laudoId: string,
  agora = new Date(),
): Promise<"ok" | "sem_credito" | "ja_liberado"> {
  class SemCredito extends Error {}
  try {
    return await prisma.$transaction(async (tx) => {
      // Marca primeiro, condicionado a "ainda não é avulso": a linha fica
      // travada até o fim da transação, e uma segunda chamada simultânea
      // (webhook reentregue, clique duplo) não gasta outro crédito.
      const r = await tx.laudo.updateMany({
        where: { id: laudoId, usuarioId, OR: [{ liberacao: null }, { liberacao: { in: ["TESTE", "ASSINATURA"] } }] },
        data: { liberacao: "AVULSO" },
      });
      if (r.count !== 1) return "ja_liberado" as const;
      if (!(await usarCredito(tx, usuarioId, laudoId, agora))) throw new SemCredito();
      return "ok" as const;
    });
  } catch (err) {
    if (err instanceof SemCredito) return "sem_credito";
    throw err;
  }
}
