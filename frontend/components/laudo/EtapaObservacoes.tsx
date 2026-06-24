"use client";

import { Plus } from "lucide-react";
import { toast } from "sonner";
import type { ObservacaoItem, Plano, Template } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { uploadFoto } from "@/lib/cloudinary";
import { Button } from "@/components/ui/button";
import { ObservacaoCard } from "./ObservacaoCard";

interface Props {
  observacoes: ObservacaoItem[];
  plano: Plano;
  template: Template;
  laudoId: string | null;
  onChange: (obs: ObservacaoItem[]) => void;
}

function novoId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `obs-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function EtapaObservacoes({ observacoes, plano, template, laudoId, onChange }: Props) {
  const api = useApi();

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

  async function enriquecer(id: string) {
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
      });
      onChange(observacoes.map((o) => (o.id === id ? { ...o, ...resultado } : o)));
      toast.success("Observação enriquecida.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao enriquecer com IA.");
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

      <Button variant="outline" className="w-full" onClick={adicionar}>
        <Plus className="h-4 w-4" />
        Adicionar observação
      </Button>
    </div>
  );
}
