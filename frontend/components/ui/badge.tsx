import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Etiqueta do sistema. Canto reto, 11px.
 *
 * Padrão de status do handoff: quadrado 6×6 na cor cheia + rótulo na mesma
 * cor, contorno a 40% e fundo a 8%. As variantes de estado (success/warning)
 * seguem esse padrão via `PontoEstado`.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[12px] font-medium",
  {
    variants: {
      variant: {
        default: "border-transparent bg-aco-900 text-papel",
        accent: "border-transparent bg-aco-100 text-aco-800",
        secondary: "border-transparent bg-cinza-100 text-cinza-800",
        neutral: "border-transparent bg-cinza-100 text-cinza-800",
        outline: "border-aco text-aco",
        success: "border-estado-gerado/40 bg-estado-gerado/[0.08] text-estado-gerado",
        warning: "border-estado-rascunho/40 bg-estado-rascunho/[0.08] text-estado-rascunho",
        destructive: "border-estado-erro/40 bg-estado-erro/[0.08] text-estado-erro",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

/** Quadrado 6×6 que precede o rótulo de status. Nunca um círculo. */
export function PontoEstado({ className }: { className?: string }) {
  return <span aria-hidden className={cn("inline-block h-1.5 w-1.5 rounded-full bg-current", className)} />;
}

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
