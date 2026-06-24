"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ClipboardList, Plus } from "lucide-react";
import type { LaudoDB, Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { Button } from "@/components/ui/button";
import { CardLaudo } from "./CardLaudo";

interface Me {
  plano: Plano;
  laudosMes: number;
  mesReferencia?: string | null;
  limites: { laudosPorMes: number | null };
}

export function ListaLaudos() {
  const api = useApi();
  const [laudos, setLaudos] = useState<LaudoDB[] | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    api
      .get<LaudoDB[]>("/api/laudos")
      .then(setLaudos)
      .catch(() => {
        setErro(true);
        setLaudos([]);
      });
    api.get<Me>("/api/usuarios/me").then(setMe).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function excluir(id: string) {
    if (!confirm("Excluir este laudo? Esta ação não pode ser desfeita.")) return;
    const anterior = laudos;
    setLaudos((l) => l?.filter((x) => x.id !== id) ?? null);
    try {
      await api.del(`/api/laudos/${id}`);
      toast.success("Laudo excluído.");
    } catch {
      setLaudos(anterior ?? null);
      toast.error("Não foi possível excluir o laudo.");
    }
  }

  if (laudos === null) {
    return <p className="text-ink-secondary">Carregando laudos…</p>;
  }

  if (erro) {
    return (
      <p className="text-ink-secondary">
        Não foi possível carregar os laudos. Verifique se o backend está rodando.
      </p>
    );
  }

  if (laudos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-md border border-dashed border-border-strong bg-white py-20 text-center">
        <ClipboardList className="h-12 w-12 text-ink-muted" strokeWidth={1.25} />
        <div>
          <p className="font-display font-semibold text-navy-900">Nenhum laudo criado ainda.</p>
          <p className="text-sm text-ink-secondary">Comece pela sua primeira vistoria.</p>
        </div>
        <Button asChild variant="accent">
          <Link href="/novo-laudo">
            <Plus className="h-4 w-4" />
            Criar primeiro laudo
          </Link>
        </Button>
      </div>
    );
  }

  const gerados = laudos.filter((l) => l.status !== "RASCUNHO").length;
  const rascunhos = laudos.length - gerados;

  const mesAtual = new Date().toISOString().slice(0, 7);
  const gratuito = me?.plano === "GRATUITO";
  const limite = me?.limites?.laudosPorMes ?? 2;
  const usadosMes = me?.mesReferencia === mesAtual ? me.laudosMes : 0;

  return (
    <div className="space-y-5">
      {gratuito ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-baseline gap-2 rounded-md border border-border bg-white px-4 py-2 shadow-card">
            <span className="font-tech text-2xl font-medium text-navy-900">
              {usadosMes} de {limite}
            </span>
            <span className="text-sm text-ink-secondary">laudos este mês</span>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/planos">Fazer upgrade →</Link>
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Stat valor={laudos.length} rotulo="laudos" />
          <Stat valor={gerados} rotulo="gerados" cor="text-success" />
          <Stat valor={rascunhos} rotulo="rascunhos" cor="text-warning" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {laudos.map((laudo) => (
          <CardLaudo key={laudo.id} laudo={laudo} onExcluir={excluir} />
        ))}
      </div>
    </div>
  );
}

function Stat({ valor, rotulo, cor = "text-navy-900" }: { valor: number; rotulo: string; cor?: string }) {
  return (
    <div className="flex items-baseline gap-2 rounded-md border border-border bg-white px-4 py-2 shadow-card">
      <span className={`font-tech text-2xl font-medium ${cor}`}>{valor}</span>
      <span className="text-sm text-ink-secondary">{rotulo}</span>
    </div>
  );
}
