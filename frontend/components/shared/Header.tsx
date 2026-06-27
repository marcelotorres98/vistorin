"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { cn } from "@/lib/utils";
import { PlanoBadge } from "./PlanoBadge";

function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M9 3.5h6V6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V3.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="m8.5 13 2.2 2.2L15.5 11"
        stroke="#2563EB"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const LINKS = [
  { href: "/dashboard", label: "Meus laudos" },
  { href: "/novo-laudo", label: "Novo laudo" },
  { href: "/planos", label: "Planos" },
  { href: "/configuracoes", label: "Configurações" },
];

export function Header() {
  const api = useApi();
  const pathname = usePathname();
  const [plano, setPlano] = useState<Plano | null>(null);

  useEffect(() => {
    api
      .get<{ plano: Plano }>("/api/usuarios/me")
      .then((p) => setPlano(p.plano))
      .catch((e) => console.error("[Header] falha ao buscar /me:", e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border bg-white">
      <div className="container flex h-full items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="flex items-center gap-2 font-display font-semibold text-navy-900">
            <Logo className="h-6 w-6 text-navy-900" />
            Vistorin
          </Link>
          {plano && <PlanoBadge plano={plano} />}
        </div>

        <nav className="flex items-center gap-1">
          {LINKS.map((l) => {
            const ativo = pathname === l.href || (pathname?.startsWith(l.href + "/") ?? false);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-sm px-3 py-2 text-sm font-medium transition-colors",
                  ativo
                    ? "text-navy-900 underline decoration-accent decoration-2 underline-offset-[6px]"
                    : "text-ink-secondary hover:text-navy-900",
                )}
              >
                {l.label}
              </Link>
            );
          })}
          <div className="ml-2">
            <UserButton afterSignOutUrl="/" />
          </div>
        </nav>
      </div>
    </header>
  );
}
