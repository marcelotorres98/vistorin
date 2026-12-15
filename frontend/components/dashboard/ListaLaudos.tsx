"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ClipboardList, Loader2, Plus, RefreshCw, WifiOff } from "lucide-react";
import type { LaudoDB, Plano } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import { aoReconectar } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { avisarPerfilAtualizado } from "@/lib/usePerfil";
import type { OfertaConta } from "@/types/oferta";
import { Button } from "@/components/ui/button";
import { CardLaudo } from "./CardLaudo";

interface Me {
  plano: Plano;
  oferta?: OfertaConta;
}

/** Avulso ainda não emitido: excluir devolve o crédito (backend: DELETE /laudos/:id). */
function devolveCredito(l: LaudoDB): boolean {
  return l.acesso?.fonte === "AVULSO" && !l.emitido && l.status === "RASCUNHO" && !l.conteudoGerado?.emissao;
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
    const carregarMe = () =>
      api
        .get<Me>("/api/usuarios/me")
        .then(setMe)
        .catch((e) => console.error("[dashboard] falha ao buscar /me:", e));
    carregarMe();
    // Compra confirmada ou crédito devolvido: o contador muda.
    window.addEventListener("vistorin:perfil-atualizado", carregarMe);
    return () => window.removeEventListener("vistorin:perfil-atualizado", carregarMe);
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
      toast.success(devolveCredito(aExcluir) ? "Laudo excluído. O crédito voltou para a sua conta." : "Laudo excluído.");
      if (devolveCredito(aExcluir)) avisarPerfilAtualizado();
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

  // Sem assinatura: a quarta célula mostra os créditos (oferta de 12/2026).
  const semAssinatura = me?.plano === "GRATUITO" && Boolean(me.oferta);
  const creditos = me?.oferta?.creditos.disponiveis ?? 0;

  const templateExcluir = aExcluir ? getTemplate(ENUM_PARA_TIPO[aExcluir.tipo]) : null;

  return (
    <div className="space-y-5">
      {/* Régua de contadores: células com fios internos, não caixas soltas. */}
      <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-fio bg-white shadow-card sm:grid-cols-4">
        <Celula valor={laudos.length} rotulo="Laudos" />
        <Celula valor={gerados} rotulo="Gerados" cor="text-estado-gerado" />
        <Celula valor={rascunhos} rotulo="Rascunhos" cor="text-estado-rascunho" />
        {semAssinatura ? (
          <div className="flex flex-col justify-between gap-2 border-fio p-5 sm:border-l">
            <div>
              <p className="kicker">Créditos de laudo</p>
              <p className="mt-2 font-display text-[32px] font-semibold leading-none text-aco-900">{creditos}</p>
              {me?.oferta?.testeDisponivel && (
                <p className="mt-1 text-[12.5px] text-cinza-600">+ 1 laudo de teste grátis</p>
              )}
            </div>
            <Link
              href="/planos"
              className="text-[12.5px] text-aco hover:text-aco-700 font-medium"
            >
              Comprar ou assinar →
            </Link>
          </div>
        ) : (
          <Celula
            valor={laudos.length ? new Date(laudos[0].atualizadoEm).toLocaleDateString("pt-BR") : "—"}
            rotulo="Último registro"
          />
        )}
      </div>

      <div className="grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
        {laudos.map((laudo) => (
          <CardLaudo
            key={laudo.id}
            laudo={laudo}
            onExcluir={(id) => setAExcluir(laudos.find((l) => l.id === id) ?? null)}
          />
        ))}
      </div>

      {aExcluir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-aco-900/50 p-4">
          <div className="w-full max-w-sm rounded-lg border border-fio bg-white p-6 shadow-elevated">
            <h3 className="font-display text-[23px] font-semibold text-aco-900">Excluir laudo?</h3>
            <p className="mt-2 text-sm text-ink-secondary">
              <span className="font-tech text-navy-900">{aExcluir.numeroLaudo}</span> —{" "}
              {templateExcluir?.nome ?? aExcluir.tipo} · {aExcluir.cliente}
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              O laudo, as fotos e o PDF guardado serão apagados. Esta ação não pode ser desfeita.
            </p>
            {devolveCredito(aExcluir) && (
              <p className="mt-2 text-sm text-aco-900">
                Este laudo avulso ainda não foi emitido: o crédito volta para a sua conta.
              </p>
            )}
            {aExcluir.acesso?.fonte === "AVULSO" && !devolveCredito(aExcluir) && (
              <p className="mt-2 text-sm text-amber-900">
                Este laudo avulso já foi emitido: o crédito usado nele não volta.
              </p>
            )}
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

/**
 * Célula da régua de contadores. Rótulo em cima, numeral Condensed 32 embaixo
 * — a leitura vai do que a coisa é para quanto dela existe.
 */
function Celula({
  valor,
  rotulo,
  cor = "text-aco-900",
}: {
  valor: number | string;
  rotulo: string;
  cor?: string;
}) {
  return (
    <div className="border-fio p-5 [&:not(:first-child)]:border-l">
      <p className="kicker">{rotulo}</p>
      <p className={`mt-2 font-display text-[32px] font-semibold leading-none tabular-nums ${cor}`}>
        {valor}
      </p>
    </div>
  );
}
