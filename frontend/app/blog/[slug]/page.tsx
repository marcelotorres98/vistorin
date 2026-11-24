import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowRight, ChevronLeft, Clock, Info } from "lucide-react";
import { buscarPost, listarPosts, rotuloCategoria, formatarData } from "@/lib/blog";
import { PublicoHeader, PublicoFooter } from "@/components/shared/PublicoHeader";
import { BlocoBaseNormativa } from "@/components/shared/BaseNormativa";
import { jsonLdSeguro } from "@/lib/jsonLd";

/** Categoria do artigo → página de modelo do mesmo tema. */
const MODELO_POR_CATEGORIA: Record<string, string> = {
  "vistoria-cautelar": "vistoria-cautelar",
  "inspecao-predial": "inspecao-predial",
  "laudo-constatacao": "laudo-de-constatacao",
  "entrega-imovel": "vistoria-de-entrega-de-imovel",
  "entrega-obra": "vistoria-de-entrega-de-imovel",
  "vistoria-locacao": "vistoria-de-locacao",
  patologias: "laudo-de-patologias",
  "relatorio-fotografico": "relatorio-fotografico",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await buscarPost(slug);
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

export default async function ArtigoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await buscarPost(slug);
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
    <div className="flex min-h-screen flex-col bg-papel">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdSeguro(jsonLd) }}
      />
      <PublicoHeader />

      <main className="container flex-1 py-10">
        <div className="mx-auto max-w-3xl">
          <Link
            href="/blog"
            className="inline-flex min-h-11 items-center gap-1 font-display text-[13px] uppercase tracking-[0.12em] text-aco hover:text-aco-700"
          >
            <ChevronLeft className="h-4 w-4" />
            Voltar para o blog
          </Link>

          <article className="blueprint mt-6 bg-white p-8 sm:p-10">
            <span className="kicker text-aco-700">
              {rotuloCategoria(post.categoria)}
            </span>
            <h1 className="mt-3 font-display text-[36px] font-semibold leading-[1.08] tracking-[-0.02em] text-tinta lg:text-[44px]">
              {post.titulo}
            </h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-cinza-600">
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
                    <h2 className="fio-secao mt-10 pb-2 font-display text-[26px] font-semibold tracking-[-0.01em] text-tinta">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="mt-7 font-display text-[21px] font-semibold text-tinta">
                      {children}
                    </h3>
                  ),
                  h4: ({ children }) => (
                    <h4 className="mt-5 font-display text-[19px] font-semibold text-tinta">{children}</h4>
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
                    <strong className="font-semibold text-tinta">{children}</strong>
                  ),
                  a: ({ href, children }) => (
                    <a href={href} className="text-aco underline underline-offset-2 hover:text-aco-700">
                      {children}
                    </a>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="mt-4 border-l-2 border-aco bg-superficie py-3 pl-4 text-cinza-800">
                      {children}
                    </blockquote>
                  ),
                  table: ({ children }) => (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full border-collapse text-sm">{children}</table>
                    </div>
                  ),
                  th: ({ children }) => (
                    <th className="border border-fio bg-superficie p-2.5 text-left font-display text-[12px] uppercase tracking-[0.12em] text-cinza-600">
                      {children}
                    </th>
                  ),
                  td: ({ children }) => <td className="border border-fio p-2.5">{children}</td>,
                  code: ({ children }) => (
                    <code className="bg-superficie px-1.5 py-0.5 font-tech text-[13px]">
                      {children}
                    </code>
                  ),
                  hr: () => <hr className="my-9 border-fio" />,
                }}
              >
                {post.conteudoMarkdown}
              </ReactMarkdown>
            </div>

            {/* Disclaimer obrigatório — conteúdo gerado por IA */}
            <aside className="mt-10 flex gap-3 border-l-2 border-aco bg-superficie p-4 text-[14px] text-cinza-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-aco" />
              <p>
                Este conteúdo foi produzido com apoio de inteligência artificial e tem finalidade
                informativa. Ele não substitui a orientação de um profissional habilitado nem a
                consulta à norma técnica vigente, que deve sempre prevalecer.
              </p>
            </aside>
          </article>

          {/* O que o Vistorin é — e o que não é: não é "jogar na IA". */}
          <BlocoBaseNormativa className="mt-8" />

          {/* Artigo → modelo do mesmo tema. Liga as duas páginas para o Google
              entender qual é a referência daquele assunto, em vez de dividir
              a relevância entre elas. */}
          {MODELO_POR_CATEGORIA[post.categoria] && (
            <Link
              href={`/modelo-de-laudo/${MODELO_POR_CATEGORIA[post.categoria]}`}
              className="mt-8 flex items-center justify-between gap-4 border-l-4 border-l-aco bg-white p-5 transition-colors hover:bg-superficie"
            >
              <span>
                <span className="kicker text-aco-700">Modelo de laudo</span>
                <span className="mt-1 block font-display text-[20px] font-semibold leading-tight text-tinta">
                  Veja a estrutura completa, seção por seção, com exemplo de ficha
                </span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-aco" />
            </Link>
          )}

          {/* CTA */}
          <div className="mt-8 rounded-md border border-accent/30 bg-accent/5 p-8 text-center">
            <p className="font-display text-[26px] font-semibold text-tinta">
              Crie laudos técnicos em até 15 minutos
            </p>
            <p className="mx-auto mt-2 max-w-[52ch] text-[15px] text-cinza-700">
              Fotografe a anomalia e a ficha volta preenchida, em linguagem técnica e na estrutura
              das normas. Você revisa, classifica e exporta um PDF pronto para assinar.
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
              <h2 className="font-display text-[26px] font-semibold text-tinta">Leia também</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {outros.map((o) => (
                  <Link
                    key={o.slug}
                    href={`/blog/${o.slug}`}
                    className="blueprint border-l-4 border-l-aco bg-white p-4 transition-colors hover:border-l-aco-900 hover:bg-superficie"
                  >
                    <span className="kicker text-aco-700">
                      {rotuloCategoria(o.categoria)}
                    </span>
                    <p className="mt-2 font-display text-[19px] font-semibold leading-[1.15] text-tinta">{o.titulo}</p>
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
