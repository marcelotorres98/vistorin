import Link from "next/link";
import { templates } from "@/lib/templates";
import type { TipoLaudo } from "@/types/laudo";
import { Blueprint } from "@/components/ui/blueprint";
import { IconeLaudo } from "./IconesLaudo";

/** Sigla e norma exibidas no card de cada tipo. */
const FICHA: Record<TipoLaudo, { sigla: string; norma: string }> = {
  "laudo-constatacao": { sigla: "LC", norma: "NBR 13752" },
  "vistoria-cautelar": { sigla: "VC", norma: "NBR 13752 · IBAPE/SP" },
  "inspecao-predial": { sigla: "IP", norma: "NBR 16747 · IBAPE 2025" },
  "entrega-imovel": { sigla: "EI", norma: "NBR 13752" },
  "vistoria-locacao": { sigla: "VL", norma: "Lei 8.245" },
  "entrega-obra": { sigla: "EO", norma: "NBR 13752" },
  "relatorio-fotografico": { sigla: "RF", norma: "—" },
  "laudo-patologias": { sigla: "LP", norma: "NBR 13752" },
  "laudo-pericial": { sigla: "PE", norma: "NBR 13752 · CPC 473" },
};

/** Tipos dos planos pagos: o card avisa antes do clique. */
const SO_PLANOS_PAGOS: Partial<Record<TipoLaudo, string>> = {
  "laudo-pericial": "Profissional e Perito",
};

export function SeletorTipo() {
  return (
    <div className="grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
      {templates.map((t) => {
        const f = FICHA[t.tipo];
        return (
          <Blueprint
            key={t.tipo}
            as="article"
            faixa
            className="group flex flex-col bg-white transition-colors hover:border-l-aco-900 hover:bg-superficie"
          >
            <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center bg-aco-900">
                  <IconeLaudo tipo={t.tipo} className="h-[22px] w-[22px] text-papel" />
                </span>
                <span className="font-display text-[13px] font-semibold tracking-[0.12em] text-cinza-600">
                  {f.sigla}
                </span>
              </div>
              <h3 className="mt-4 font-display text-[23px] font-semibold leading-[1.15] text-tinta">
                {t.nome}
              </h3>
              <p className="mt-2 flex-1 text-[14px] leading-[1.55] text-cinza-700">{t.descricao}</p>
              {SO_PLANOS_PAGOS[t.tipo] && (
                <p className="mt-3 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-aco">
                  Planos {SO_PLANOS_PAGOS[t.tipo]}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-fio px-6 py-3.5">
              <span className="font-display text-[11px] uppercase tracking-[0.14em] text-cinza-600">
                {f.norma}
              </span>
              {/* O card inteiro é o alvo; o link cobre a área toda. */}
              <Link
                href={`/novo-laudo/${t.tipo}`}
                className="font-display text-[11px] uppercase tracking-[0.14em] text-aco after:absolute after:inset-0 after:content-[''] hover:text-aco-900"
              >
                Elaborar →
              </Link>
            </div>
          </Blueprint>
        );
      })}
    </div>
  );
}
