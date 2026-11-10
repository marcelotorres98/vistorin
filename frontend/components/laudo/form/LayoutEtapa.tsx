"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ItemIndice {
  id: string;
  titulo: string;
  /** "completo" mostra a marca; "pendente" destaca o que falta; sem valor, neutro. */
  estado?: "completo" | "pendente";
  detalhe?: string;
  /** Substitui o numeral automático (ex.: "—" para seções que não são itens). */
  numero?: string;
}

/**
 * Corpo de uma etapa: índice das seções à esquerda (a partir de 1024px) e o
 * conteúdo à direita. O índice acompanha a rolagem e mostra o que falta — num
 * formulário de 30 campos, é o que evita rolar às cegas.
 */
export function LayoutEtapa({
  indice,
  titulo = "Nesta etapa",
  children,
}: {
  indice: ItemIndice[];
  titulo?: string;
  children: ReactNode;
}) {
  const [ativo, setAtivo] = useState<string | null>(indice[0]?.id ?? null);
  const chave = indice.map((i) => i.id).join("|");

  useEffect(() => {
    const els = indice
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entradas) => {
        const visiveis = entradas
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visiveis[0]) setAtivo(visiveis[0].target.id);
      },
      { rootMargin: "-10% 0px -65% 0px" },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const mostraIndice = indice.length > 1;

  return (
    <div className={cn("grid gap-8", mostraIndice && "lg:grid-cols-[212px_minmax(0,1fr)]")}>
      {mostraIndice && (
        <nav aria-label={titulo} className="hidden lg:block">
          <div className="sticky top-6 max-h-[calc(100vh-7rem)] overflow-y-auto">
            <p className="kicker mb-3">{titulo}</p>
            <ol className="border-l border-fio">
              {indice.map((item, i) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setAtivo(item.id);
                      document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    aria-current={ativo === item.id ? "location" : undefined}
                    className={cn(
                      "-ml-px flex w-full items-start gap-2.5 border-l-2 py-2 pl-3.5 pr-1 text-left transition-colors",
                      ativo === item.id
                        ? "border-aco-900 text-tinta"
                        : "border-transparent text-cinza-700 hover:border-cinza-400 hover:text-tinta",
                    )}
                  >
                    <span className="mt-[3px] w-4 shrink-0 font-display text-[11.5px] font-semibold tabular-nums text-cinza-600">
                      {item.numero ?? String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-[14px] leading-snug", ativo === item.id && "font-medium")}>
                        {item.titulo}
                      </span>
                      {item.detalhe && (
                        <span
                          className={cn(
                            "mt-0.5 block text-[12px] leading-snug",
                            item.estado === "pendente" ? "text-estado-rascunho" : "text-cinza-600",
                          )}
                        >
                          {item.detalhe}
                        </span>
                      )}
                    </span>
                    {item.estado === "completo" && (
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-estado-gerado" strokeWidth={3} />
                    )}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </nav>
      )}
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}
