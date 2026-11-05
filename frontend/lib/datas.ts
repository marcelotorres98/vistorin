/**
 * Data da vistoria é uma DATA, não um instante: o banco grava meia-noite UTC
 * (2026-11-04T00:00:00Z). Formatada no fuso do navegador (Brasília, UTC-3),
 * virava 03/11 — um dia a menos em toda tela, enquanto o PDF saía certo.
 * Formatar em UTC devolve o dia que o perito digitou.
 */
export function formatarDataVistoria(valor: string | Date | null | undefined): string {
  if (!valor) return "—";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}
