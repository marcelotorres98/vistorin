import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListaLaudos } from "@/components/dashboard/ListaLaudos";
import { LimiteBanner } from "@/components/dashboard/LimiteBanner";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Cabeçalho de seção: kicker + H1, fechado pelo fio grosso. */}
      <div className="fio-secao flex flex-wrap items-end justify-between gap-4 pb-[18px]">
        <div>
          <p className="kicker mb-3">Área de trabalho</p>
          <h1 className="font-display text-[40px] font-semibold leading-none tracking-[-0.02em] text-aco-900">
            Meus laudos
          </h1>
        </div>
        <Button asChild variant="accent" size="lg">
          <Link href="/novo-laudo">
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            Novo laudo
          </Link>
        </Button>
      </div>

      <LimiteBanner />
      <ListaLaudos />
    </div>
  );
}
