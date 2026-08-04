import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { listarPosts, rotuloCategoria, formatarData } from "@/lib/blog";
import { PublicoHeader, PublicoFooter } from "@/components/shared/PublicoHeader";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blog | Vistorin",
  description:
    "Conteúdo técnico para engenheiros civis, arquitetos e peritos: normas ABNT, vistoria cautelar, inspeção predial, patologias e elaboração de laudos.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog do Vistorin",
    description: "Conteúdo técnico para engenheiros civis, arquitetos e peritos.",
    url: "https://vistorin.com.br/blog",
    type: "website",
  },
};

export default async function BlogPage({
  searchParams,
}: {
  searchParams?: { categoria?: string };
}) {
  const posts = await listarPosts();
  const filtro = searchParams?.categoria;
  const categorias = Array.from(new Set(posts.map((p) => p.categoria))).sort();
  const visiveis = filtro ? posts.filter((p) => p.categoria === filtro) : posts;

  return (
    <div className="flex min-h-screen flex-col bg-navy-100">
      <PublicoHeader />

      <main className="container flex-1 py-12">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-semibold text-navy-900">Blog do Vistorin</h1>
          <p className="mt-2 text-ink-secondary">
            Conteúdo técnico para engenheiros civis, arquitetos e peritos.
          </p>
        </div>

        {categorias.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            <Link
              href="/blog"
              className={cn(
                "rounded-sm border px-3 py-1.5 text-sm font-medium transition-colors",
                !filtro
                  ? "border-accent bg-accent text-white"
                  : "border-border bg-white text-ink-secondary hover:border-accent hover:text-navy-900",
              )}
            >
              Todos
            </Link>
            {categorias.map((c) => (
              <Link
                key={c}
                href={`/blog?categoria=${encodeURIComponent(c)}`}
                className={cn(
                  "rounded-sm border px-3 py-1.5 text-sm font-medium transition-colors",
                  filtro === c
                    ? "border-accent bg-accent text-white"
                    : "border-border bg-white text-ink-secondary hover:border-accent hover:text-navy-900",
                )}
              >
                {rotuloCategoria(c)}
              </Link>
            ))}
          </div>
        )}

        {visiveis.length === 0 ? (
          <div className="mt-10 rounded-md border border-dashed border-border-strong bg-white p-12 text-center">
            <p className="font-display font-semibold text-navy-900">
              Nenhum artigo publicado ainda.
            </p>
            <p className="mt-1 text-sm text-ink-secondary">Novos conteúdos técnicos em breve.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visiveis.map((post) => (
              <article
                key={post.slug}
                className="flex flex-col rounded-md border border-border border-l-[3px] border-l-accent bg-white p-6 shadow-card transition-shadow hover:shadow-elevated"
              >
                <span className="font-tech text-[11px] uppercase tracking-wider text-accent">
                  {rotuloCategoria(post.categoria)}
                </span>
                <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-navy-900">
                  <Link href={`/blog/${post.slug}`} className="hover:text-accent">
                    {post.titulo}
                  </Link>
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-secondary">
                  {post.descricao}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-ink-muted">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {post.tempoLeituraMin} min de leitura
                  </span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                  >
                    Ler
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <span className="sr-only">{formatarData(post.criadoEm)}</span>
              </article>
            ))}
          </div>
        )}
      </main>

      <PublicoFooter />
    </div>
  );
}
