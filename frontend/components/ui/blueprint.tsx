import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Moldura de prancha técnica: borda hairline, canto reto e marcas "+" nos
 * cantos.
 *
 * Regra do handoff para as telas do app: usar apenas as marcas `tr` e `br`.
 * A faixa de aço ocupa a aresta esquerda do card e marcas ali competiriam com
 * ela. Na landing, onde não há faixa, valem os quatro cantos (`cantos="todos"`).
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
        faixa && "border-l-4 border-l-aco",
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
