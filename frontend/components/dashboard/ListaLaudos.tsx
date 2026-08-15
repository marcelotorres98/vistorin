"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ClipboardList, Loader2, Plus, RefreshCw, WifiOff } from "lucide-react";
import type { LaudoDB, Plano } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import { aoReconectar } from "@/lib/api";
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
  const [aExcluir, setAExcluir] = useState<LaudoDB | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [reconectando, setReconectando] = useState(false);

  // O backend gratuito hiberna: avisa que estamos reconectando em vez de
  // deixar o usuário olhando um skeleton parado.
  useEffect(() => aoReconectar(setReconectando), []);

  useEffect(() => {
    api
      .get<LaudoDB[]>("/api/laudos")
      .then(setLaudos)
      .catch((e) => {
        console.error("[dashboard] falha ao buscar /api/laudos:", e);
        setErro(true);
        setLaudos([]);
      });
    api
      .get<Me>("/api/usuarios/me")
      .then(setMe)
      .catch((e) => console.error("[dashboard] falha ao buscar /me:", e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function confirmarExclusao() {
    if (!aExcluir) return;
    const id = aExcluir.id;
    setExcluindo(true);
    const anterior = laudos;
    setLaudos((l) => l?.filter((x) => x.id !== id) ?? null);
    try {
      await api.del(`/api/laudos/${id}`);
      toast.success("Laudo excluído.");
    } catch {
      setLaudos(anterior ?? null);
      toast.error("Não foi possível excluir o laudo.");
    } finally {
      setExcluindo(false);
      setAExcluir(null);
    }
  }

  if (laudos === null) {
    return (
      <div className="space-y-4">
        <p className="flex items-center gap-2 text-sm text-ink-secondary">
          <Loader2 className="h-4 w-4 animate-spin" />
          {reconectando ? "Conectando com o servidor…" : "Carregando laudos…"}
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="animate-pulse space-y-3 rounded-md border border-border bg-white p-5 shadow-card">
            <div className="h-7 w-7 rounded bg-navy-100" />
            <div className="h-4 w-3/4 rounded bg-navy-100" />
            <div className="h-3 w-1/2 rounded bg-navy-100" />
            <div className="h-3 w-full rounded bg-navy-100" />
            <div className="h-8 w-full rounded bg-navy-100" />
          </div>
        ))}
        </div>
      </div>
    );
  }

  if (erro) {
    // Mensagem para quem usa o produto, não para quem o desenvolve: "verifique
    // se o backend está rodando" não é acionável para o perito.
    return (
      <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border-strong bg-white py-16 text-center">
        <WifiOff className="h-10 w-10 text-ink-muted" strokeWidth={1.25} />
        <div>
          <p className="font-display font-semibold text-navy-900">Conectando com o servidor</p>
          <p className="mt-1 max-w-sm text-sm text-ink-secondary">
            Não conseguimos carregar seus laudos agora. Recarregue a página em alguns instantes.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          <RefreshCw className="h-4 w-4" />
          Recarregar
        </Button>
      </div>
    );
  }

  if (laudos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-md border border-dashed border-border-strong bg-white py-20 text-center">
        <ClipboardList className="h-12 w-12 text-ink-muted" strokeWidth={1.25} />
        <div>
          <p className="font-display font-semibold text-navy-900">Bem-vindo ao Vistorin!</p>
          <p className="text-sm text-ink-secondary">Comece criando seu primeiro laudo.</p>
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

  const templateExcluir = aExcluir ? getTemplate(ENUM_PARA_TIPO[aExcluir.tipo]) : null;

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
          <CardLaudo
            key={laudo.id}
            laudo={laudo}
            onExcluir={(id) => setAExcluir(laudos.find((l) => l.id === id) ?? null)}
          />
        ))}
      </div>

      {aExcluir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/40 p-4">
          <div className="w-full max-w-sm rounded-lg border border-border bg-white p-6 shadow-elevated">
            <h3 className="font-display text-lg font-semibold text-navy-900">Excluir laudo?</h3>
            <p className="mt-2 text-sm text-ink-secondary">
              <span className="font-tech text-navy-900">{aExcluir.numeroLaudo}</span> —{" "}
              {templateExcluir?.nome ?? aExcluir.tipo} · {aExcluir.cliente}
            </p>
            <p className="mt-1 text-sm text-ink-muted">Esta ação não pode ser desfeita.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setAExcluir(null)} disabled={excluindo}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={confirmarExclusao} disabled={excluindo}>
                Excluir
              </Button>
            </div>
          </div>
        </div>
      )}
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
