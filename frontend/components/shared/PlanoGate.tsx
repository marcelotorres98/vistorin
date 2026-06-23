"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import type { Plano } from "@/types/laudo";
import { cn } from "@/lib/utils";

const RANK: Record<Plano, number> = {
  GRATUITO: 0,
  PROFISSIONAL: 1,
  PERITO: 2,
};

const ROTULO: Record<Plano, string> = {
  GRATUITO: "Gratuito",
  PROFISSIONAL: "Profissional",
  PERITO: "Perito",
};

interface Props {
  planoNecessario: Plano;
  planoAtual: Plano;
  children: React.ReactNode;
  className?: string;
}

/**
 * Bloqueia conteúdo conforme o plano. Se o usuário não tem o plano necessário,
 * renderiza o conteúdo borrado com um cadeado e link para upgrade.
 */
export function PlanoGate({ planoNecessario, planoAtual, children, className }: Props) {
  const liberado = RANK[planoAtual] >= RANK[planoNecessario];

  if (liberado) return <>{children}</>;

  return (
    <div className={cn("relative overflow-hidden rounded-md", className)}>
      <div className="pointer-events-none select-none blur-[5px]" aria-hidden>
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-white/40">
        <Link
          href="/configuracoes"
          className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-white px-3 py-1 text-xs font-medium text-accent shadow-sm hover:bg-accent hover:text-white"
          title={`Disponível no plano ${ROTULO[planoNecessario]}`}
        >
          <Lock className="h-3 w-3" />
          Plano {ROTULO[planoNecessario]}
        </Link>
      </div>
    </div>
  );
}
