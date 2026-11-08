import Link from "next/link";
import { LockupVistorin, MarcaVistorin } from "./Marca";
import { EMAIL_CONTATO } from "@/lib/suporte";

/**
 * Cabeçalho e rodapé das páginas públicas (blog, exemplo, termos,
 * privacidade). Mesmo campo escuro e mesma nav da landing — quem chega pelo
 * blog vê a mesma marca de quem chega pela home.
 */
export function PublicoHeader() {
  return (
    <header className="border-b border-papel/[0.16] bg-aco-900">
      <div className="mx-auto flex max-w-[1280px] items-center gap-6 px-6 py-[22px] lg:px-gutter-landing">
        <Link href="/" aria-label="Vistorin" className="mr-auto flex min-h-11 items-center">
          <LockupVistorin tom="claro" />
        </Link>
        <nav className="hidden items-center gap-[30px] md:flex">
          <Link href="/#tipos" className="text-[14px] text-aco-200 hover:text-papel">
            Tipos de laudo
          </Link>
          <Link href="/#planos" className="text-[14px] text-aco-200 hover:text-papel">
            Planos
          </Link>
          <Link href="/modelo-de-laudo" className="text-[14px] text-aco-200 hover:text-papel">
            Modelos de laudo
          </Link>
          <Link href="/blog" className="text-[14px] text-aco-200 hover:text-papel">
            Blog
          </Link>
          <Link href="/sign-in" className="text-[14px] text-aco-200 hover:text-papel">
            Entrar
          </Link>
          <Link
            href="/sign-up"
            className="bg-papel px-[18px] py-2 font-display text-[14px] font-semibold tracking-[0.04em] text-aco-900 hover:bg-aco-100"
          >
            Criar conta
          </Link>
        </nav>
        <Link
          href="/sign-up"
          className="flex min-h-11 items-center bg-papel px-4 font-display text-[14px] font-semibold text-aco-900 md:hidden"
        >
          Criar conta
        </Link>
      </div>
    </header>
  );
}

/**
 * Linha de contato do rodapé: sugestões e dúvidas, com o e-mail à vista.
 * Texto visível (não só link) para quem quer copiar ou anotar o endereço.
 */
export function ContatoRodape() {
  return (
    <p className="mt-3 text-[14px] leading-[1.65] text-aco-200">
      Sugestões de melhoria, dúvidas ou feedback:{" "}
      <a
        href={`mailto:${EMAIL_CONTATO}?subject=${encodeURIComponent("Sugestão de melhoria — Vistorin")}`}
        className="font-medium text-papel underline underline-offset-2 hover:text-aco-100"
      >
        {EMAIL_CONTATO}
      </a>
      <span className="mt-1 block">
        Acompanhe o Vistorin:{" "}
        {REDES.map((r, i) => (
          <span key={r.href}>
            {i > 0 && " · "}
            <a
              href={r.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-papel underline underline-offset-2 hover:text-aco-100"
            >
              {r.nome}
            </a>
          </span>
        ))}
      </span>
    </p>
  );
}

/** Perfis oficiais — também vão no `sameAs` do JSON-LD da landing. */
export const REDES = [
  { nome: "Instagram", href: "https://www.instagram.com/vistorinbr/" },
  { nome: "YouTube", href: "https://www.youtube.com/@Vistorin" },
];

export function PublicoFooter() {
  return (
    <footer className="mt-20 bg-aco-900">
      <div className="mx-auto max-w-[1280px] px-6 pb-10 pt-11 lg:px-gutter-landing">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-papel/[0.16] pb-6">
          <span className="flex items-center gap-2.5">
            <MarcaVistorin tom="claro" largura={27} />
            <span className="font-display text-[19px] font-semibold tracking-[0.08em] text-papel">
              VISTORIN
            </span>
          </span>
          <nav className="flex flex-wrap items-center gap-[22px] font-display text-[13px] uppercase tracking-[0.1em]">
            <Link
              href="/modelo-de-laudo"
              className="flex min-h-11 items-center text-aco-200 hover:text-papel"
            >
              Modelos de laudo
            </Link>
            <Link href="/blog" className="flex min-h-11 items-center text-aco-200 hover:text-papel">
              Blog
            </Link>
            <Link href="/termos" className="flex min-h-11 items-center text-aco-200 hover:text-papel">
              Termos
            </Link>
            <Link
              href="/privacidade"
              className="flex min-h-11 items-center text-aco-200 hover:text-papel"
            >
              Privacidade
            </Link>
            <span className="text-papel/45">© 2026 Vistorin</span>
          </nav>
        </div>
        <p className="mt-[22px] max-w-[76ch] text-[14px] leading-[1.65] text-aco-200">
          O Vistorin é uma ferramenta de apoio à elaboração de laudos técnicos. O conteúdo, a
          análise e a responsabilidade técnica pelo documento são integralmente do profissional
          habilitado que o assina.
        </p>
        <ContatoRodape />
      </div>
    </footer>
  );
}
