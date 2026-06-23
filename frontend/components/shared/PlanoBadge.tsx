import type { Plano } from "@/types/laudo";
import { cn } from "@/lib/utils";

const INFO: Record<Plano, { label: string; cls: string; dot: string }> = {
  GRATUITO: {
    label: "Gratuito",
    cls: "bg-navy-100 text-ink-secondary border-border",
    dot: "bg-border-strong",
  },
  PROFISSIONAL: {
    label: "Profissional",
    cls: "bg-accent/10 text-accent border-accent/40",
    dot: "bg-accent",
  },
  PERITO: {
    label: "Perito",
    cls: "bg-critical/10 text-critical border-critical/40",
    dot: "bg-critical",
  },
};

export function PlanoBadge({ plano, className }: { plano: Plano; className?: string }) {
  const info = INFO[plano];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-tech text-[11px] font-medium uppercase tracking-wider",
        info.cls,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", info.dot)} />
      {info.label}
    </span>
  );
}
