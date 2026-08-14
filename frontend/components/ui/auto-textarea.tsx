"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type AutoTextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Altura máxima antes de permitir rolagem interna (px). */
  alturaMaxima?: number;
};

/**
 * Textarea que cresce com o conteúdo.
 *
 * Revisar o texto da IA é o trabalho principal do perito — fazer isso numa
 * caixa de 4 linhas com rolagem interna é inviável. Cresce até `alturaMaxima`
 * (padrão suficiente para ~600 caracteres sem rolagem) e só então rola.
 */
export const AutoTextarea = React.forwardRef<HTMLTextAreaElement, AutoTextareaProps>(
  ({ className, alturaMaxima = 520, value, onChange, ...props }, refExterna) => {
    const refInterna = React.useRef<HTMLTextAreaElement | null>(null);

    const ajustar = React.useCallback(
      (el: HTMLTextAreaElement | null) => {
        if (!el) return;
        el.style.height = "auto"; // reseta para medir o conteúdo real
        const altura = Math.min(el.scrollHeight, alturaMaxima);
        el.style.height = `${altura}px`;
        el.style.overflowY = el.scrollHeight > alturaMaxima ? "auto" : "hidden";
      },
      [alturaMaxima],
    );

    // Reajusta quando o valor muda por fora (enriquecimento, carregar laudo).
    React.useLayoutEffect(() => {
      ajustar(refInterna.current);
    }, [value, ajustar]);

    return (
      <textarea
        ref={(el) => {
          refInterna.current = el;
          if (typeof refExterna === "function") refExterna(el);
          else if (refExterna) refExterna.current = el;
          ajustar(el);
        }}
        value={value}
        onChange={(e) => {
          ajustar(e.currentTarget);
          onChange?.(e);
        }}
        rows={3}
        className={cn(
          "flex w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    );
  },
);
AutoTextarea.displayName = "AutoTextarea";
