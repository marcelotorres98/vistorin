"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ChevronLeft, Download, FileText, Loader2 } from "lucide-react";
import type { LaudoDB, Plano } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import { useApi } from "@/lib/useApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const api = useApi();
  const [laudo, setLaudo] = useState<LaudoDB | null>(null);
  const [plano, setPlano] = useState<Plano>("GRATUITO");
  const [gerando, setGerando] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<LaudoDB>(`/api/laudos/${id}`),
      api.get<{ plano: Plano }>("/api/usuarios/me"),
    ])
      .then(([l, perfil]) => {
        setLaudo(l);
        setPlano(perfil.plano);
      })
      .catch(() => toast.error("Não foi possível carregar o laudo."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function gerar() {
    if (!laudo?.observacoes?.length) {
      toast.error("Adicione pelo menos uma observação antes de gerar o PDF.");
      return;
    }
    setGerando(true);
    try {
      const blob = await api.postBlob("/api/pdf/gerar", { laudoId: id });
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
      baixar(url);
      toast.success("PDF gerado.");
    } catch {
      toast.error("Falha ao gerar o PDF.");
    } finally {
      setGerando(false);
    }
  }

  function baixar(url: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${laudo?.numeroLaudo || "laudo"}.pdf`;
    a.click();
  }

  if (!laudo) return <p className="text-muted-foreground">Carregando…</p>;

  const template = getTemplate(ENUM_PARA_TIPO[laudo.tipo]);
  const observacoes = laudo.observacoes ?? [];
  const comMarcaDagua = plano === "GRATUITO";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={`/laudo/${id}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-navy"
      >
        <ChevronLeft className="h-4 w-4" />
        Voltar ao laudo
      </Link>

      <div>
        <h1 className="font-display text-2xl font-semibold text-navy">Gerar PDF</h1>
        <p className="text-muted-foreground">Revise o resumo antes de gerar o documento final.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span>{template?.icone}</span>
            {template?.nome ?? laudo.tipo}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Linha k="Número" v={laudo.numeroLaudo || "—"} />
          <Linha k="Cliente" v={laudo.cliente} />
          <Linha k="Data da vistoria" v={new Date(laudo.dataVistoria).toLocaleDateString("pt-BR")} />
          <Linha k="Observações" v={String(observacoes.length)} />
          {observacoes.some((o) => o.criticidade) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {observacoes.map(
                (o, i) =>
                  o.criticidade && (
                    <Badge key={o.id ?? i} variant="outline">
                      #{i + 1}: {o.criticidade}
                    </Badge>
                  ),
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {comMarcaDagua && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          ⚠️ Seu plano é <strong>Gratuito</strong>: o PDF terá marca d&apos;água e não inclui o
          mapa.{" "}
          <Link href="/configuracoes" className="font-medium underline">
            Faça upgrade
          </Link>{" "}
          para remover.
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="accent" size="lg" onClick={gerar} disabled={gerando} className="flex-1">
          {gerando ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Gerando seu laudo…
            </>
          ) : (
            <>
              <FileText className="h-5 w-5" />
              Gerar PDF
            </>
          )}
        </Button>
        {pdfUrl && (
          <Button variant="outline" size="lg" onClick={() => baixar(pdfUrl)}>
            <Download className="h-5 w-5" />
            Baixar novamente
          </Button>
        )}
      </div>

      {pdfUrl && (
        <div className="text-center">
          <Button asChild variant="ghost">
            <Link href="/dashboard">Voltar ao dashboard</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function Linha({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border pb-2 last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium text-foreground">{v}</span>
    </div>
  );
}
