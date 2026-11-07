"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Menu, X } from "lucide-react";
import type { Plano } from "@/types/laudo";
import { usePerfil } from "@/lib/usePerfil";
import { cn } from "@/lib/utils";
// Canal de ajuda sempre à vista: a falta dele foi motivo de cancelamento.
import { BotaoAjuda, BotaoSugestao } from "./BotaoAjuda";
import { LockupVistorin } from "./Marca";
import { PlanoBadge } from "./PlanoBadge";

const LINKS = [
  { href: "/dashboard", label: "Meus laudos" },
  { href: "/novo-laudo", label: "Novo laudo" },
  { href: "/planos", label: "Planos" },
  { href: "/configuracoes", label: "Configurações" },
];

/**
 * Barra superior em campo escuro — o elemento que ancora a identidade em todas
 * as telas do app. Item ativo em papel com fio de aço embaixo.
 *
 * Abaixo de 1024px a nav colapsa no menu ☰: com Sugestões e Ajuda, os itens
 * não cabem lado a lado em tablet/notebook pequeno (quebravam em duas linhas).
 */
export function Header() {
  const pathname = usePathname();
  const { perfil } = usePerfil<{ plano: Plano }>();
  const plano = perfil?.plano ?? null;
  const [menuAberto, setMenuAberto] = useState(false);

  // Fecha o menu ao navegar.
  useEffect(() => setMenuAberto(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-papel/[0.16] bg-aco-900">
      <div className="flex items-center gap-4 px-5 py-[18px] md:px-gutter">
        <Link href="/dashboard" aria-label="Vistorin — meus laudos">
          <LockupVistorin tom="claro" />
        </Link>
        {plano && <PlanoBadge plano={plano} />}

        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const ativo = pathname === l.href || (pathname?.startsWith(l.href + "/") ?? false);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap px-3 py-2 text-[14px] transition-colors",
                  ativo
                    ? "border-b-2 border-aco text-papel"
                    : "border-b-2 border-transparent text-aco-200 hover:text-papel",
                )}
              >
                {l.label}
              </Link>
            );
          })}
          <BotaoSugestao />
          <BotaoAjuda />
          <div className="ml-3">
            <UserButton
              afterSignOutUrl="/"
              appearance={{ elements: { avatarBox: "h-8 w-8 rounded-none" } }}
            />
          </div>
        </nav>

        <button
          type="button"
          onClick={() => setMenuAberto((a) => !a)}
          aria-expanded={menuAberto}
          aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
          className="ml-auto flex h-11 w-11 items-center justify-center text-papel lg:hidden"
        >
          {menuAberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuAberto && (
        <nav className="border-t border-papel/[0.16] px-5 pb-4 lg:hidden">
          {LINKS.map((l) => {
            const ativo = pathname === l.href || (pathname?.startsWith(l.href + "/") ?? false);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] items-center border-l-2 pl-3 text-[15px]",
                  ativo ? "border-aco text-papel" : "border-transparent text-aco-200",
                )}
              >
                {l.label}
              </Link>
            );
          })}
          <BotaoSugestao variante="menu" />
          <BotaoAjuda variante="menu" />
          <div className="mt-3 border-t border-papel/[0.16] pt-3">
            <UserButton
              afterSignOutUrl="/"
              appearance={{ elements: { avatarBox: "h-8 w-8 rounded-none" } }}
            />
          </div>
        </nav>
      )}
    </header>
  );
}
