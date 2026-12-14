/**
 * Créditos de laudo avulso de um usuário (oferta de 12/2026).
 *
 *   npx tsx scripts/creditos.ts <usuarioId>                       → lista
 *   npx tsx scripts/creditos.ts <usuarioId> cortesia <n> "<motivo>" → concede n créditos de cortesia
 *
 * Cortesia: parceiros, cursos, compensação por falha. Vale 12 meses, como o
 * crédito comprado. Mostra só ids, datas e origem — nada de dado pessoal.
 */
import { PrismaClient } from "@prisma/client";
import { somarMeses, VALIDADE_CREDITO_MESES } from "../src/lib/oferta.js";

const [usuarioId, acao, qtd, motivo] = process.argv.slice(2);
if (!usuarioId || (acao && (acao !== "cortesia" || !Number(qtd) || !motivo))) {
  console.error('Uso: npx tsx scripts/creditos.ts <usuarioId> [cortesia <n> "<motivo>"]');
  process.exit(1);
}

const prisma = new PrismaClient();
const fmt = (d: Date | null) => (d ? d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—");

async function main() {
  const u = await prisma.usuario.findUnique({ where: { id: usuarioId }, select: { id: true, plano: true, testeUsadoEm: true } });
  if (!u) throw new Error("Usuário não encontrado");

  if (acao === "cortesia") {
    const n = Math.min(Math.max(1, Math.floor(Number(qtd))), 20);
    const validoAte = somarMeses(new Date(), VALIDADE_CREDITO_MESES);
    await prisma.creditoLaudo.createMany({
      data: Array.from({ length: n }, () => ({ usuarioId, origem: "CORTESIA", validoAte, observacao: motivo })),
    });
    console.log(`${n} crédito(s) de cortesia concedido(s), válidos até ${fmt(validoAte)}.`);
  }

  const lista = await prisma.creditoLaudo.findMany({ where: { usuarioId }, orderBy: { criadoEm: "asc" } });
  console.log(`Plano ${u.plano} · teste ${u.testeUsadoEm ? `usado em ${fmt(u.testeUsadoEm)}` : "disponível"}`);
  const agora = new Date();
  for (const c of lista) {
    const estado = c.revogadoEm
      ? `revogado ${fmt(c.revogadoEm)}`
      : c.laudoId
        ? `usado ${fmt(c.usadoEm)} no laudo ${c.laudoId}`
        : c.validoAte <= agora
          ? "vencido"
          : "disponível";
    console.log(`${fmt(c.criadoEm)}  ${c.origem.padEnd(8)} R$ ${(c.valorCentavos / 100).toFixed(2).padStart(6)}  vale até ${fmt(c.validoAte)}  ${estado}`);
  }
  if (!lista.length) console.log("Nenhum crédito.");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
