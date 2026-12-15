import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Cartão do sistema: borda clara, cantos de 14px e sombra leve.
 *
 * Estilo suave (12/2026): as marcas de canto ficam ocultas pelo CSS
 * (.blueprint > .corner) e `faixa` virou destaque discreto — borda de aço
 * no hover, sem a faixa grossa à esquerda. As props seguem aceitas para não
 * mexer em quem as usa.
 */
export interface BlueprintProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `app` = tr+br (padrão) · `todos` = quatro cantos · `nenhum` = só a borda. */
  cantos?: "app" | "todos" | "nenhum";
  /** Faixa de aço de 4px na aresta esquerda. */
  faixa?: boolean;
  /** Sobre campo escuro a moldura clareia. */
  tom?: "papel" | "escuro";
  as?: "div" | "article" | "figure" | "section";
}

const MARCAS = {
  app: ["tr", "br"],
  todos: ["tl", "tr", "bl", "br"],
  nenhum: [],
} as const;

export function Blueprint({
  cantos = "app",
  faixa,
  tom = "papel",
  as: Tag = "div",
  className,
  children,
  ...props
}: BlueprintProps) {
  return (
    <Tag
      className={cn(
        "blueprint",
        tom === "escuro" && "blueprint-claro",
        tom !== "escuro" && "shadow-card",
        faixa && "transition-colors hover:border-aco/60",
        className,
      )}
      {...props}
    >
      {MARCAS[cantos].map((c) => (
        <i key={c} className={`corner ${c}`} aria-hidden="true" />
      ))}
      {children}
    </Tag>
  );
}
