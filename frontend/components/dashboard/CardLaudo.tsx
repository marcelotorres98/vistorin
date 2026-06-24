"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Calendar, Download, Loader2, MapPin, Pencil, Trash2 } from "lucide-react";
import type { LaudoDB, StatusLaudo } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import { useApi } from "@/lib/useApi";
import { cn } from "@/lib/utils";
import { IconeLaudo } from "@/components/laudo/IconesLaudo";
import { Button } from "@/components/ui/button";

const STATUS: Record<StatusLaudo, { label: string; dot: string; texto: string }> = {
  RASCUNHO: { label: "Rascunho", dot: "bg-warning", texto: "text-warning" },
  GERADO: { label: "Gerado", dot: "bg-success", texto: "text-success" },
  FINALIZADO: { label: "Finalizado", dot: "bg-accent", texto: "text-accent" },
};

export function CardLaudo({
  laudo,
  onExcluir,
}: {
  laudo: LaudoDB;
  onExcluir: (id: string) => void;
}) {
  const api = useApi();
  const [baixando, setBaixando] = useState(false);
  const template = getTemplate(ENUM_PARA_TIPO[laudo.tipo]);
  const status = STATUS[laudo.status];
  const jaGerado = laudo.status !== "RASCUNHO";

  async function baixarPdf() {
    if (!laudo.observacoes?.length) {
      toast.error("Adicione pelo menos uma observação antes de gerar o PDF.");
      return;
    }
    setBaixando(true);
    try {
      const blob = await api.postBlob("/api/pdf/gerar", { laudoId: laudo.id });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${laudo.numeroLaudo || "laudo"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Falha ao gerar o PDF.");
    } finally {
      setBaixando(false);
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-border border-l-[3px] border-l-accent bg-white shadow-card transition-shadow hover:shadow-elevated">
      <div className="flex items-start justify-between gap-2 p-5 pb-3">
        <div className="flex items-start gap-3">
          <IconeLaudo tipo={ENUM_PARA_TIPO[laudo.tipo]} className="mt-0.5 h-7 w-7 shrink-0 text-accent" />
          <div>
            <h3 className="font-display font-semibold leading-tight text-navy-900">
              {template?.nome ?? laudo.tipo}
            </h3>
            {laudo.numeroLaudo && (
              <span className="font-tech text-xs text-ink-muted">{laudo.numeroLaudo}</span>
            )}
          </div>
        </div>
        <span className={cn("flex items-center gap-1.5 text-xs font-medium", status.texto)}>
          <span className={cn("h-2 w-2 rounded-full", status.dot)} />
          {status.label}
        </span>
      </div>

      <div className="space-y-1.5 px-5 pb-4 text-sm">
        <p className="font-medium text-ink">{laudo.cliente}</p>
        <p className="flex items-center gap-1.5 text-ink-secondary">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="line-clamp-1">{laudo.endereco}</span>
        </p>
        <p className="flex items-center gap-1.5 font-tech text-ink-secondary">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          {new Date(laudo.dataVistoria).toLocaleDateString("pt-BR")}
        </p>
      </div>

      <div className="mt-auto flex items-center gap-2 border-t border-border px-3 py-2.5">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/laudo/${laudo.id}`}>Visualizar</Link>
        </Button>
        {jaGerado && (
          <Button variant="ghost" size="sm" onClick={baixarPdf} disabled={baixando}>
            {baixando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            PDF
          </Button>
        )}
        <div className="ml-auto flex items-center">
          <Button asChild variant="ghost" size="icon" aria-label="Editar laudo">
            <Link href={`/laudo/${laudo.id}/editar`}>
              <Pencil className="h-4 w-4 text-ink-secondary" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Excluir laudo"
            onClick={() => onExcluir(laudo.id)}
          >
            <Trash2 className="h-4 w-4 text-ink-secondary" />
          </Button>
        </div>
      </div>
    </div>
  );
}
