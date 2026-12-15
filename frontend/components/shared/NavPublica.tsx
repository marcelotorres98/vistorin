"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import type { TipoLaudo } from "@/types/laudo";
import { cn } from "@/lib/utils";
import { IconeLaudo } from "@/components/laudo/IconesLaudo";
import { LockupVistorin } from "./Marca";

export interface ItemTipo {
  tipo: TipoLaudo;
  nome: string;
  norma: string;
}
export interface ItemModelo {
  slug: string;
  nome: string;
}

type MenuId = "tipos" | "modelos" | "recursos";

/** Quem ainda não tem conta cria e cai direto no formulário do tipo escolhido. */
const linkTipo = (tipo: TipoLaudo) => `/sign-up?redirect_url=${encodeURIComponent(`/novo-laudo/${tipo}`)}`;

const RECURSOS = [
  { href: "/exemplo", nome: "Exemplo de laudo", d: "Um laudo completo, como sai do Vistorin." },
  { href: "/exemplo/laudo-pericial", nome: "Exemplo de laudo pericial", d: "Quesitos, capítulos e anexos (NBR 13752)." },
  { href: "/blog", nome: "Blog", d: "Normas, boas práticas e o dia a dia do laudo." },
  { href: "/#faq", nome: "Perguntas frequentes", d: "Teste, créditos, assinatura e responsabilidade técnica." },
];

/**
 * Barra de aviso e cabeçalho das páginas públicas (landing, modelos, blog).
 * Três menus abrem um painel — no mouse, ao passar; no toque e no teclado,
 * ao clicar. Esc e clique fora fecham. No celular, tudo vai para um menu
 * único, com os grupos em sanfona.
 */
