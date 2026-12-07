/**
 * Linha do tempo das ações de um usuário nos laudos (tabela EventoLaudo).
 *   npx tsx scripts/eventos.ts <usuarioId> [dias=30]
 * Mostra só ids, ações e metadados — nada do conteúdo dos laudos.
 */
import { PrismaClient } from "@prisma/client";

const [usuarioId, dias = "30"] = process.argv.slice(2);
if (!usuarioId) {
  console.error("Uso: npx tsx scripts/eventos.ts <usuarioId> [dias]");
  process.exit(1);
}
const prisma = new PrismaClient();
const desde = new Date(Date.now() - Number(dias) * 86_400_000);
const fmt = (d: Date) => d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

prisma.eventoLaudo
  .findMany({ where: { usuarioId, criadoEm: { gte: desde } }, orderBy: { criadoEm: "asc" } })
  .then((eventos) => {
    if (!eventos.length) console.log(`Nenhuma ação nos últimos ${dias} dias.`);
    for (const e of eventos)
      console.log(`${fmt(e.criadoEm)}  ${e.acao.padEnd(21)} ${(e.numeroLaudo ?? e.laudoId).padEnd(14)} ${e.plano.padEnd(12)} ${e.detalhe ? JSON.stringify(e.detalhe) : ""}`);
  })
  .finally(() => prisma.$disconnect());
