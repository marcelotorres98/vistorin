import Link from "next/link";
import { ArrowRight, Check, FileSignature, ScrollText, ShieldCheck } from "lucide-react";
import { templates } from "@/lib/templates";
import { IconeLaudo } from "@/components/laudo/IconesLaudo";

function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 3.5h6V6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V3.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="m8.5 13 2.2 2.2L15.5 11" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const COMPARACAO = [
  { antes: "3 horas formatando no Word", depois: "20 minutos no Vistorin" },
  { antes: "Layout diferente a cada laudo", depois: "Estrutura padronizada" },
  { antes: "Texto impreciso ou informal", depois: "Linguagem técnica correta" },
  { antes: "Foto sem legenda técnica", depois: "Legenda gerada e editável" },
  { antes: "Esquece campo importante", depois: "Checklist por tipo de laudo" },
];

const PASSOS = [
  {
    n: "01",
    t: "Preencha os dados da vistoria",
    d: "Cliente, endereço (com mapa), data e informações técnicas específicas do tipo de laudo.",
  },
  {
    n: "02",
    t: "Registre suas observações em campo",
    d: "Descreva o que você observou. O Vistorin eleva a linguagem técnica e sugere diagnóstico e recomendação — você revisa e aprova cada item.",
  },
  {
    n: "03",
    t: "Baixe o PDF e assine",
    d: "Documento estruturado, com anexo fotográfico, mapa de localização e espaço para sua assinatura e carimbo profissional.",
  },
];

const PLANOS = [
  {
    nome: "Gratuito",
    preco: "R$0",
    periodo: "",
    destaque: false,
    recursos: ["2 laudos por mês", "Linguagem técnica assistida", "PDF com marca d'água"],
    cta: "Começar grátis",
  },
  {
    nome: "Profissional",
    preco: "R$49",
    periodo: "/mês",
    destaque: true,
    recursos: [
      "Laudos ilimitados",
      "Diagnóstico e recomendação assistidos",
      "Mapa de localização no PDF",
      "PDF sem marca d'água",
    ],
    cta: "Assinar Profissional",
  },
  {
    nome: "Perito",
    preco: "R$99",
    periodo: "/mês",
    destaque: false,
    recursos: [
      "Tudo do Profissional",
      "Classificação de criticidade",
      "Referência normativa (NBR)",
      "Exportação em DOCX",
    ],
    cta: "Assinar Perito",
  },
];

