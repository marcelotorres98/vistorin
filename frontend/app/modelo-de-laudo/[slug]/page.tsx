import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, Check, ChevronLeft, FileText, Info } from "lucide-react";
import { MODELOS, buscarModelo, type FichaExemplo } from "@/lib/modelosLaudo";
import { PublicoHeader, PublicoFooter } from "@/components/shared/PublicoHeader";
import { perfilDe, rotuloNumerado, type PerfilLaudo } from "@/lib/modalidade";
import type { TipoLaudo } from "@/types/laudo";
import { jsonLdSeguro } from "@/lib/jsonLd";

const BASE = "https://vistorin.com.br";

// Conteúdo estático: as páginas são geradas no build (rápidas e indexáveis).
export function generateStaticParams() {
  return MODELOS.map((m) => ({ slug: m.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const m = buscarModelo(slug);
  if (!m) return { title: "Modelo não encontrado | Vistorin" };
  const url = `${BASE}/modelo-de-laudo/${m.slug}`;
  return {
    title: m.tituloSeo,
    description: m.descricao,
    alternates: { canonical: `/modelo-de-laudo/${m.slug}` },
    openGraph: { title: m.tituloSeo, description: m.descricao, url, type: "article" },
    twitter: { card: "summary_large_image", title: m.tituloSeo, description: m.descricao },
  };
}

const COR_GRAU: Record<NonNullable<FichaExemplo["grau"]>, string> = {
  "Prioridade 1": "bg-red-100 text-red-800",
  "Prioridade 2": "bg-amber-100 text-amber-800",
  "Prioridade 3": "bg-emerald-100 text-emerald-800",
  Crítico: "bg-red-100 text-red-800",
  Médio: "bg-amber-100 text-amber-800",
  Mínimo: "bg-emerald-100 text-emerald-800",
};

function Titulo({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2
      id={id}
      className="fio-secao mt-12 scroll-mt-6 pb-2 font-display text-[26px] font-semibold tracking-[-0.01em] text-tinta"
    >
      {children}
    </h2>
  );
}

function Cta({
  tipoApp,
  nome,
  perfil,
  exemplo = "/exemplo",
}: {
  tipoApp: string;
  nome: string;
  perfil: PerfilLaudo;
  exemplo?: string;
}) {
  // "Laudo de Constatação" e "Relatório Fotográfico" já trazem o substantivo;
  // os demais nomes curtos ("Inspeção Predial") pedem "laudo de".
  const documento = /^(laudo|relatório)\s/i.test(nome)
    ? nome.toLowerCase()
    : `laudo de ${nome.toLowerCase()}`;
  return (
    <div className="rounded-md border border-accent/30 bg-accent/5 p-8 text-center">
      <p className="font-display text-[26px] font-semibold text-tinta">
        Gere o seu {documento} pronto para assinar
      </p>
      <p className="mx-auto mt-2 max-w-[52ch] text-[15px] text-cinza-700">
        Anote em campo do seu jeito e envie as fotos. O Vistorin redige cada ficha com linguagem
        técnica,{" "}
        {tipoApp === "laudo-pericial"
          ? "monta os capítulos na ordem da NBR 13752, os quesitos e os anexos e exporta o PDF. Já tem o laudo no Word? Importe o arquivo. Nos planos Profissional e Perito."
          : perfil.planoPrioridades
            ? "monta o quadro-resumo e o plano de prioridades e exporta o PDF. A classificação é sempre sua."
            : "monta o quadro-resumo e as ressalvas e exporta o PDF."}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link
          href="/sign-up"
          data-tipo={tipoApp}
          className="inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 font-medium text-white hover:bg-accent-hover"
        >
          Criar conta grátis
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href={exemplo}
          className="inline-flex items-center gap-2 rounded-sm border border-fio bg-white px-6 py-3 font-medium text-tinta hover:bg-superficie"
        >
          <FileText className="h-4 w-4" />
          Ver um laudo de exemplo
        </Link>
      </div>
    </div>
  );
}

export default async function ModeloPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const m = buscarModelo(slug);
  if (!m) notFound();
  const url = `${BASE}/modelo-de-laudo/${m.slug}`;
  const outros = MODELOS.filter((o) => o.slug !== m.slug);

  // Dados estruturados: artigo, perguntas frequentes e trilha de navegação.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: m.h1,
      description: m.descricao,
      author: { "@type": "Organization", name: "Vistorin", url: BASE },
      publisher: {
        "@type": "Organization",
        name: "Vistorin",
        logo: { "@type": "ImageObject", url: `${BASE}/og.png` },
      },
      mainEntityOfPage: url,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: m.faq.map((f) => ({
        "@type": "Question",
        name: f.p,
        acceptedAnswer: { "@type": "Answer", text: f.r },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Vistorin", item: BASE },
        { "@type": "ListItem", position: 2, name: "Modelos de laudo", item: `${BASE}/modelo-de-laudo` },
        { "@type": "ListItem", position: 3, name: m.nomeCurto, item: url },
      ],
    },
  ];

  const f = m.ficha;
  // A ficha de exemplo segue a mesma regra do documento (lib/modalidade.ts).
  const perfil = perfilDe(m.tipoApp as TipoLaudo);
  // Inspeção predial (IBAPE 2025): prioridade 1/2/3 e "hipótese de causa".
  const porPrioridade = perfil.escalaRisco === "prioridade";

  return (
    <div className="flex min-h-screen flex-col bg-papel">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSeguro(jsonLd) }} />
      <PublicoHeader />

      <main className="container flex-1 py-10">
        <div className="mx-auto max-w-3xl">
          <Link
            href="/modelo-de-laudo"
            className="inline-flex min-h-11 items-center gap-1 font-display text-[13px] uppercase tracking-[0.12em] text-aco hover:text-aco-700"
          >
            <ChevronLeft className="h-4 w-4" />
            Modelos de laudo
          </Link>

          <article className="blueprint mt-6 bg-white p-6 sm:p-10">
            <span className="kicker text-aco-700">Modelo de laudo · para engenheiros e arquitetos</span>
            <h1 className="mt-3 font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.02em] text-tinta lg:text-[42px]">
              {m.h1}
            </h1>
            <div className="mt-5 space-y-4 text-[16px] leading-relaxed text-ink">
              {m.intro.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            {/* Sumário: navegação rápida e sinal de estrutura para o Google */}
            <nav aria-label="Nesta página" className="mt-7 border-l-2 border-aco bg-superficie p-4 text-[14px]">
              <p className="font-display text-[12px] uppercase tracking-[0.14em] text-cinza-600">Nesta página</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-aco">
                <li><a href="#quando" className="hover:underline">Quando é usado</a></li>
                <li><a href="#normas" className="hover:underline">Base normativa</a></li>
                <li><a href="#estrutura" className="hover:underline">Estrutura do laudo, seção por seção</a></li>
                <li><a href="#exemplo" className="hover:underline">Exemplo de ficha</a></li>
                <li><a href="#erros" className="hover:underline">Erros que enfraquecem o laudo</a></li>
                <li><a href="#perguntas" className="hover:underline">Perguntas frequentes</a></li>
              </ol>
            </nav>

            <Titulo id="quando">Quando é usado</Titulo>
            <ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-ink">
              {m.quandoUsar.map((q, i) => (
                <li key={i} className="flex gap-2.5">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-success" />
                  <span>{q}</span>
                </li>
              ))}
            </ul>

            <Titulo id="normas">Base normativa</Titulo>
            <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink">
              {m.baseNormativa.map((n, i) => (
                <p key={i}>{n}</p>
              ))}
            </div>

            <Titulo id="estrutura">Estrutura do laudo, seção por seção</Titulo>
            <ol className="mt-5 space-y-4">
              {m.estrutura.map((s, i) => (
                <li key={s.secao} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-aco-900 font-display text-[14px] font-semibold text-papel">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-[19px] font-semibold leading-tight text-tinta">{s.secao}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-ink">{s.conteudo}</p>
                  </div>
                </li>
              ))}
            </ol>

            <Titulo id="exemplo">Exemplo de ficha</Titulo>
            <p className="mt-4 text-[15px] leading-relaxed text-ink">
              {perfil.analiseCausal
                ? `É assim que uma ficha bem redigida fica no documento final: constatação objetiva, diagnóstico que explica o mecanismo, recomendação direta e ${
                    porPrioridade
                      ? "a prioridade definida pelo responsável técnico."
                      : perfil.grauRisco === "opcional"
                        ? "a classificação quanto à origem e à natureza, feita pelo responsável técnico."
                        : "o grau de risco atribuído pelo responsável técnico."
                  }`
                : "É assim que uma ficha bem redigida fica no documento final: o fato descrito com localização e características, sem causa e sem reparo, como pede a vistoria de constatação."}
            </p>
            <figure className="mt-5 overflow-hidden rounded-md border border-fio" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
              <div className="flex items-start justify-between gap-3 bg-[#1B2A4A] px-4 py-3 text-white">
                <div>
                  <p className="font-sans text-[15px] font-bold">
                    {rotuloNumerado(perfil, 0)} — {f.titulo}
                  </p>
                  <p className="font-sans text-[12px] text-white/75">{f.contexto}</p>
                </div>
                {f.grau && (
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-sans text-[11px] font-bold uppercase ${COR_GRAU[f.grau]}`}>
                    {f.grau}
                  </span>
                )}
              </div>
              <div className="space-y-2.5 bg-white p-4 text-[14px] leading-relaxed text-slate-800">
                <p className="sm:text-justify">{f.constatacao}</p>
                {(
                  [
                    ["Diagnóstico", f.diagnostico],
                    [porPrioridade ? "Hipótese de causa" : "Causa provável", f.causa],
                    ["Recomendação", f.recomendacao],
                  ].filter(([, texto]) => perfil.analiseCausal && texto) as [string, string][]
                ).map(([rotulo, texto]) => (
                  <div key={rotulo} className="grid gap-1 border-l-[3px] border-slate-300 bg-slate-50 px-3 py-2 sm:grid-cols-[130px_1fr] sm:gap-3">
                    <span className="font-sans text-[11px] font-bold uppercase tracking-wide text-[#1B2A4A]">{rotulo}</span>
                    <span className="sm:text-justify">{texto}</span>
                  </div>
                ))}
              </div>
              <figcaption className="flex gap-2 border-t border-fio bg-superficie px-4 py-3 font-sans text-[13px] text-cinza-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-aco" />
                {f.nota}
              </figcaption>
            </figure>

            <Titulo id="erros">Erros que enfraquecem o laudo</Titulo>
            <ul className="mt-5 space-y-4">
              {m.errosComuns.map((e) => (
                <li key={e.erro} className="flex gap-3">
                  <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-warning" />
                  <div>
                    <h3 className="font-display text-[18px] font-semibold text-tinta">{e.erro}</h3>
                    <p className="mt-0.5 text-[15px] leading-relaxed text-ink">{e.porque}</p>
                  </div>
                </li>
              ))}
            </ul>

            <Titulo id="perguntas">Perguntas frequentes</Titulo>
            <div className="mt-4 divide-y divide-fio border-y border-fio">
              {m.faq.map((q) => (
                <details key={q.p} className="group py-3">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-display text-[18px] font-semibold text-tinta">
                    {q.p}
                    <span className="text-aco transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink">{q.r}</p>
                </details>
              ))}
            </div>

            <aside className="mt-10 flex gap-3 border-l-2 border-aco bg-superficie p-4 text-[14px] text-cinza-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-aco" />
              <p>
                Conteúdo informativo. Não substitui a consulta às normas técnicas vigentes nem o
                julgamento do profissional habilitado, que responde pelo laudo que assina.
              </p>
            </aside>
          </article>

          <div className="mt-8">
            <Cta tipoApp={m.tipoApp} nome={m.nomeCurto} perfil={perfil} exemplo={m.exemplo} />
          </div>

          <section className="mt-12">
            <h2 className="font-display text-[26px] font-semibold text-tinta">Outros modelos de laudo</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {outros.map((o) => (
                <Link
                  key={o.slug}
                  href={`/modelo-de-laudo/${o.slug}`}
                  className="blueprint border-l-4 border-l-aco bg-white p-4 transition-colors hover:border-l-aco-900 hover:bg-superficie"
                >
                  <span className="kicker text-aco-700">Modelo de laudo</span>
                  <p className="mt-2 font-display text-[19px] font-semibold leading-[1.15] text-tinta">{o.h1}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <PublicoFooter />
    </div>
  );
}
