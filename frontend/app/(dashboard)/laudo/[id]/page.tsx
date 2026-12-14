"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  FileText,
  FileType2,
  Loader2,
  Lock,
  Pencil,
} from "lucide-react";
import type { Criticidade, LaudoDB, Plano } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import { CRIT_INFO, infoCriticidade, problemasDoErro, semCriticidade } from "@/lib/criticidade";
import { NATUREZA_INFO, ORIGEM_INFO } from "@/lib/classificacao";
import { useApi } from "@/lib/useApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatarDataVistoria } from "@/lib/datas";
import { usePerfil } from "@/lib/usePerfil";
import { mensagemDoErro } from "@/lib/api";
import { dataCurta, RETENCAO_FOTOS_MESES } from "@/lib/retencao";
import { concordar, itemMinusculo, perfilDe, rotuloNumerado } from "@/lib/modalidade";
import { ehAnexo, lerCapitulos, lerQuesitos, romano } from "@/lib/pericial";

export default function LaudoViewPage() {
  const { id } = useParams<{ id: string }>();
  const api = useApi();
  const [laudo, setLaudo] = useState<LaudoDB | null>(null);
  // Plano só é afirmado depois de confirmado (nova tentativa em usePerfil).
  const { perfil } = usePerfil<{ plano: Plano }>();
  const plano = perfil?.plano ?? null;
  // O DOCX é do laudo (Perito, avulso); sem `acesso` (backend antigo), vale o plano.
  const podeDocx = laudo?.acesso ? laudo.acesso.docx : plano === "PERITO";
  const docxConhecido = Boolean(laudo?.acesso) || Boolean(plano);
  const [baixandoDocx, setBaixandoDocx] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [problemas, setProblemas] = useState<string[]>([]);

  useEffect(() => {
    api
      .get<LaudoDB>(`/api/laudos/${id}`)
      .then(setLaudo)
      .catch(() => setErro("Laudo não encontrado."));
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
      setProblemas([]);
    } catch (err) {
      // 422 do guard: mostra o que corrigir, em vez de "falhou" sem motivo.
      const lista = problemasDoErro(err);
      if (lista.length) {
        setProblemas(lista.map((p) => p.mensagem));
        toast.error("O laudo precisa de ajustes antes de exportar.");
      } else {
        toast.error(mensagemDoErro(err) ?? "Falha ao gerar o DOCX.");
      }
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
  // Grau de risco obrigatório só onde a modalidade o exige (lib/modalidade.ts).
  const perfilTipo = perfilDe(ENUM_PARA_TIPO[laudo.tipo]);
  const pendencias =
    perfilTipo.grauRisco === "obrigatorio" ? semCriticidade(laudo.observacoes ?? []) : [];
  // Laudo pericial: as fichas são as ocorrências; anexos, capítulos e quesitos
  // têm resumo próprio (ResumoPericial).
  const pericial = laudo.tipo === "LAUDO_PERICIAL";
  const itens = (laudo.observacoes ?? []).filter((o) => !pericial || !ehAnexo(o));
  const respostas = (laudo.respostasTemplate ?? {}) as Record<string, unknown>;
  // Inspeção predial (IBAPE 2025): o mesmo valor sai como "Prioridade 1/2/3".
  const porPrioridade = perfilTipo.escalaRisco === "prioridade";
  const rotuloEscala = (c: string) => {
    const info = CRIT_INFO[c as Criticidade];
    if (info) return porPrioridade ? `Prioridade ${info.patamar}` : info.label;
    return infoCriticidade(c)?.label ?? c;
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-aco-900"
      >
        <ChevronLeft className="h-4 w-4" />
        Voltar
      </Link>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{template?.icone}</span>
          <div>
            <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-aco-900">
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
              {laudo.acesso?.previa ? "Gerar prévia" : "Gerar PDF"}
            </Link>
          </Button>
          {podeDocx ? (
            <Button variant="outline" size="sm" onClick={exportarDocx} disabled={baixandoDocx}>
              {baixandoDocx ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileType2 className="h-4 w-4" />}
              Exportar DOCX
            </Button>
          ) : docxConhecido && (
            <Button asChild variant="outline" size="sm" title="Disponível no Perito e no laudo avulso">
              <Link href={laudo?.acesso?.podeLiberar ? `/laudo/${laudo.id}/preview` : "/planos"}>
                <Lock className="h-3.5 w-3.5" />
                {laudo?.acesso?.fonte === "TESTE" ? "DOCX — desbloqueie o laudo" : "DOCX — Perito ou avulso"}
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

      {/* Aviso na abertura: o perito descobre a pendência ao abrir o laudo, não
          ao clicar em exportar e receber um erro. Rascunho apenas — laudo já
          emitido é histórico e não é revalidado. */}
      {laudo.status === "RASCUNHO" && pendencias.length > 0 && (
        <div className="rounded-md border border-destructive/40 bg-red-50 p-4">
          <p className="flex items-center gap-2 font-medium text-red-900">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {pendencias.length === 1
              ? `1 ${itemMinusculo(perfilTipo)} sem ${porPrioridade ? "prioridade definida" : "classificação de risco"}`
              : `${pendencias.length} ${itemMinusculo(perfilTipo, true)} sem ${porPrioridade ? "prioridade definida" : "classificação de risco"}`}
          </p>
          <p className="mt-1 text-sm text-red-900/80">
            {porPrioridade ? "Definir a prioridade" : "Classificar o risco"} é ato do responsável
            técnico. Enquanto houver {concordar(perfilTipo, "alguma", "algum")} {itemMinusculo(perfilTipo)} sem{" "}
            {porPrioridade ? "prioridade" : "grau de risco"}, o laudo não pode ser exportado — nem em
            PDF, nem em DOCX.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link href={`/laudo/${laudo.id}/editar`}>Classificar agora</Link>
          </Button>
        </div>
      )}

      {/* Prazo de guarda vencido: as fotos abaixo não carregam mais. */}
      {laudo.emitido?.fotosRemovidasEm && (
        <div className="rounded-md border border-fio bg-superficie p-4 text-sm text-cinza-700">
          <p className="font-medium text-tinta">Fotos originais removidas</p>
          <p className="mt-1">
            As fotos deste laudo foram apagadas em {dataCurta(laudo.emitido.fotosRemovidasEm)},{" "}
            {RETENCAO_FOTOS_MESES} meses após a emissão. O PDF emitido continua disponível para
            download, com as fotos.
          </p>
        </div>
      )}

      {/* Problemas devolvidos pelo guard numa tentativa de export */}
      {problemas.length > 0 && (
        <div className="rounded-md border border-destructive/40 bg-red-50 p-4">
          <p className="flex items-center gap-2 font-medium text-red-900">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Ajustes necessários antes de exportar
          </p>
          <ul className="mt-2 space-y-1 text-sm text-red-900/80">
            {problemas.map((p, i) => (
              <li key={i}>• {p}</li>
            ))}
          </ul>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Dados gerais</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <Info label="Solicitante" valor={laudo.cliente} />
          <Info label="CPF / CNPJ" valor={laudo.cpfCnpj} />
          <Info label="Endereço" valor={laudo.endereco} className="sm:col-span-2" />
          {typeof respostas.complemento === "string" && respostas.complemento.trim() && (
            <Info label="Complemento" valor={respostas.complemento} className="sm:col-span-2" />
          )}
          <Info
            label="Data da vistoria"
            valor={formatarDataVistoria(laudo.dataVistoria)}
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
              const texto = Array.isArray(v)
                ? v.join(", ")
                : v
                  ? campo.tipo === "lista"
                    ? String(v).split("\n").filter((l) => l.trim()).join("; ")
                    : String(v)
                  : "—";
              return (
                <Info
                  key={campo.id}
                  label={campo.label}
                  valor={texto}
                  className={campo.tipo === "textarea" || campo.tipo === "multiselect" || campo.tipo === "lista" ? "sm:col-span-2" : ""}
                />
              );
            })}
          </CardContent>
        </Card>
      )}

      {pericial && <ResumoPericial laudo={laudo} />}

      {itens.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              {perfilTipo.rotuloItemPlural} ({itens.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {itens.map((obs, i) => (
              <div key={obs.id} className="space-y-2 rounded-md border border-fio p-4">
                <p className="text-sm font-medium text-aco-900">{rotuloNumerado(perfilTipo, i)}</p>
                <Info label="Registro" valor={obs.textoEnriquecido || obs.texto} />
                {/* Diagnóstico, causa e recomendação só existem na análise causal
                    (inspeção predial e patologias); a constatação não os imprime. */}
                {perfilTipo.analiseCausal && obs.diagnostico && (
                  <Info label="Diagnóstico" valor={obs.diagnostico} />
                )}
                {perfilTipo.analiseCausal && obs.causa && (
                  <Info label={porPrioridade ? "Hipótese de causa" : "Causa provável"} valor={obs.causa} />
                )}
                {perfilTipo.analiseCausal && obs.recomendacao && (
                  <Info label="Recomendação" valor={obs.recomendacao} />
                )}
                {perfilTipo.classificaOrigem && obs.origem && (
                  <Info label="Origem" valor={ORIGEM_INFO[obs.origem]?.label ?? obs.origem} />
                )}
                {perfilTipo.classificaNatureza && obs.natureza && (
                  <Info label="Natureza" valor={NATUREZA_INFO[obs.natureza]?.label ?? obs.natureza} />
                )}
                {obs.criticidade && (
                  <Info label={porPrioridade ? "Prioridade" : "Grau de risco"} valor={rotuloEscala(obs.criticidade)} />
                )}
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

/** Capítulos, quesitos e anexos do laudo pericial (o conteúdo está na etapa 2 e 3). */
function ResumoPericial({ laudo }: { laudo: LaudoDB }) {
  const capitulos = lerCapitulos(laudo.respostasTemplate);
  const quesitos = lerQuesitos(laudo.respostasTemplate).filter((q) => q.quesito.trim());
  const semResposta = quesitos.filter((q) => !q.resposta.trim()).length;
  const anexos = (laudo.observacoes ?? []).filter(ehAnexo);
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>
            Capítulos ({capitulos.filter((c) => c.texto.trim()).length} de {capitulos.length} com texto)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-1.5 text-sm">
            {capitulos.map((c, i) => (
              <li key={c.id} className="flex gap-2">
                <span className="w-6 shrink-0 tabular-nums text-muted-foreground">{i + 1}.</span>
                <span className="min-w-0">
                  <span className="font-medium text-foreground">{c.titulo || "Sem título"}</span>
                  <span className="block truncate text-muted-foreground">
                    {c.texto.trim() ? c.texto.trim().replace(/s+/g, " ").slice(0, 140) : "em branco"}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
      {quesitos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              Quesitos ({quesitos.length}
              {semResposta ? `, ${semResposta} sem resposta` : ""})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {quesitos.map((q) => (
              <div key={q.id}>
                <p className="font-medium text-foreground">
                  {q.parte ? `${q.parte}: ` : ""}
                  {q.quesito}
                </p>
                <p className={q.resposta.trim() ? "text-muted-foreground" : "font-medium text-danger"}>
                  {q.resposta.trim() || "Sem resposta"}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      {anexos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Anexos ({anexos.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5 text-sm">
              {anexos.map((a, i) => {
                const fotos = (a.imagemUrl ? 1 : 0) + (a.imagens?.length ?? 0);
                return (
                  <li key={a.id}>
                    <span className="font-medium text-foreground">
                      Anexo {romano(i + 1)} — {a.titulo?.trim() || "Sem título"}
                    </span>
                    <span className="text-muted-foreground">
                      {[
                        fotos ? ` · ${fotos} ${fotos === 1 ? "foto" : "fotos"}` : "",
                        a.documento ? ` · PDF ${a.documento.nome} (${a.documento.paginas} p.)` : "",
                      ].join("")}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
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
