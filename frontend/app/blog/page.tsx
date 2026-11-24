import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { listarPosts, rotuloCategoria, formatarData } from "@/lib/blog";
import { PublicoHeader, PublicoFooter } from "@/components/shared/PublicoHeader";
import { BlocoBaseNormativa } from "@/components/shared/BaseNormativa";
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
  searchParams: Promise<{ categoria?: string }>;
}) {
  const posts = await listarPosts();
  const { categoria: filtro } = await searchParams;
  const categorias = Array.from(new Set(posts.map((p) => p.categoria))).sort();
  const visiveis = filtro ? posts.filter((p) => p.categoria === filtro) : posts;

  return (
    <div className="flex min-h-screen flex-col bg-papel">
      <PublicoHeader />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-14 lg:px-gutter-landing">
        <div className="fio-secao flex flex-wrap items-end justify-between gap-4 pb-[18px]">
          <div>
            <p className="kicker mb-3 text-aco-700">Conteúdo técnico</p>
            <h1 className="font-display text-[36px] font-semibold tracking-[-0.02em] text-tinta lg:text-[48px]">
              Blog do Vistorin
            </h1>
          </div>
          <p className="max-w-[36ch] text-[15px] text-cinza-700 lg:text-right">
            Para engenheiros civis, arquitetos e peritos.
          </p>
        </div>

        {categorias.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            <Link
              href="/blog"
              className={cn(
                "flex min-h-11 items-center border px-4 font-display text-[13px] uppercase tracking-[0.12em] transition-colors",
                !filtro
                  ? "border-aco-900 bg-aco-900 text-papel"
                  : "border-fio bg-white text-cinza-700 hover:border-aco hover:text-aco-900",
              )}
            >
              Todos
            </Link>
            {categorias.map((c) => (
              <Link
                key={c}
                href={`/blog?categoria=${encodeURIComponent(c)}`}
                className={cn(
                  "flex min-h-11 items-center border px-4 font-display text-[13px] uppercase tracking-[0.12em] transition-colors",
                  filtro === c
                    ? "border-aco-900 bg-aco-900 text-papel"
                    : "border-fio bg-white text-cinza-700 hover:border-aco hover:text-aco-900",
                )}
              >
                {rotuloCategoria(c)}
              </Link>
            ))}
          </div>
        )}

        {visiveis.length === 0 ? (
          <div className="mt-10 border border-dashed border-fio bg-white p-12 text-center">
            <p className="font-display text-[21px] font-semibold text-tinta">
              Nenhum artigo publicado ainda.
            </p>
            <p className="mt-1 text-[14px] text-cinza-700">Novos conteúdos técnicos em breve.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-[22px] md:grid-cols-2 lg:grid-cols-3">
            {visiveis.map((post) => (
              <article
                key={post.slug}
                className="blueprint flex flex-col border-l-4 border-l-aco bg-white p-6 transition-colors hover:border-l-aco-900 hover:bg-superficie"
              >
                <span className="kicker text-aco-700">
                  {rotuloCategoria(post.categoria)}
                </span>
                <h2 className="mt-2.5 font-display text-[21px] font-semibold leading-[1.15] text-tinta">
                  <Link href={`/blog/${post.slug}`} className="hover:text-aco">
                    {post.titulo}
                  </Link>
                </h2>
                <p className="mt-2 flex-1 text-[14px] leading-[1.55] text-cinza-700">
                  {post.descricao}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-fio pt-3 text-[12px] text-cinza-600">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {post.tempoLeituraMin} min de leitura
                  </span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-display text-[12px] uppercase tracking-[0.12em] text-aco hover:text-aco-700"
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

        <BlocoBaseNormativa className="mt-14" />
      </main>

      <PublicoFooter />
    </div>
  );
}
