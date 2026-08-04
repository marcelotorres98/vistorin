import Link from "next/link";

export function LogoVistorin({ className = "" }: { className?: string }) {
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

export function PublicoHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur">
      <div className="container flex h-14 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold text-navy-900">
          <LogoVistorin className="h-6 w-6 text-navy-900" />
          Vistorin
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/blog" className="rounded-sm px-3 py-2 font-medium text-ink-secondary hover:text-navy-900">
            Blog
          </Link>
          <Link href="/sign-in" className="rounded-sm px-3 py-2 font-medium text-ink-secondary hover:text-navy-900">
            Entrar
          </Link>
          <Link
            href="/sign-up"
            className="rounded-sm bg-navy-900 px-4 py-2 font-medium text-white hover:bg-navy-800"
          >
            Criar conta
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicoFooter() {
  return (
    <footer className="mt-16 bg-navy-950 text-navy-100">
      <div className="container py-10">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <span className="flex items-center gap-2 font-display font-semibold text-white">
            <LogoVistorin className="h-5 w-5 text-white" />
            Vistorin
          </span>
          <span className="font-tech text-xs text-navy-100/60">
            © 2026 Vistorin ·{" "}
            <Link href="/blog" className="hover:text-white">
              Blog
            </Link>{" "}
            ·{" "}
            <Link href="/termos" className="hover:text-white">
              Termos
            </Link>{" "}
            ·{" "}
            <Link href="/privacidade" className="hover:text-white">
              Privacidade
            </Link>
          </span>
        </div>
        <p className="mt-6 max-w-3xl border-t border-white/10 pt-6 text-xs leading-relaxed text-navy-100/60">
          O Vistorin é uma ferramenta de apoio à elaboração de laudos técnicos. O conteúdo, a
          análise e a responsabilidade técnica pelo documento são integralmente do profissional
          habilitado que o assina.
        </p>
      </div>
    </footer>
  );
}
