import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { templates } from "@/lib/templates";
import { IconeLaudo } from "./IconesLaudo";

export function SeletorTipo() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {templates.map((t) => (
        <Link
          key={t.tipo}
          href={`/novo-laudo/${t.tipo}`}
          className="group flex flex-col rounded-md border border-border bg-white p-6 shadow-card transition-all hover:border-accent hover:shadow-elevated"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-sm bg-navy-50 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
            <IconeLaudo tipo={t.tipo} className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display font-semibold text-navy-900">{t.nome}</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-secondary">{t.descricao}</p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent opacity-0 transition-opacity group-hover:opacity-100">
            Iniciar laudo
            <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      ))}
    </div>
  );
}
