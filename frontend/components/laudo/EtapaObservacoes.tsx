"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Plus, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { ObservacaoItem, Plano, Template } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { uploadFoto } from "@/lib/cloudinary";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AutoTextarea } from "@/components/ui/auto-textarea";
import { PlanoGate } from "@/components/shared/PlanoGate";
import { ObservacaoCard } from "./ObservacaoCard";
import { EncerramentoLaudo } from "./EncerramentoLaudo";

interface Props {
  observacoes: ObservacaoItem[];
  plano: Plano;
  template: Template;
  laudoId: string | null;
  conclusaoInicial?: string;
  onChange: (obs: ObservacaoItem[]) => void;
}

function novoId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `obs-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function EtapaObservacoes({
  observacoes,
  plano,
  template,
  laudoId,
  conclusaoInicial,
  onChange,
}: Props) {
  const api = useApi();
  const [conclusao, setConclusao] = useState(conclusaoInicial ?? "");
  const [gerandoConclusao, setGerandoConclusao] = useState(false);
  const [lote, setLote] = useState<{ total: number; feitas: number } | null>(null);
  const conclusaoTocada = useRef(false);

  // Pendentes = já têm texto do perito, mas ainda não passaram pela IA.
  const pendentes = observacoes.filter((o) => o.texto.trim() && !o.textoEnriquecido);

  // Salva a conclusão editada com debounce de 1s
  useEffect(() => {
    if (!conclusaoTocada.current || !laudoId) return;
    const t = setTimeout(() => {
      api
        .put(`/api/laudos/${laudoId}`, { conteudoGerado: { conclusao } })
        .catch(() => {});
    }, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conclusao]);

  async function gerarConclusao() {
    if (!laudoId) {
      toast.error("Salve o rascunho antes.");
      return;
    }
    if (!observacoes.some((o) => o.texto.trim())) {
      toast.error("Adicione observações antes de gerar a conclusão.");
      return;
    }
    setGerandoConclusao(true);
    try {
      const { conclusao: gerada } = await api.post<{ conclusao: string }>("/api/ia/conclusao", {
        laudoId,
      });
      conclusaoTocada.current = false; // já salvo pelo backend
      setConclusao(gerada);
      toast.success("Conclusão gerada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao gerar conclusão.");
    } finally {
      setGerandoConclusao(false);
    }
  }

  async function persistirArray(arr: ObservacaoItem[]) {
    if (!laudoId) return;
    try {
      await api.put(`/api/laudos/${laudoId}`, { observacoes: arr });
    } catch {
      toast.error("Não foi possível salvar as observações.");
    }
  }

  function atualizar(id: string, dados: Partial<ObservacaoItem>) {
    onChange(observacoes.map((o) => (o.id === id ? { ...o, ...dados } : o)));
  }

  function adicionar() {
    onChange([...observacoes, { id: novoId(), texto: "" }]);
  }

  function remover(id: string) {
    const arr = observacoes.filter((o) => o.id !== id);
    onChange(arr);
    persistirArray(arr);
  }

  async function enriquecer(id: string, esclarecimentos?: string) {
    if (!laudoId) {
      toast.error("Salve o rascunho antes de enriquecer.");
      return;
    }
    const obs = observacoes.find((o) => o.id === id);
    if (!obs?.texto.trim()) {
      toast.error("Escreva a observação primeiro.");
      return;
    }

    try {
      const resultado = await api.post<Partial<ObservacaoItem>>("/api/ia/enriquecer", {
        laudoId,
        observacaoId: id,
        texto: obs.texto,
        tipoLaudo: template.nome,
        // Contexto estruturado: é o que evita o texto ambíguo no laudo.
        ambiente: obs.ambiente || undefined,
        sistema: obs.sistema || undefined,
        extensao: obs.extensao || undefined,
        // Respostas do perito às pendências levantadas na chamada anterior.
        esclarecimentos: esclarecimentos || undefined,
      });
      onChange(observacoes.map((o) => (o.id === id ? { ...o, ...resultado } : o)));
      toast.success("Observação enriquecida.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao enriquecer com IA.");
    }
  }

  /**
   * Enriquece todas as anomalias pendentes.
   *
   * Os resultados são acumulados e aplicados de uma vez: aplicar a cada
   * resposta usaria o array capturado no início e as chamadas em paralelo
   * sobrescreveriam umas às outras. Concorrência 2 para não estourar rate limit.
   */
  async function enriquecerTodas() {
    if (!laudoId) {
      toast.error("Salve o rascunho antes de enriquecer.");
      return;
    }
    const fila = [...pendentes];
    if (!fila.length) return;

    setLote({ total: fila.length, feitas: 0 });
    const resultados = new Map<string, Partial<ObservacaoItem>>();
    let falhas = 0;

    const trabalhador = async () => {
      for (;;) {
        const obs = fila.shift();
        if (!obs) return;
        try {
          const r = await api.post<Partial<ObservacaoItem>>("/api/ia/enriquecer", {
            laudoId,
            observacaoId: obs.id,
            texto: obs.texto,
            tipoLaudo: template.nome,
            ambiente: obs.ambiente || undefined,
            sistema: obs.sistema || undefined,
            extensao: obs.extensao || undefined,
          });
          resultados.set(obs.id, r);
        } catch {
          falhas++;
        }
        setLote((l) => (l ? { ...l, feitas: l.feitas + 1 } : l));
      }
    };

    await Promise.all([trabalhador(), trabalhador()]);

    onChange(observacoes.map((o) => (resultados.has(o.id) ? { ...o, ...resultados.get(o.id) } : o)));
    setLote(null);

    if (falhas) {
      toast.error(
        `${resultados.size} enriquecida(s), ${falhas} falhou(ram). O texto original foi preservado.`,
      );
    } else {
      toast.success(`${resultados.size} observação(ões) enriquecida(s).`);
    }
  }

  function removerFoto(id: string) {
    const arr = observacoes.map((o) =>
      o.id === id ? { ...o, imagemUrl: undefined, legenda: undefined } : o,
    );
    onChange(arr);
    persistirArray(arr);
    toast.success("Foto removida.");
  }

  async function enviarFoto(id: string, file: File) {
    try {
      const url = await uploadFoto(file);
      const arr = observacoes.map((o) => (o.id === id ? { ...o, imagemUrl: url } : o));
      onChange(arr);
      await persistirArray(arr);
      toast.success("Foto adicionada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha no upload da foto.");
    }
  }

  async function gerarLegenda(id: string) {
    const obs = observacoes.find((o) => o.id === id);
    if (!obs?.imagemUrl) return;
    try {
      const { legenda } = await api.post<{ legenda: string }>("/api/ia/legenda", {
        imagemUrl: obs.imagemUrl,
        contexto: obs.textoEnriquecido || obs.texto,
        tipoLaudo: template.nome,
      });
      const arr = observacoes.map((o) => (o.id === id ? { ...o, legenda } : o));
      onChange(arr);
      await persistirArray(arr);
      toast.success("Legenda gerada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao gerar legenda.");
    }
  }

  return (
    <div className="space-y-4">
      {observacoes.map((obs, i) => (
        <ObservacaoCard
          key={obs.id}
          observacao={obs}
          index={i}
          plano={plano}
          tipoLaudo={template.tipo}
          onUpdate={atualizar}
          onRemove={remover}
          onEnriquecer={enriquecer}
          onUploadFoto={enviarFoto}
          onGerarLegenda={gerarLegenda}
          onRemoverFoto={removerFoto}
        />
      ))}

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="flex-1" onClick={adicionar} disabled={Boolean(lote)}>
          <Plus className="h-4 w-4" />
          Adicionar observação
        </Button>

        {/* Lote só aparece quando há mais de uma pendente — para uma só, o
            botão do próprio card resolve. */}
        {pendentes.length > 1 && (
          <Button
            variant="accent"
            onClick={enriquecerTodas}
            disabled={Boolean(lote)}
            title={`Serão feitas ${pendentes.length} chamadas de IA`}
          >
            {lote ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Enriquecendo {lote.feitas}/{lote.total}…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Enriquecer todas ({pendentes.length})
              </>
            )}
          </Button>
        )}
      </div>

      <div className="rounded-md border border-border bg-navy-50 p-5">
        <div className="mb-3">
          <h3 className="font-display font-semibold text-navy-900">Conclusão do laudo</h3>
          <p className="text-sm text-ink-secondary">
            Gerada com base em todas as observações registradas.
          </p>
        </div>

        <PlanoGate planoNecessario="PROFISSIONAL" planoAtual={plano}>
          {conclusao ? (
            <div className="space-y-2">
              <Label className="text-xs">Texto da conclusão (editável)</Label>
              <AutoTextarea
                value={conclusao}
                onChange={(e) => {
                  conclusaoTocada.current = true;
                  setConclusao(e.target.value);
                }}
              />
              <Button variant="outline" size="sm" onClick={gerarConclusao} disabled={gerandoConclusao}>
                {gerandoConclusao ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Regenerar
              </Button>
            </div>
          ) : (
            <Button
              variant="accent"
              onClick={gerarConclusao}
              disabled={gerandoConclusao || !observacoes.some((o) => o.texto.trim())}
            >
              {gerandoConclusao ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {gerandoConclusao ? "Gerando conclusão..." : "Gerar conclusão com IA"}
            </Button>
          )}
        </PlanoGate>
      </div>

      {/* ART/RRT, constatações documentais e limitações — seções que já iam ao
          PDF a partir de padrões e não tinham onde ser ajustadas. */}
      <EncerramentoLaudo laudoId={laudoId} />
    </div>
  );
}