const RESPONSABILIDADE = [
  { icon: FileSignature, t: "Assinatura do profissional", d: "O documento é assinado com seu nome." },
  { icon: ScrollText, t: "Registro CREA/CAU no documento", d: "Seu registro consta no laudo." },
  { icon: ShieldCheck, t: "Compatível com emissão de ART", d: "Pronto para acompanhar sua ART." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://vistorin.com.br/#organization",
      name: "Vistorin",
      url: "https://vistorin.com.br",
      logo: "https://vistorin.com.br/og.png",
    },
    {
      "@type": "SoftwareApplication",
      name: "Vistorin",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: "https://vistorin.com.br",
      description:
        "Ferramenta para engenheiros civis, arquitetos e peritos criarem laudos técnicos profissionais em minutos e exportarem PDFs prontos para assinar.",
      offers: [
        { "@type": "Offer", name: "Gratuito", price: "0", priceCurrency: "BRL" },
        { "@type": "Offer", name: "Profissional", price: "49", priceCurrency: "BRL" },
        { "@type": "Offer", name: "Perito", price: "99", priceCurrency: "BRL" },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "O laudo gerado tem validade jurídica?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Sim. O laudo é um documento técnico assinado pelo profissional habilitado. O Vistorin estrutura o documento — a responsabilidade técnica e a assinatura são do engenheiro ou arquiteto que o emite.",
          },
        },
        {
          "@type": "Question",
          name: "Preciso de ART para usar o Vistorin?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "A ART é obrigação do profissional, independente da ferramenta. O Vistorin não emite ART, mas o documento gerado é compatível com a emissão de ART junto ao CREA.",
          },
        },
        {
          "@type": "Question",
          name: "Posso cancelar quando quiser?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Sim. Sem multa ou fidelidade. Cancele a qualquer momento pelo portal de assinatura nas Configurações.",
          },
        },
      ],
    },
  ],
};

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-navy-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur">
        <div className="container flex h-14 items-center justify-between">
          <span className="flex items-center gap-2 font-display text-lg font-semibold text-navy-900">
            <Logo className="h-6 w-6 text-navy-900" />
            Vistorin
          </span>
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/blog" className="rounded-sm px-3 py-2 font-medium text-ink-secondary hover:text-navy-900">
              Blog
            </Link>
            <Link href="/sign-in" className="rounded-sm px-3 py-2 font-medium text-ink-secondary hover:text-navy-900">
              Entrar
            </Link>
            <Link href="/sign-up" className="rounded-sm bg-navy-900 px-4 py-2 font-medium text-white hover:bg-navy-800">
              Criar conta
            </Link>
          </nav>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0 bg-grid-tecnico [background-size:32px_32px]" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-navy-950/80" aria-hidden />
        <div className="container relative py-24 sm:py-32">
          <p className="font-tech text-xs uppercase tracking-[0.22em] text-accent">
            Para engenheiros civis, arquitetos e peritos
          </p>
          <h1 className="mt-5 max-w-3xl font-display text-4xl font-bold leading-tight sm:text-6xl">
            Crie laudos técnicos profissionais em até 15 minutos.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-navy-100">
            Estruture suas vistorias, registre observações e exporte PDFs prontos para assinar —
            com sua assinatura, seu CREA e sua responsabilidade técnica.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 font-medium text-white hover:bg-accent-hover"
            >
              Criar conta grátis
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/exemplo"
              className="inline-flex items-center gap-2 rounded-sm border border-white/30 px-6 py-3 font-medium text-white hover:bg-white/10"
            >
              Ver exemplo de laudo
            </Link>
          </div>
          <div className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/10 pt-6 font-tech text-xs uppercase tracking-wider text-navy-100/70">
            <span>◈ Conforme normas ABNT</span>
            <span>◉ Registro CREA/CAU</span>
            <span>▣ PDF profissional</span>
          </div>
        </div>
      </section>

      {/* RESPONSABILIDADE */}
      <section className="border-b border-border bg-white">
        <div className="container py-16">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-navy-900">
                A ferramenta estrutura. Você assina.
              </h2>
              <p className="mt-4 text-ink-secondary">
                O Vistorin não gera laudos automáticos. Ele organiza o processo de vistoria, eleva a
                linguagem técnica das suas observações e monta o documento no formato correto.
              </p>
              <p className="mt-4 text-ink-secondary">
                O conteúdo, a análise técnica e a responsabilidade pelo laudo são integralmente seus
                — como deve ser. O documento é assinado com seu nome, seu CREA e, se aplicável,
                acompanhado de ART.
              </p>
            </div>
            <div className="flex flex-col justify-center gap-4">
              {RESPONSABILIDADE.map(({ icon: Icon, t, d }) => (
                <div key={t} className="flex items-start gap-3 border-l-[3px] border-accent bg-navy-50 p-4">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  <div>
                    <p className="font-medium text-navy-900">{t}</p>
                    <p className="text-sm text-ink-secondary">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ANTES / DEPOIS */}
      <section className="border-b border-border bg-navy-100">
        <div className="container py-16">
          <div className="overflow-hidden rounded-md border border-border bg-white">
            <div className="grid grid-cols-2 border-b border-border font-tech text-xs uppercase tracking-wider">
              <div className="bg-navy-50 p-4 text-ink-muted">Antes</div>
              <div className="border-l-[3px] border-accent bg-white p-4 text-accent">Depois</div>
            </div>
            {COMPARACAO.map((c) => (
              <div key={c.antes} className="grid grid-cols-2 border-b border-border last:border-0">
                <div className="p-4 text-sm text-ink-secondary">{c.antes}</div>
                <div className="border-l-[3px] border-accent/30 p-4 text-sm font-medium text-navy-900">
                  {c.depois}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 TIPOS */}
      <section id="tipos" className="border-b border-border bg-white">
        <div className="container py-16">
          <h2 className="font-display text-2xl font-semibold text-navy-900">
            Seis tipos de laudo, prontos para usar
          </h2>
          <p className="mt-2 text-ink-secondary">Cada modelo segue a estrutura técnica e as normas aplicáveis.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => (
              <div key={t.tipo} className="rounded-md border border-border bg-white p-6 shadow-card transition-shadow hover:shadow-elevated">
                <IconeLaudo tipo={t.tipo} className="h-8 w-8 text-accent" />
                <h3 className="mt-4 font-display font-semibold text-navy-900">{t.nome}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{t.descricao}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="border-b border-border bg-navy-100">
        <div className="container py-16">
          <h2 className="font-display text-2xl font-semibold text-navy-900">Como funciona</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {PASSOS.map((p) => (
              <div key={p.n} className="border-l-[3px] border-accent bg-white p-5 shadow-card">
                <span className="font-tech text-2xl font-medium text-accent">{p.n}</span>
                <h3 className="mt-2 font-display font-semibold text-navy-900">{p.t}</h3>
                <p className="mt-2 text-sm text-ink-secondary">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLANOS */}
      <section id="planos" className="border-b border-border bg-white">
        <div className="container py-16">
          <h2 className="font-display text-2xl font-semibold text-navy-900">Planos</h2>
          <p className="mt-2 text-ink-secondary">Comece grátis. Faça upgrade quando precisar.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {PLANOS.map((p) => (
              <div
                key={p.nome}
                className={`relative flex flex-col rounded-md border bg-white p-6 ${
                  p.destaque ? "border-accent shadow-elevated ring-1 ring-accent" : "border-border shadow-card"
                }`}
              >
                {p.destaque && (
                  <span className="absolute -top-3 left-6 rounded-sm bg-accent px-2 py-0.5 font-tech text-[10px] uppercase tracking-wider text-white">
                    Mais popular
                  </span>
                )}
                <h3 className="font-display font-semibold text-navy-900">{p.nome}</h3>
                <p className="mt-3 font-tech text-3xl font-medium text-navy-900">
                  {p.preco}
                  <span className="text-base text-ink-muted">{p.periodo}</span>
                </p>
                <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink-secondary">
                  {p.recursos.map((r) => (
                    <li key={r} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      {r}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/sign-up"
                  className={`mt-6 inline-flex items-center justify-center rounded-sm px-4 py-2.5 font-medium ${
                    p.destaque ? "bg-accent text-white hover:bg-accent-hover" : "border border-border text-navy-900 hover:bg-navy-50"
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER + DISCLAIMER */}
      <footer className="bg-navy-950 text-navy-100">
        <div className="container py-10">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <span className="flex items-center gap-2 font-display font-semibold text-white">
              <Logo className="h-5 w-5 text-white" />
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
    </div>
  );
}
