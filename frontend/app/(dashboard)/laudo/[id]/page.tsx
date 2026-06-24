"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, ChevronLeft, FileText, FileType2, Loader2, Lock, Pencil } from "lucide-react";
import type { LaudoDB, Plano } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import { useApi } from "@/lib/useApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function LaudoViewPage() {
  const { id } = useParams<{ id: string }>();
  const api = useApi();
  const [laudo, setLaudo] = useState<LaudoDB | null>(null);
  const [plano, setPlano] = useState<Plano>("GRATUITO");
  const [baixandoDocx, setBaixandoDocx] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<LaudoDB>(`/api/laudos/${id}`)
      .then(setLaudo)
      .catch(() => setErro("Laudo não encontrado."));
    api.get<{ plano: Plano }>("/api/usuarios/me").then((m) => setPlano(m.plano)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function exportarDocx() {
    setBaixandoDocx(true);
    try {
      const blob = await api.postBlob("/api/pdf/gerar-docx", { laudoId: id });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${laudo?.numeroLaudo || "laudo"}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Falha ao gerar o DOCX.");
    } finally {
      setBaixandoDocx(false);
    }
  }

  async function marcarFinalizado() {
    try {
      await api.put(`/api/laudos/${id}`, { status: "FINALIZADO" });
      setLaudo((l) => (l ? { ...l, status: "FINALIZADO" } : l));
      toast.success("Laudo marcado como finalizado.");
    } catch {
      toast.error("Não foi possível atualizar o status.");
    }
  }

  if (erro) return <p className="text-muted-foreground">{erro}</p>;
  if (!laudo) return <p className="text-muted-foreground">Carregando…</p>;

  const template = getTemplate(ENUM_PARA_TIPO[laudo.tipo]);
  const respostas = (laudo.respostasTemplate ?? {}) as Record<string, unknown>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-navy"
      >
        <ChevronLeft className="h-4 w-4" />
        Voltar
      </Link>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{template?.icone}</span>
          <div>
            <h1 className="font-display text-2xl font-semibold text-navy">
              {template?.nome ?? laudo.tipo}
            </h1>
            {laudo.numeroLaudo && (
              <span className="text-sm text-muted-foreground">{laudo.numeroLaudo}</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              laudo.status === "FINALIZADO" ? "success" : laudo.status === "GERADO" ? "accent" : "warning"
            }
          >
            {laudo.status === "FINALIZADO" ? "Finalizado" : laudo.status === "GERADO" ? "Gerado" : "Rascunho"}
          </Badge>
          <Button asChild variant="outline" size="sm">
            <Link href={`/laudo/${laudo.id}/editar`}>
              <Pencil className="h-4 w-4" />
              Editar
            </Link>
          </Button>
          <Button asChild variant="accent" size="sm">
            <Link href={`/laudo/${laudo.id}/preview`}>
              <FileText className="h-4 w-4" />
              Gerar PDF
            </Link>
          </Button>
          {plano === "PERITO" ? (
            <Button variant="outline" size="sm" onClick={exportarDocx} disabled={baixandoDocx}>
              {baixandoDocx ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileType2 className="h-4 w-4" />}
              Exportar DOCX
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm" title="Disponível no plano Perito">
              <Link href="/configuracoes">
                <Lock className="h-3.5 w-3.5" />
                DOCX — Plano Perito
              </Link>
            </Button>
          )}
          {laudo.status !== "FINALIZADO" && (
            <Button variant="ghost" size="sm" onClick={marcarFinalizado}>
              <CheckCircle2 className="h-4 w-4" />
              Marcar como finalizado
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dados gerais</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <Info label="Cliente" valor={laudo.cliente} />
          <Info label="CPF / CNPJ" valor={laudo.cpfCnpj} />
          <Info label="Endereço" valor={laudo.endereco} className="sm:col-span-2" />
          <Info
            label="Data da vistoria"
            valor={new Date(laudo.dataVistoria).toLocaleDateString("pt-BR")}
          />
        </CardContent>
      </Card>

      {template && (
        <Card>
          <CardHeader>
            <CardTitle>Informações específicas</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {template.campos.map((campo) => {
              const v = respostas[campo.id];
              const texto = Array.isArray(v) ? v.join(", ") : v ? String(v) : "—";
              return (
                <Info
                  key={campo.id}
                  label={campo.label}
                  valor={texto}
                  className={campo.tipo === "textarea" || campo.tipo === "multiselect" ? "sm:col-span-2" : ""}
                />
              );
            })}
          </CardContent>
        </Card>
      )}

      {laudo.observacoes && laudo.observacoes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Observações ({laudo.observacoes.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {laudo.observacoes.map((obs, i) => (
              <div key={obs.id} className="space-y-2 rounded-md border border-border p-4">
                <p className="text-sm font-medium text-navy">Observação #{i + 1}</p>
                <Info label="Registro" valor={obs.textoEnriquecido || obs.texto} />
                {obs.diagnostico && <Info label="Diagnóstico" valor={obs.diagnostico} />}
                {obs.recomendacao && <Info label="Recomendação" valor={obs.recomendacao} />}
                {obs.criticidade && <Info label="Criticidade" valor={obs.criticidade} />}
                {obs.referenciaNBR && <Info label="NBR" valor={obs.referenciaNBR} />}
                {obs.imagemUrl && (
                  <p className="text-xs text-muted-foreground">📷 {obs.legenda || "Foto anexada"}</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

    </div>
  );
}

function Info({
  label,
  valor,
  className,
}: {
  label: string;
  valor?: string | null;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground">{valor || "—"}</p>
    </div>
  );
}
