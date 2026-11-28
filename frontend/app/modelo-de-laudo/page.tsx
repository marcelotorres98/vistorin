import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MODELOS } from "@/lib/modelosLaudo";
import { PublicoHeader, PublicoFooter } from "@/components/shared/PublicoHeader";

export const metadata: Metadata = {
  title: "Modelos de laudo técnico de engenharia — estrutura e exemplos | Vistorin",
  description:
    "Modelos de laudo de constatação, vistoria cautelar, inspeção predial, vistoria de locação, entrega e recebimento de obra, relatório fotográfico e patologias: estrutura seção por seção, exemplo de ficha e erros comuns. Para engenheiros e arquitetos.",
  alternates: { canonical: "/modelo-de-laudo" },
};

export default function ModelosPage() {
  return (
    <div className="flex min-h-screen flex-col bg-papel">
      <PublicoHeader />
      <main className="container flex-1 py-10">
        <div className="mx-auto max-w-3xl">
          <span className="kicker text-aco-700">Para engenheiros e arquitetos</span>
          <h1 className="mt-3 font-display text-[36px] font-semibold leading-[1.08] tracking-[-0.02em] text-tinta lg:text-[44px]">
            Modelos de laudo técnico
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-ink">
            A estrutura completa de cada um dos oito tipos de laudo — constatação, vistoria
            cautelar, inspeção predial, vistoria de locação, entrega e recebimento de obra,
            relatório fotográfico, patologias e laudo pericial —, seção por seção, com um exemplo real de ficha e
            os erros que mais enfraquecem o documento. É a mesma estrutura que o Vistorin monta a
            partir das suas anotações e fotos de campo.
          </p>

          <div className="mt-8 grid gap-4">
            {MODELOS.map((m) => (
              <Link
                key={m.slug}
                href={`/modelo-de-laudo/${m.slug}`}
                className="blueprint group flex items-start justify-between gap-4 border-l-4 border-l-aco bg-white p-5 transition-colors hover:border-l-aco-900 hover:bg-superficie"
              >
                <div>
                  <p className="font-display text-[22px] font-semibold leading-tight text-tinta">{m.h1}</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-cinza-700">{m.descricao}</p>
                </div>
                <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-aco transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </div>
      </main>
      <PublicoFooter />
    </div>
  );
}