export function NavPublica({ tipos, modelos }: { tipos: ItemTipo[]; modelos: ItemModelo[] }) {
  const [aberto, setAberto] = useState<MenuId | null>(null);
  const [menuCel, setMenuCel] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  // Abriu pelo mouse agora há pouco: o clique que vem em seguida não fecha.
  const abertoPorHover = useRef(0);
  const pathname = usePathname();

  useEffect(() => {
    setAberto(null);
    setMenuCel(false);
  }, [pathname]);

  useEffect(() => {
    function fora(e: MouseEvent) {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(null);
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") setAberto(null);
    }
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  const gatilho = (id: MenuId, label: string) => (
    <button
      type="button"
      aria-expanded={aberto === id}
      aria-controls={`menu-${id}`}
      onClick={() => {
        if (Date.now() - abertoPorHover.current < 400) return setAberto(id);
        setAberto((a) => (a === id ? null : id));
      }}
      className={cn(
        "flex min-h-10 items-center gap-1 rounded-md px-3 text-[14px] transition-colors",
        aberto === id ? "bg-papel/10 text-white" : "text-aco-200 hover:bg-papel/[0.06] hover:text-papel",
      )}
    >
      {label}
      <ChevronDown aria-hidden className={cn("h-3.5 w-3.5 transition-transform", aberto === id && "rotate-180")} />
    </button>
  );

  const painel = (id: MenuId, largura: string, children: React.ReactNode) =>
    aberto === id && (
      <div
        id={`menu-${id}`}
        className={cn(
          "absolute left-0 top-full z-50 pt-2",
          largura,
        )}
      >
        <div className="overflow-hidden rounded-lg border border-fio bg-white text-tinta shadow-elevated">{children}</div>
      </div>
    );

  const grupo = (id: MenuId, label: string, largura: string, children: React.ReactNode) => (
    <div
      className="relative"
      onMouseEnter={() => {
        abertoPorHover.current = Date.now();
        setAberto(id);
      }}
      onMouseLeave={() => setAberto((a) => (a === id ? null : a))}
    >
      {gatilho(id, label)}
      {painel(id, largura, children)}
    </div>
  );

  const cabecalhoPainel = (titulo: string, texto: string) => (
    <div className="px-5 pb-2 pt-4">
      <p className="text-[13px] font-semibold text-aco-700">{titulo}</p>
      <p className="mt-0.5 text-[13px] leading-snug text-cinza-600">{texto}</p>
    </div>
  );

  const rodapePainel = (href: string, texto: string) => (
    <Link
      href={href}
      className="flex items-center justify-between border-t border-fio bg-papel px-5 py-3 text-[13.5px] font-semibold text-aco-800 hover:bg-superficie"
    >
      {texto}
      <ArrowRight aria-hidden className="h-4 w-4" />
    </Link>
  );

  return (
    <div ref={raiz} className="relative z-40">
      {/* Barra de aviso */}
      <Link
        href="/#planos"
        className="group block border-b border-papel/[0.12] bg-aco-900 px-4 py-2.5 text-center text-[12.5px] sm:text-[13.5px] text-aco-100 hover:text-white"
      >
        <span className="mr-2.5 inline-flex rounded-full border border-aco-300/50 px-2.5 py-0.5 text-[12px] font-semibold text-aco-200">
          Plano Perito
        </span>
        Fotografe a anomalia e a ficha vem preenchida
        <ArrowRight aria-hidden className="ml-1.5 inline h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </Link>

      <header className="border-b border-papel/[0.16] bg-aco-900">
        <div className="mx-auto flex max-w-[1280px] items-center gap-4 px-6 py-4 lg:px-gutter-landing">
          <Link href="/" aria-label="Vistorin" className="mr-auto flex min-h-11 items-center lg:mr-6">
            <LockupVistorin tom="claro" />
          </Link>

          <nav aria-label="Principal" className="mr-auto hidden items-center gap-1 lg:flex">
            {grupo(
              "tipos",
              "Tipos de laudo",
              "w-[560px]",
              <>
                {cabecalhoPainel("Tipos de laudo", "Escolha o tipo e comece pelo laudo de teste grátis.")}
                <ul className="grid grid-cols-2 gap-1 px-3 pb-3">
                  {tipos.map((t) => (
                    <li key={t.tipo}>
                      <Link
                        href={linkTipo(t.tipo)}
                        className="flex items-start gap-3 rounded-md px-2.5 py-2.5 hover:bg-superficie"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-aco-100">
                          <IconeLaudo tipo={t.tipo} className="h-[18px] w-[18px] text-aco-800" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[14px] font-medium leading-snug text-tinta">{t.nome}</span>
                          <span className="block text-[12.5px] text-cinza-600">{t.norma}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {rodapePainel("/sign-up", "Criar conta grátis")}
              </>,
            )}
            {grupo(
              "modelos",
              "Modelos de laudo",
              "w-[320px]",
              <>
                {cabecalhoPainel("Modelos de laudo", "A estrutura de cada laudo, seção por seção, com exemplo de ficha.")}
                <ul className="px-2 pb-2">
                  {modelos.map((m) => (
                    <li key={m.slug}>
                      <Link
                        href={`/modelo-de-laudo/${m.slug}`}
                        className="block rounded-md px-3 py-2 text-[14px] text-tinta hover:bg-superficie"
                      >
                        {m.nome}
                      </Link>
                    </li>
                  ))}
                </ul>
                {rodapePainel("/modelo-de-laudo", "Ver todos os modelos")}
              </>,
            )}
            <Link
              href="/#como-funciona"
              className="flex min-h-10 items-center rounded-md px-3 text-[14px] text-aco-200 transition-colors hover:bg-papel/[0.06] hover:text-papel"
            >
              Como funciona
            </Link>
            {grupo(
              "recursos",
              "Recursos",
              "w-[340px]",
              <ul className="p-2">
                {RECURSOS.map((r) => (
                  <li key={r.href}>
                    <Link href={r.href} className="block rounded-md px-3 py-2.5 hover:bg-superficie">
                      <span className="block text-[14px] font-medium text-tinta">{r.nome}</span>
                      <span className="block text-[12.5px] leading-snug text-cinza-600">{r.d}</span>
                    </Link>
                  </li>
                ))}
              </ul>,
            )}
            <Link
              href="/#planos"
              className="flex min-h-10 items-center gap-2 rounded-md px-3 text-[14px] text-aco-200 transition-colors hover:bg-papel/[0.06] hover:text-papel"
            >
              Planos
              <span className="rounded-full bg-papel/10 px-2 py-0.5 text-[11.5px] font-semibold text-aco-200">Grátis</span>
            </Link>
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href="/sign-in"
              className="flex min-h-10 items-center rounded-md px-3 text-[14px] text-aco-200 hover:bg-papel/[0.06] hover:text-papel"
            >
              Entrar
            </Link>
            <Link
              href="/sign-up"
              className="flex min-h-10 items-center gap-1.5 rounded-md bg-papel px-4 text-[14px] font-semibold text-aco-900 hover:bg-aco-100"
            >
              Criar conta grátis
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>

          <Link
            href="/sign-up"
            className="flex min-h-11 items-center whitespace-nowrap rounded-md bg-papel px-4 text-[14px] font-semibold text-aco-900 lg:hidden"
          >
            Criar conta
          </Link>
          <button
            type="button"
            onClick={() => setMenuCel((a) => !a)}
            aria-expanded={menuCel}
            aria-label={menuCel ? "Fechar menu" : "Abrir menu"}
            className="flex h-11 w-11 items-center justify-center rounded-md text-papel hover:bg-papel/10 lg:hidden"
          >
            {menuCel ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuCel && (
          <nav aria-label="Principal" className="border-t border-papel/[0.16] px-6 pb-5 pt-2 lg:hidden">
            <details className="group border-b border-papel/[0.12]">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[15px] text-papel">
                Tipos de laudo
                <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="pb-3">
                {tipos.map((t) => (
                  <li key={t.tipo}>
                    <Link href={linkTipo(t.tipo)} className="flex min-h-11 items-center text-[14.5px] text-aco-200">
                      {t.nome}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
            <details className="group border-b border-papel/[0.12]">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[15px] text-papel">
                Modelos de laudo
                <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="pb-3">
                {modelos.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/modelo-de-laudo/${m.slug}`} className="flex min-h-11 items-center text-[14.5px] text-aco-200">
                      {m.nome}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/modelo-de-laudo" className="flex min-h-11 items-center text-[14.5px] font-semibold text-papel">
                    Ver todos os modelos →
                  </Link>
                </li>
              </ul>
            </details>
            <Link href="/#como-funciona" className="flex min-h-12 items-center border-b border-papel/[0.12] text-[15px] text-papel">
              Como funciona
            </Link>
            <details className="group border-b border-papel/[0.12]">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[15px] text-papel">
                Recursos
                <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="pb-3">
                {RECURSOS.map((r) => (
                  <li key={r.href}>
                    <Link href={r.href} className="flex min-h-11 items-center text-[14.5px] text-aco-200">
                      {r.nome}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
            <Link href="/#planos" className="flex min-h-12 items-center border-b border-papel/[0.12] text-[15px] text-papel">
              Planos
            </Link>
            <Link href="/sign-in" className="flex min-h-12 items-center text-[15px] text-papel">
              Entrar
            </Link>
          </nav>
        )}
      </header>
    </div>
  );
}
