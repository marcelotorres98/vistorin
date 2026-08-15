import type { Plano } from "@/types/laudo";
import { cn } from "@/lib/utils";

/**
 * Selo do plano na barra superior.
 *
 * Fica sobre campo escuro, então usa os tons claros da rampa. O roxo é cor de
 * ESTADO reservada ao plano — não aparece em botão, link ou decoração.
 * Ponto quadrado 6×6, como todo indicador de status do sistema.
 */
const INFO: Record<Plano, { label: string; texto: string; ponto: string }> = {
  GRATUITO: { label: "Gratuito", texto: "text-aco-200", ponto: "bg-aco-300" },
  PROFISSIONAL: { label: "Profissional", texto: "text-aco-300", ponto: "bg-aco" },
  PERITO: { label: "Perito", texto: "text-estado-plano-texto", ponto: "bg-estado-plano" },
};

export function PlanoBadge({ plano, className }: { plano: Plano; className?: string }) {
  const info = INFO[plano];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 border border-papel/25 px-2.5 py-1",
        "font-display text-[11px] uppercase leading-none tracking-[0.16em]",
        info.texto,
        className,
      )}
    >
      <span aria-hidden className={cn("h-1.5 w-1.5", info.ponto)} />
      {info.label}
    </span>
  );
}
