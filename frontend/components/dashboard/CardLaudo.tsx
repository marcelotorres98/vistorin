"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Calendar, Download, Loader2, MapPin, Pencil, Trash2 } from "lucide-react";
import type { LaudoDB, StatusLaudo } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import { useApi } from "@/lib/useApi";
import { mensagemDoErro } from "@/lib/api";
import { cn } from "@/lib/utils";
import { IconeLaudo } from "@/components/laudo/IconesLaudo";
import { Button } from "@/components/ui/button";
import { Blueprint } from "@/components/ui/blueprint";
import { formatarDataVistoria } from "@/lib/datas";
import { contarFotos, FOTOS_PDF_DEMORADO } from "@/lib/pdfProgresso";

/** Selo da liberação no card. Assinatura e legado não levam selo. */
const SELO_ACESSO: Partial<Record<NonNullable<LaudoDB["acesso"]>["fonte"], string>> = {
  TESTE: "Teste grátis · prévia",
  AVULSO: "Laudo avulso",
  NENHUM: "Aguardando liberação",
};

/** Padrão de status: quadrado 6×6 na cor cheia + rótulo na mesma cor. */
const STATUS: Record<StatusLaudo, { label: string; dot: string; texto: string }> = {
  RASCUNHO: { label: "Rascunho", dot: "bg-estado-rascunho", texto: "text-estado-rascunho" },
  GERADO: { label: "Gerado", dot: "bg-estado-gerado", texto: "text-estado-gerado" },
  FINALIZADO: { label: "Finalizado", dot: "bg-aco-900", texto: "text-aco-900" },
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
    if (baixando) return;
    setBaixando(true);
    // Muitas fotos: se o PDF ainda não estiver guardado, a geração demora.
    const fotos = contarFotos(laudo.observacoes);
    const aviso = fotos >= FOTOS_PDF_DEMORADO ? toast.loading(`Preparando o PDF com ${fotos} fotos…`) : undefined;
    try {
      const blob = await api.postBlob("/api/pdf/gerar", { laudoId: laudo.id });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${laudo.numeroLaudo || "laudo"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Falha ao gerar o PDF.");
    } finally {
      if (aviso !== undefined) toast.dismiss(aviso);
      setBaixando(false);
    }
  }

  return (
    // Card clicável do sistema: faixa de aço à esquerda, hairline, canto reto.
    // Hover troca o fundo e escurece a faixa — sem elevação, sem sombra.
    <Blueprint
      faixa
      className="group flex flex-col bg-white transition-colors hover:border-l-aco-900 hover:bg-superficie"
    >
      <div className="flex items-start justify-between gap-3 px-6 py-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-aco-900">
            <IconeLaudo tipo={ENUM_PARA_TIPO[laudo.tipo]} className="h-5 w-5 text-papel" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-[21px] font-semibold leading-[1.15] text-aco-900">
              {template?.nome ?? laudo.tipo}
            </h3>
            {laudo.numeroLaudo && (
              <span className="font-tech text-[13px] text-cinza-600">{laudo.numeroLaudo}</span>
            )}
          </div>
        </div>
        <span
          className={cn(
            "flex shrink-0 items-center gap-1.5 font-display text-[11px] uppercase tracking-[0.14em]",
            status.texto,
          )}
        >
          <span aria-hidden className={cn("h-1.5 w-1.5", status.dot)} />
          {status.label}
        </span>
      </div>
      {/* Como o laudo foi liberado (oferta de 12/2026). Na assinatura, nada. */}
      {laudo.acesso && SELO_ACESSO[laudo.acesso.fonte] && (
        <p className="-mt-2 px-6 pb-2 font-display text-[10.5px] uppercase tracking-[0.14em] text-aco-700">
          {SELO_ACESSO[laudo.acesso.fonte]}
        </p>
      )}

      <div className="space-y-2 px-6 pb-5 text-[14px]">
        <p className="font-medium text-tinta">{laudo.cliente}</p>
        <p className="flex items-center gap-2 text-cinza-700">
          <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          <span className="line-clamp-1">{laudo.endereco}</span>
        </p>
        <p className="flex items-center gap-2 text-cinza-700">
          <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          <span className="tabular-nums">
            {formatarDataVistoria(laudo.dataVistoria)}
          </span>
        </p>
      </div>

      <div className="mt-auto flex items-center gap-1 border-t border-fio px-4 py-2.5">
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
              <Pencil className="h-4 w-4 text-cinza-600" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Excluir laudo"
            onClick={() => onExcluir(laudo.id)}
          >
            <Trash2 className="h-4 w-4 text-cinza-600" />
          </Button>
        </div>
      </div>
    </Blueprint>
  );
}
