import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Botão do design system Industry.
 *
 * Rótulo em Barlow Condensed 600 com letter-spacing — é assim que o sistema
 * distingue ação de texto corrido. Canto reto, sem sombra. `focus-visible`
 * herda o anel de aço definido em globals.css.
 *
 * As variantes antigas (default/accent/outline/secondary/ghost/link) foram
 * mantidas com os mesmos nomes: 27 arquivos as usam, e trocá-las de nome
 * quebraria tudo de uma vez sem ganho.
 */
const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none",
    "font-display font-semibold tracking-[0.04em] transition-colors",
    "focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:size-4 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        // Primária: aço sólido.
        accent: "border border-aco bg-aco text-papel hover:bg-aco-600 active:bg-aco-700",
        // Campo escuro — usada na barra superior e sobre o hero.
        default: "border border-aco-900 bg-aco-900 text-papel hover:bg-aco-800",
        // Invertida: papel sólido sobre campo escuro.
        inverso: "border border-papel bg-papel text-aco-900 hover:bg-aco-100",
        // Secundária: contornada em hairline.
        outline: "border border-fio bg-transparent hover:bg-tinta/[0.07] active:bg-tinta/[0.14]",
        secondary: "border border-fio bg-transparent hover:bg-tinta/[0.07]",
        // Fantasma sobre campo escuro.
        fantasma: "border border-papel/40 bg-transparent text-papel hover:bg-papel/10",
        ghost: "border border-transparent text-aco hover:bg-aco/10 active:bg-aco/[0.18]",
        link: "border-transparent text-aco underline-offset-4 hover:underline",
        destructive:
          "border border-estado-erro bg-estado-erro text-papel hover:bg-estado-erro/90",
      },
      size: {
        default: "h-10 px-4 text-[14px]",
        sm: "h-9 px-3 text-[13px]",
        lg: "h-12 px-7 text-[15px]",
        icon: "h-9 w-9 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
