import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowRight, ChevronLeft, Clock, Info } from "lucide-react";
import { buscarPost, listarPosts, rotuloCategoria, formatarData } from "@/lib/blog";
import { PublicoHeader, PublicoFooter } from "@/components/shared/PublicoHeader";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const post = await buscarPost(params.slug);
  if (!post) return { title: "Artigo não encontrado | Vistorin" };

  return {
    title: `${post.titulo} | Blog Vistorin`,
    description: post.descricao,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.titulo,
      description: post.descricao,
      url: `https://vistorin.com.br/blog/${post.slug}`,
      type: "article",
      publishedTime: post.criadoEm,
      modifiedTime: post.atualizadoEm,
    },
    twitter: {
      card: "summary_large_image",
      title: post.titulo,
      description: post.descricao,
    },
  };
}

export default async function ArtigoPage({ params }: { params: { slug: string } }) {
  const post = await buscarPost(params.slug);
  if (!post) notFound();

  const outros = (await listarPosts()).filter((p) => p.slug !== post.slug).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.titulo,
    description: post.descricao,
    datePublished: post.criadoEm,
    dateModified: post.atualizadoEm,
    author: { "@type": "Organization", name: "Vistorin", url: "https://vistorin.com.br" },
    publisher: {
      "@type": "Organization",
      name: "Vistorin",
      logo: { "@type": "ImageObject", url: "https://vistorin.com.br/og.png" },
    },
    mainEntityOfPage: `https://vistorin.com.br/blog/${post.slug}`,
  };

  return (
    <div className="flex min-h-screen flex-col bg-navy-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicoHeader />

      <main className="container flex-1 py-10">
        <div className="mx-auto max-w-3xl">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-navy-900"
          >
            <ChevronLeft className="h-4 w-4" />
            Voltar para o blog
          </Link>

          <article className="mt-6 rounded-md border border-border bg-white p-8 shadow-card sm:p-10">
            <span className="font-tech text-[11px] uppercase tracking-wider text-accent">
              {rotuloCategoria(post.categoria)}
            </span>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-navy-900">
              {post.titulo}
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {post.tempoLeituraMin} min de leitura
              </span>
              <span aria-hidden>·</span>
              <time dateTime={post.criadoEm}>{formatarData(post.criadoEm)}</time>
            </p>

            <div className="mt-8 text-[15px] leading-relaxed text-ink">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h2: ({ children }) => (
                    <h2 className="mt-8 border-b border-border pb-2 font-display text-xl font-semibold text-navy-900">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="mt-6 font-display text-lg font-semibold text-navy-900">
                      {children}
                    </h3>
                  ),
                  h4: ({ children }) => (
                    <h4 className="mt-5 font-display font-semibold text-navy-900">{children}</h4>
                  ),
                  p: ({ children }) => <p className="mt-4 text-justify">{children}</p>,
                  ul: ({ children }) => (
                    <ul className="mt-4 list-disc space-y-1.5 pl-6">{children}</ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="mt-4 list-decimal space-y-1.5 pl-6">{children}</ol>
                  ),
                  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                  strong: ({ children }) => (
                    <strong className="font-semibold text-navy-900">{children}</strong>
                  ),
                  a: ({ href, children }) => (
                    <a href={href} className="text-accent underline underline-offset-2">
                      {children}
                    </a>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="mt-4 border-l-[3px] border-accent bg-navy-50 py-2 pl-4 italic">
                      {children}
                    </blockquote>
                  ),
                  table: ({ children }) => (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full border-collapse text-sm">{children}</table>
                    </div>
                  ),
                  th: ({ children }) => (
                    <th className="border border-border bg-navy-50 p-2 text-left font-semibold text-navy-900">
                      {children}
                    </th>
                  ),
                  td: ({ children }) => <td className="border border-border p-2">{children}</td>,
                  code: ({ children }) => (
                    <code className="rounded-sm bg-navy-50 px-1.5 py-0.5 font-tech text-[13px]">
                      {children}
                    </code>
                  ),
                  hr: () => <hr className="my-8 border-border" />,
                }}
              >
                {post.conteudoMarkdown}
              </ReactMarkdown>
            </div>

            {/* Disclaimer obrigatório — conteúdo gerado por IA */}
            <aside className="mt-10 flex gap-3 rounded-md border border-border bg-navy-50 p-4 text-sm text-ink-secondary">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
              <p>
                Este conteúdo foi produzido com apoio de inteligência artificial e tem finalidade
                informativa. Ele não substitui a orientação de um profissional habilitado nem a
                consulta à norma técnica vigente, que deve sempre prevalecer.
              </p>
            </aside>
          </article>

          {/* CTA */}
          <div className="mt-8 rounded-md border border-accent/30 bg-accent/5 p-8 text-center">
            <p className="font-display text-xl font-semibold text-navy-900">
              Crie laudos técnicos em até 15 minutos
            </p>
            <p className="mt-2 text-sm text-ink-secondary">
              Estruture a vistoria, registre as observações e exporte um PDF pronto para assinar.
            </p>
            <Link
              href="/sign-up"
              className="mt-5 inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 font-medium text-white hover:bg-accent-hover"
            >
              Criar conta grátis
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {outros.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display text-lg font-semibold text-navy-900">Leia também</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {outros.map((o) => (
                  <Link
                    key={o.slug}
                    href={`/blog/${o.slug}`}
                    className="rounded-md border border-border bg-white p-4 shadow-card transition-shadow hover:shadow-elevated"
                  >
                    <span className="font-tech text-[10px] uppercase tracking-wider text-accent">
                      {rotuloCategoria(o.categoria)}
                    </span>
                    <p className="mt-1.5 font-medium leading-snug text-navy-900">{o.titulo}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <PublicoFooter />
    </div>
  );
}
