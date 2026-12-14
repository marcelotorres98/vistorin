"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  Download,
  FileCheck2,
  FileText,
  Loader2,
} from "lucide-react";
import type { Criticidade, LaudoDB, Plano } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import {
  CRIT_INFO,
  infoCriticidade,
  pendentesDeConfirmacao,
  problemasDoErro,
  semCriticidade,
} from "@/lib/criticidade";
import { cn } from "@/lib/utils";
import { useApi } from "@/lib/useApi";
import { evento } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatarDataVistoria } from "@/lib/datas";
import { avisarPerfilAtualizado, usePerfil } from "@/lib/usePerfil";
import type { AcessoLaudo, OfertaConta } from "@/types/oferta";
import { OpcoesCompra } from "@/components/shared/OpcoesCompra";
import { REVISAO_AVULSO_MESES } from "@/lib/planos";
import { mensagemDoErro } from "@/lib/api";
import { dataCurta, RETENCAO_FOTOS_MESES } from "@/lib/retencao";
import { concordar, itemMinusculo, perfilDe, rotuloNumerado } from "@/lib/modalidade";
import { origensDoTipo } from "@/lib/classificacao";
import { lerCroqui } from "@/lib/croqui";
import { avisoGeracaoPdf, contarFotos } from "@/lib/pdfProgresso";
import { ehAnexo, lerCapitulos, lerQuesitos, romano, verificarNorma } from "@/lib/pericial";
import {
  marcacoesProvisorias,
  TEXTO_LONGO_CARACTERES,
  textosDasRespostas,
  textosDoItem,
} from "@/lib/textoProvisorio";

/**
 * Cautelar: condição pré-existente marcada "Sim" precisa estar descrita em
 * alguma constatação — senão o laudo afirma algo que não documenta.
 */
const CONDICOES_CAUTELAR: { id: string; nome: string; termos: RegExp }[] = [
  { id: "existeFissuras", nome: "fissuras/trincas", termos: /fissur|trinc|rachad/i },
  { id: "existeInfiltracoes", nome: "infiltrações/umidade", termos: /umid|infiltr|mofo|bolor|goteira|mancha/i },
  { id: "existeRecalques", nome: "recalques/movimentações", termos: /recalque|desn[ií]vel|desaprumo|afundament|inclina|moviment/i },
  { id: "existeOxidacao", nome: "oxidação/corrosão", termos: /oxida|corros|ferrug/i },
  { id: "existeEflorescencia", nome: "eflorescências/manchas", termos: /efloresc|salitre|mancha/i },
];

export default function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const api = useApi();
  const [laudo, setLaudo] = useState<LaudoDB | null>(null);
  // Plano só é afirmado depois de confirmado (nova tentativa em usePerfil).
  const { perfil } = usePerfil<{ plano: Plano; formacao?: string | null; oferta?: OfertaConta }>();
  const plano = perfil?.plano ?? null;
  const [liberando, setLiberando] = useState(false);
  const [gerando, setGerando] = useState(false);
  /** Aviso de geração demorada (muitas fotos), visível enquanto gera. */
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [problemas, setProblemas] = useState<string[]>([]);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    const carregar = () =>
      api
        .get<LaudoDB>(`/api/laudos/${id}`)
        .then(setLaudo)
        .catch(() => toast.error("Não foi possível carregar o laudo."));
    carregar();
    // Volta do checkout: a compra confirmada libera este laudo.
    window.addEventListener("vistorin:perfil-atualizado", carregar);
    return () => window.removeEventListener("vistorin:perfil-atualizado", carregar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  /** Usa 1 crédito da conta neste laudo (teste → avulso, ou aguardando). */
  async function liberarComCredito() {
    if (liberando) return;
    setLiberando(true);
    try {
      const r = await api.post<{ acesso: AcessoLaudo }>(`/api/laudos/${id}/liberar`, {});
      setLaudo((l) => (l ? { ...l, acesso: r.acesso } : l));
      setPdfUrl(null);
      avisarPerfilAtualizado();
      evento("laudo_desbloqueado", { tipo_laudo: laudo?.tipo ?? "" });
      toast.success("Laudo liberado. Agora você pode emitir o PDF.");
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível usar o crédito agora.");
    } finally {
      setLiberando(false);
    }
  }

  async function confirmarClassificacao(ids: string[]) {
    if (!laudo) return;
    const atualizadas = (laudo.observacoes ?? []).map((o) =>
      ids.includes(o.id) ? { ...o, criticidadeOrigem: "perito" as const } : o,
    );
    setConfirmando(true);
    try {
      await api.put(`/api/laudos/${id}`, { observacoes: atualizadas });
      setLaudo({ ...laudo, observacoes: atualizadas });
      setProblemas([]);
      toast.success(ids.length > 1 ? "Classificações confirmadas." : "Classificação confirmada.");
    } catch {
      toast.error("Não foi possível registrar a confirmação.");
    } finally {
      setConfirmando(false);
    }
  }

  async function gerar(revisar = false) {
    if (!laudo?.observacoes?.length) {
      toast.error("Adicione pelo menos uma observação antes de gerar o PDF.");
      return;
    }
    if (gerando) return;
    setGerando(true);
    setProblemas([]);
    // Laudo já emitido sem revisão: o PDF guardado volta na hora.
    setAviso(!laudo.emitido || revisar ? avisoGeracaoPdf(contarFotos(laudo.observacoes)) : null);
    try {
      const blob = await api.postBlob("/api/pdf/gerar", { laudoId: id, revisar });
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
      baixar(url);
      if (laudo.acesso?.previa && !laudo.emitido) {
        toast.success("Prévia gerada. Para emitir o laudo, desbloqueie-o abaixo.");
        evento("previa_gerada", { tipo_laudo: laudo.tipo });
      } else if (revisar) {
        // A revisão muda o número do documento; recarrega para refletir.
        api.get<LaudoDB>(`/api/laudos/${id}`).then(setLaudo).catch(() => {});
        toast.success("Revisão emitida.");
      } else {
        toast.success("PDF gerado.");
        evento("laudo_gerado", { tipo_laudo: laudo?.tipo ?? "", plano: plano ?? "" });
      }
    } catch (err) {
      // 422 = guard de consistência: mostra o que precisa ser corrigido.
      const lista = problemasDoErro(err);
      if (lista.length) {
        setProblemas(lista.map((p) => p.mensagem));
        toast.error("O laudo precisa de ajustes antes de exportar.");
      } else {
        toast.error(mensagemDoErro(err) ?? "Falha ao gerar o PDF.");
      }
    } finally {
      setGerando(false);
      setAviso(null);
    }
  }

  function baixar(url: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${laudo?.numeroLaudo || "laudo"}${laudo?.acesso?.previa && !laudo.emitido ? "-PREVIA" : ""}.pdf`;
    a.click();
  }

  if (!laudo) return <p className="text-muted-foreground">Carregando…</p>;

  const template = getTemplate(ENUM_PARA_TIPO[laudo.tipo]);
  const todosItens = laudo.observacoes ?? [];
  // Laudo pericial: anexos fotográficos não são fichas (sem classificação nem
  // redação) — as verificações de item valem só para as ocorrências.
  const pericial = laudo.tipo === "LAUDO_PERICIAL";
  const observacoes = pericial ? todosItens.filter((o) => !ehAnexo(o)) : todosItens;
  const anexosFoto = pericial ? todosItens.filter(ehAnexo) : [];
  const capitulosPericial = pericial ? lerCapitulos(laudo.respostasTemplate) : [];
  const quesitosSemResposta = pericial
    ? lerQuesitos(laudo.respostasTemplate).filter((q) => q.quesito.trim() && !q.resposta.trim()).length
    : 0;
  // Oferta de 12/2026: o que este laudo permite (lib/acesso.ts no backend).
  const acesso = laudo.acesso ?? null;
  const previa = Boolean(acesso?.previa) && !laudo.emitido;
  /** Sem acesso para emitir: aguardando liberação ou prazo de revisão vencido. */
  const semEmissao = Boolean(acesso) && !acesso!.emitir && !acesso!.previa;
  const revisaoVencida = semEmissao && acesso?.fonte === "AVULSO";
  const creditos = perfil?.oferta?.creditos.disponiveis ?? 0;
  // Marca d'água: só nos laudos do antigo Gratuito (criados antes da oferta).
  const comMarcaDagua = acesso ? acesso.fonte === "LEGADO" : plano === "GRATUITO";
  // Grau de risco só bloqueia onde a modalidade o exige (lib/modalidade.ts).
  const perfilTipo = perfilDe(ENUM_PARA_TIPO[laudo.tipo]);
  // Inspeção predial (IBAPE 2025): o mesmo valor sai como "Prioridade 1/2/3".
  const porPrioridade = perfilTipo.escalaRisco === "prioridade";
  const rotuloEscala = (c: string) => {
    const info = CRIT_INFO[c as Criticidade];
    if (info) return porPrioridade ? `Prioridade ${info.patamar}` : info.label;
    return infoCriticidade(c)?.label ?? c;
  };
  const faltandoCriticidade = perfilTipo.grauRisco === "obrigatorio" ? semCriticidade(observacoes) : [];
  const aConfirmar = pendentesDeConfirmacao(observacoes);
  // Classificação quanto à origem e à natureza: obrigatória na inspeção predial
  // (IBAPE 2025) e nas patologias (NBR 13752:2024). Laudo emitido não é revalidado.
  const tipoSlug = ENUM_PARA_TIPO[laudo.tipo];
  const origensValidas = origensDoTipo(tipoSlug) as string[];
  const semClassificacao = laudo.emitido
    ? []
    : observacoes.filter(
        (o) =>
          (o.texto?.trim() || o.textoEnriquecido?.trim()) &&
          ((perfilTipo.classificaOrigem && !origensValidas.includes(o.origem ?? "")) ||
            (perfilTipo.classificaNatureza && !o.natureza)),
      );
  // Marcações para completar ("[preencher]", "[data]"): o servidor não emite
  // com elas; aqui o perito vê onde estão antes de clicar. No pericial, o
  // aviso aponta o capítulo ou o quesito (mesmos rótulos do servidor).
  const respostasPericial = (laudo.respostasTemplate ?? {}) as Record<string, unknown>;
  const { capitulos: _capitulos, quesitos: _quesitos, ...dadosSemCapitulos } = respostasPericial;
  const porParte = new Map<string, number>();
  const marcacoesPericial = pericial
    ? [
        ...lerCapitulos(respostasPericial).map((c) => ({ onde: `Capítulo “${c.titulo}”`, achados: marcacoesProvisorias([c.titulo, c.texto]) })),
        // Numeração por parte, como no PDF: só quesitos com texto contam.
        ...lerQuesitos(respostasPericial)
          .filter((q) => q.quesito.trim())
          .map((q) => {
            const parte = q.parte.trim();
            const n = (porParte.get(parte) ?? 0) + 1;
            porParte.set(parte, n);
            return { onde: `Quesito ${n}${parte ? ` (${parte})` : ""}`, achados: marcacoesProvisorias([q.parte, q.quesito, q.resposta]) };
          }),
      ]
    : [];
  const marcacoes = laudo.emitido
    ? []
    : [
        ...observacoes.map((o, i) => ({ onde: rotuloNumerado(perfilTipo, i), achados: marcacoesProvisorias(textosDoItem(o)) })),
        ...anexosFoto.map((o, i) => ({ onde: `Anexo ${romano(i + 1)}`, achados: marcacoesProvisorias(textosDoItem(o)) })),
        { onde: "Conclusão", achados: marcacoesProvisorias([laudo.conteudoGerado?.conclusao]) },
        ...marcacoesPericial,
        { onde: "Dados do laudo", achados: marcacoesProvisorias(textosDasRespostas(pericial ? dadosSemCapitulos : laudo.respostasTemplate)) },
      ].filter((m) => m.achados.length);
  // A prévia não é emissão: sai mesmo com pendências (o servidor não valida).
  const bloqueado =
    !previa && (faltandoCriticidade.length > 0 ||
    aConfirmar.length > 0 ||
    semClassificacao.length > 0 ||
    marcacoes.length > 0 ||
    (!laudo.emitido && quesitosSemResposta > 0));

  // Inspeção predial (IBAPE 2025): etapas obrigatórias da norma que ficaram em
  // branco. Não bloqueia — o inspetor pode não ter tido acesso —, mas avisa.
  const r = (laudo.respostasTemplate ?? {}) as Record<string, unknown>;
  const preenchido = (id: string) =>
    Array.isArray(r[id]) ? (r[id] as unknown[]).length > 0 : Boolean(String(r[id] ?? "").trim());
  const etapasIbapeEmBranco =
    !laudo.emitido && tipoSlug === "inspecao-predial"
      ? [
          ...(["manutProgramaSistemas", "manutProgramaEquipamentos", "manutExecucao", "manutAtualizacao", "manutAcesso", "manutSeguranca", "manutNbr5674", "manutencaoObservacoes"].some(preenchido)
            ? []
            : ["avaliação da manutenção (5.7)"]),
          ...(preenchido("usoSistemas") || preenchido("usoObservacoes") ? [] : ["avaliação do uso (5.8)"]),
          ...(preenchido("documentosSolicitados") ? [] : ["documentos solicitados (5.2)"]),
          ...(preenchido("responsavelLegal") ? [] : ["responsável legal pela edificação (5.9-a)"]),
        ]
      : [];

  // Fotos com data diferente da vistoria: não bloqueia (a foto pode ser de uma
  // visita anterior), mas a data sai na legenda e o perito precisa saber.
  const diaVistoria = String(laudo.dataVistoria).slice(0, 10);
  const fotosForaDaData = observacoes.flatMap((o) =>
    [o.dataFoto, ...(o.imagens ?? []).map((im) => im.data)].filter(
      (d): d is string => Boolean(d) && d!.slice(0, 10) !== diaVistoria,
    ),
  ).length;
  const semConclusao = pericial
    ? !capitulosPericial.some((c) => c.chave === "conclusao" && c.texto.trim())
    : !laudo.conteudoGerado?.conclusao?.trim();
  const textoCru = observacoes.filter((o) => o.texto?.trim() && !o.textoEnriquecido?.trim());
  // Itens sem nenhuma foto: o registro fotográfico é a prova do estado
  // constatado (e item mínimo na cautelar e na inspeção predial).
  const semFoto = laudo.emitido
    ? []
    : observacoes.filter(
        (o) => (o.texto?.trim() || o.textoEnriquecido?.trim()) && !o.imagemUrl && !(o.imagens ?? []).length,
      );
  const textoDosItens = observacoes
    .map((o) => [o.titulo, o.texto, o.textoEnriquecido, o.ambiente].filter(Boolean).join(" "))
    .join(" ");
  const condicoesSemItem =
    !laudo.emitido && tipoSlug === "vistoria-cautelar"
      ? CONDICOES_CAUTELAR.filter(
          (c) => /^sim/i.test(String(r[c.id] ?? "").trim()) && !c.termos.test(textoDosItens),
        ).map((c) => c.nome)
      : [];
  const croqui = lerCroqui(r.croqui);
  const croquiIncompleto = !laudo.emitido && tipoSlug === "vistoria-cautelar" && !(croqui?.v && croqui?.o);
  const semArt = !laudo.emitido && !laudo.conteudoGerado?.artRrt?.trim();
  const fotosRemovidasEm = laudo.emitido?.fotosRemovidasEm ?? null;
  const fotosGuardadasAte = laudo.emitido?.fotosGuardadasAte ?? null;

  // Item que virou "documento inteiro": não bloqueia, mas fica difícil de ler.
  const textosLongos = laudo.emitido
    ? []
    : observacoes
        .map((o, i) => ({ i, n: (o.textoEnriquecido || o.texto || "").length }))
        .filter((x) => x.n > TEXTO_LONGO_CARACTERES);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={`/laudo/${id}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-aco-900"
      >
        <ChevronLeft className="h-4 w-4" />
        Voltar ao laudo
      </Link>

      <div>
        <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-aco-900">
          {previa ? "Prévia do laudo" : "Gerar PDF"}
        </h1>
        <p className="text-muted-foreground">
          {previa
            ? "Este é o seu laudo de teste: baixe a prévia completa, com a marca PRÉVIA. Para emitir, desbloqueie este mesmo laudo."
            : "Revise o resumo antes de gerar o documento final."}
        </p>
      </div>

      {/* Desbloqueio: laudo de teste, laudo do antigo Gratuito ou aguardando
          liberação. O crédito libera ESTE laudo, sem refazer nada. */}
      {acesso?.podeLiberar && !revisaoVencida && (
        <div className="space-y-3 border-l-4 border-l-aco bg-aco-100 px-4 py-4 text-sm text-aco-900">
          <p className="font-medium">
            {acesso.fonte === "TESTE"
              ? "Gostou do resultado? Desbloqueie e emita este laudo."
              : acesso.fonte === "LEGADO"
                ? "Emitir sem a marca d'água: use um crédito neste laudo."
                : "Este laudo aguarda liberação para emitir."}
          </p>
          <p>
            Com um crédito, este laudo ganha todos os recursos do Perito: PDF sem marca d&apos;água,
            exportação em DOCX e revisões por {REVISAO_AVULSO_MESES} meses depois da emissão. Ou assine
            o Perito para laudos ilimitados.
          </p>
          {creditos > 0 ? (
            <Button variant="accent" onClick={liberarComCredito} disabled={liberando}>
              {liberando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Usar 1 crédito neste laudo ({creditos} {creditos === 1 ? "disponível" : "disponíveis"})
            </Button>
          ) : (
            <OpcoesCompra oferta={perfil?.oferta} laudoId={laudo.id} />
          )}
        </div>
      )}
      {acesso?.fonte === "AVULSO" && acesso.revisarAte && !revisaoVencida && (
        <p className="text-xs text-cinza-600">
          Laudo avulso: revisões até {new Date(acesso.revisarAte).toLocaleDateString("pt-BR")}. O
          endereço do imóvel não pode mais ser alterado.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span>{template?.icone}</span>
            {template?.nome ?? laudo.tipo}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Linha k="Número" v={laudo.numeroLaudo || "—"} />
          <Linha k="Solicitante" v={laudo.cliente} />
          <Linha k="Data da vistoria" v={formatarDataVistoria(laudo.dataVistoria)} />
          <Linha k={perfilTipo.rotuloItemPlural} v={String(observacoes.length)} />
          {observacoes.some((o) => o.criticidade) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {observacoes.map(
                (o, i) =>
                  o.criticidade && (
                    <Badge key={o.id ?? i} variant="outline">
                      {rotuloNumerado(perfilTipo, i)}: {rotuloEscala(o.criticidade)}
                    </Badge>
                  ),
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Laudo já emitido: o download entrega o documento congelado. Sem este
          aviso, o perito edita, baixa de novo e recebe o antigo sem entender. */}
      {laudo.emitido && (
        <div
          className={`rounded-md border p-4 ${
            laudo.emitido.divergeDoAtual
              ? "border-amber-300 bg-amber-50"
              : "border-fio bg-superficie"
          }`}
        >
          <p className="flex items-center gap-2 font-medium text-tinta">
            <FileCheck2 className="h-4 w-4 shrink-0" />
            Laudo emitido em{" "}
            {new Date(laudo.emitido.emitidoEm).toLocaleDateString("pt-BR")} como{" "}
            {laudo.emitido.numeroExibido}
          </p>
          {fotosRemovidasEm ? (
            <p className="mt-1 text-sm text-cinza-700">
              O download entrega exatamente o documento emitido, com as fotos. As fotos originais
              foram removidas em {dataCurta(fotosRemovidasEm)}, {RETENCAO_FOTOS_MESES} meses após a
              emissão, por isso não é mais possível emitir revisão deste laudo.
            </p>
          ) : laudo.emitido.divergeDoAtual ? (
            <>
              <p className="mt-1 text-sm text-amber-900/90">
                Você alterou o laudo depois de emitir. O download continua entregando o documento
                emitido — é ele que está com o cliente. Para incorporar as alterações, emita uma
                revisão: ela recebe número próprio e a versão anterior fica preservada.
              </p>
              {revisaoVencida ? (
                <p className="mt-3 text-sm font-medium text-amber-900">
                  O prazo de revisões deste laudo avulso terminou em{" "}
                  {acesso?.revisarAte ? new Date(acesso.revisarAte).toLocaleDateString("pt-BR") : "—"}. O
                  PDF emitido continua disponível para download.
                </p>
              ) : semEmissao ? (
                <p className="mt-3 text-sm font-medium text-amber-900">
                  Para emitir uma revisão, libere o laudo com um crédito ou assine o Perito.
                </p>
              ) : (
              <Button
                variant="accent"
                size="sm"
                className="mt-3"
                onClick={() => gerar(true)}
                disabled={gerando || bloqueado}
              >
                {gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />}
                Emitir revisão {laudo.emitido.revisao + 1}
              </Button>
              )}
            </>
          ) : (
            <p className="mt-1 text-sm text-cinza-700">
              O download entrega exatamente o documento emitido.
            </p>
          )}
          {!fotosRemovidasEm && fotosGuardadasAte && (
            <p className="mt-2 text-xs text-cinza-600">
              Fotos originais guardadas até {dataCurta(fotosGuardadasAte)} para revisões. Depois
              disso elas são apagadas; o PDF emitido continua disponível, com as fotos.
            </p>
          )}
        </div>
      )}

      {/* Anomalias sem classificação — bloqueiam o export */}
      {faltandoCriticidade.length > 0 && (
        <div className="rounded-md border border-destructive/40 bg-red-50 p-4">
          <p className="flex items-center gap-2 font-medium text-red-900">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {porPrioridade ? "Prioridade pendente" : "Classificação de risco pendente"}
          </p>
          <p className="mt-1 text-sm text-red-900/80">
            {faltandoCriticidade.length === 1
              ? `${concordar(perfilTipo, "Uma", "Um")} ${itemMinusculo(perfilTipo)} está sem ${porPrioridade ? "prioridade definida" : "grau de risco definido"}.`
              : `${faltandoCriticidade.length} ${itemMinusculo(perfilTipo, true)} estão sem ${porPrioridade ? "prioridade definida" : "grau de risco definido"}.`}{" "}
            {porPrioridade ? "Definir a prioridade" : "Classificar o risco"} é ato do responsável
            técnico — o laudo não pode ser emitido sem isso.
          </p>
          <ul className="mt-2 space-y-1 text-sm text-red-900/80">
            {faltandoCriticidade.map((o) => (
              <li key={o.id}>
                • {rotuloNumerado(perfilTipo, observacoes.indexOf(o))} —{" "}
                {(o.textoEnriquecido || o.texto || "").slice(0, 60)}…
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" size="sm" className="mt-3">
            {/* Abre direto na etapa de anomalias, rolando até a primeira
                pendente — antes caía na etapa 1 e a pessoa tinha de procurar. */}
            <Link href={`/laudo/${id}/editar?etapa=3&anomalia=${faltandoCriticidade[0].id}`}>
              Classificar agora
            </Link>
          </Button>
        </div>
      )}

      {semClassificacao.length > 0 && (
        <div className="rounded-md border border-destructive/40 bg-red-50 p-4">
          <p className="flex items-center gap-2 font-medium text-red-900">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Classificação {perfilTipo.classificaNatureza ? "de origem e natureza" : "de origem"} pendente
          </p>
          <p className="mt-1 text-sm text-red-900/80">
            {perfilTipo.classificaNatureza
              ? "A NBR 13752:2024 exige classificar cada ocorrência quanto à origem e à natureza."
              : "A Norma de Inspeção Predial do IBAPE (2025) exige classificar cada irregularidade quanto à origem."}
          </p>
          <ul className="mt-2 space-y-1 text-sm text-red-900/80">
            {semClassificacao.map((o) => (
              <li key={o.id}>• {rotuloNumerado(perfilTipo, observacoes.indexOf(o))}</li>
            ))}
          </ul>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link href={`/laudo/${id}/editar?etapa=3&anomalia=${semClassificacao[0].id}`}>
              Classificar agora
            </Link>
          </Button>
        </div>
      )}

      {/* Confirmação ativa das sugestões da IA */}
      {aConfirmar.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-amber-900">
              {porPrioridade ? "Confirme a prioridade" : "Confirme a classificação de risco"}
            </p>
            <Button
              variant="accent"
              size="sm"
              disabled={confirmando}
              onClick={() => confirmarClassificacao(aConfirmar.map((o) => o.id))}
            >
              Confirmar todas ({aConfirmar.length})
            </Button>
          </div>
          <p className="mt-1 text-sm text-amber-900/80">
            {porPrioridade
              ? "Estas prioridades foram sugeridas pela IA."
              : "Estes graus de risco foram sugeridos pela IA."}{" "}
            A decisão é sua e fica registrada no laudo que você assina.
          </p>
          <ul className="mt-3 space-y-2">
            {aConfirmar.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-amber-200 bg-white px-3 py-2 text-sm"
              >
                <span className="min-w-0 flex-1">
                  <span className="font-medium text-tinta">
                    {rotuloNumerado(perfilTipo, observacoes.indexOf(o))}
                  </span>{" "}
                  <span className="text-cinza-700">
                    — {(o.textoEnriquecido || o.texto || "").slice(0, 55)}…
                  </span>
                </span>
                {o.criticidade && CRIT_INFO[o.criticidade] && (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-medium",
                      CRIT_INFO[o.criticidade].classe,
                    )}
                  >
                    {rotuloEscala(o.criticidade)}
                  </span>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={confirmando}
                  onClick={() => confirmarClassificacao([o.id])}
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirmo
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Problemas devolvidos pelo guard no momento do export */}
      {problemas.length > 0 && (
        <div className="rounded-md border border-destructive/40 bg-red-50 p-4 text-sm text-red-900">
          <p className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Ajustes necessários antes de exportar
          </p>
          <ul className="mt-2 space-y-1">
            {problemas.map((p, i) => (
              <li key={i}>• {p}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Avisos que não bloqueiam: o laudo pode sair assim, mas a pessoa
          precisa saber antes de assinar. Laudo já emitido não repete o aviso. */}
      {!laudo.emitido && (semConclusao || textoCru.length > 0) && (
        <div className="space-y-2 rounded-md border border-fio bg-superficie p-4 text-sm text-tinta">
          <p className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
            Antes de gerar, confira
          </p>
          {semConclusao && (
            <p className="text-cinza-700">
              • O laudo será emitido <strong>sem conclusão</strong>. A conclusão é a parte mais lida
              pelo solicitante — você pode escrevê-la na etapa de{" "}
              {pericial ? "perícia e capítulos" : itemMinusculo(perfilTipo, true)}.
            </p>
          )}
          {textoCru.length > 0 && (
            <p className="text-cinza-700">
              • {textoCru.length === 1
                ? `${concordar(perfilTipo, "A", "O")} ${itemMinusculo(perfilTipo)}`
                : `${concordar(perfilTipo, "As", "Os")} ${itemMinusculo(perfilTipo, true)}`}{" "}
              {textoCru.map((o) => String(observacoes.indexOf(o) + 1).padStart(2, "0")).join(", ")}{" "}
              {textoCru.length === 1 ? "vai" : "vão"} para o laudo com o texto exatamente como foi
              digitado, sem redação técnica.
            </p>
          )}
          <Button asChild variant="outline" size="sm">
            <Link href={`/laudo/${id}/editar?etapa=3`}>Revisar {itemMinusculo(perfilTipo, true)}</Link>
          </Button>
        </div>
      )}

      {/* A NBR 13752:2024 pede nome, graduação e registro de quem assina. Sem a
          formação no perfil o laudo sai sem ela — aviso antes de emitir. */}
      {!laudo.emitido && perfil && !perfil.formacao?.trim() && (
        <div className="rounded-md border border-fio bg-superficie p-4 text-sm text-tinta">
          Sua formação (ex.: Engenheiro Civil) não está no perfil. A ABNT NBR 13752 pede nome,
          graduação e registro de quem assina o laudo.{" "}
          <Link href="/configuracoes" className="font-medium underline">
            Informar em Configurações
          </Link>
        </div>
      )}

      {pericial && !laudo.emitido && (
        <VerificacaoNorma
          itens={verificarNorma({ respostas: laudo.respostasTemplate, observacoes: todosItens })}
          quesitosSemResposta={quesitosSemResposta}
          editar={`/laudo/${id}/editar?etapa=2`}
        />
      )}

      {marcacoes.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-1.5 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Há marcações para completar no laudo
          </p>
          <ul className="mt-1.5 space-y-0.5">
            {marcacoes.map((m) => (
              <li key={m.onde}>
                • {m.onde}: {m.achados.slice(0, 4).join(", ")}
              </li>
            ))}
          </ul>
          <p className="mt-1.5">
            Complete ou apague antes de emitir: elas sairiam no documento assinado.{" "}
            <Link href={`/laudo/${id}/editar`} className="font-medium underline">
              Editar o laudo
            </Link>
          </p>
        </div>
      )}

      {textosLongos.length > 0 && (
        <div className="rounded-md border border-fio bg-superficie p-4 text-sm text-tinta">
          <p className="font-medium">Texto muito longo num só {itemMinusculo(perfilTipo)}</p>
          <p className="mt-1 text-cinza-700">
            {textosLongos
              .map((x) => `${rotuloNumerado(perfilTipo, x.i)} (${Math.round(x.n / 1000)} mil caracteres)`)
              .join(", ")}
            . Um texto com capítulos próprios fica mais legível dividido em{" "}
            {itemMinusculo(perfilTipo, true)}, um por assunto, cada um com as suas fotos. Títulos
            numerados, listas e tabelas coladas do Word saem formatados no PDF.
          </p>
        </div>
      )}

      {etapasIbapeEmBranco.length > 0 && (
        <div className="rounded-md border border-fio bg-superficie p-4 text-sm text-tinta">
          <p className="font-medium">Itens da Norma de Inspeção Predial do IBAPE (2025) em branco</p>
          <p className="mt-1 text-cinza-700">
            {etapasIbapeEmBranco.join("; ")}. O laudo pode sair assim, mas a norma pede esses
            itens.{" "}
            <Link href={`/laudo/${id}/editar?etapa=2`} className="font-medium underline">
              Preencher
            </Link>
          </p>
        </div>
      )}

      {(semFoto.length > 0 || condicoesSemItem.length > 0 || croquiIncompleto || semArt) && (
        <div className="space-y-1.5 rounded-md border border-fio bg-superficie p-4 text-sm text-tinta">
          <p className="font-medium">Confira também</p>
          {semFoto.length > 0 && (
            <p className="text-cinza-700">
              • {semFoto.length === 1
                ? `${rotuloNumerado(perfilTipo, observacoes.indexOf(semFoto[0]))} está sem foto.`
                : `${semFoto.length} ${itemMinusculo(perfilTipo, true)} estão sem foto.`}{" "}
              A foto é a prova do estado constatado — sem ela, o laudo só tem a descrição.
            </p>
          )}
          {condicoesSemItem.length > 0 && (
            <p className="text-cinza-700">
              • Nas condições pré-existentes você marcou {condicoesSemItem.join(", ")}, mas nenhuma
              constatação parece descrevê-{condicoesSemItem.length === 1 ? "la" : "las"}. Registre
              local, extensão e foto de cada uma.
            </p>
          )}
          {croquiIncompleto && (
            <p className="text-cinza-700">
              • O croqui não está montado com o imóvel (V) e a obra (O). Sem ele, o mapa usa a posição
              aproximada dos endereços.{" "}
              <Link href={`/laudo/${id}/editar?etapa=2`} className="font-medium underline">
                Montar o croqui
              </Link>
            </p>
          )}
          {semArt && (
            <p className="text-cinza-700">
              • O laudo está sem o número da ART/RRT, que identifica a responsabilidade técnica pelo
              serviço. Informe na etapa de {itemMinusculo(perfilTipo, true)}, em Encerramento.
            </p>
          )}
        </div>
      )}

      {!laudo.emitido && fotosForaDaData > 0 && (
        <div className="rounded-md border border-fio bg-superficie p-4 text-sm text-tinta">
          {fotosForaDaData === 1 ? "1 foto tem" : `${fotosForaDaData} fotos têm`} data diferente da
          data da vistoria ({formatarDataVistoria(laudo.dataVistoria)}). A data de cada foto sai na
          legenda do laudo: confira se as fotos são desta vistoria.
        </div>
      )}

      {comMarcaDagua && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          ⚠️ Este laudo foi criado no antigo plano <strong>Gratuito</strong>: o PDF terá marca
          d&apos;água e não inclui o mapa de localização (o croqui da vistoria cautelar sai sempre).
          Para emitir sem a marca, use um crédito neste laudo ou{" "}
          <Link href="/planos" className="font-medium underline">
            assine o Perito
          </Link>
          .
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="accent"
          size="lg"
          onClick={() => gerar(false)}
          disabled={gerando || bloqueado || (semEmissao && !laudo.emitido)}
          title={
            bloqueado
              ? "Resolva as pendências indicadas acima"
              : semEmissao && !laudo.emitido
                ? "Este laudo aguarda liberação"
                : undefined
          }
          className="flex-1"
        >
          {gerando ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Gerando seu laudo…
            </>
          ) : (
            <>
              <FileText className="h-5 w-5" />
              {previa ? "Baixar prévia" : laudo.emitido ? "Baixar PDF emitido" : "Gerar PDF"}
            </>
          )}
        </Button>
        {pdfUrl && (
          <Button variant="outline" size="lg" onClick={() => baixar(pdfUrl)} disabled={gerando}>
            <Download className="h-5 w-5" />
            Baixar novamente
          </Button>
        )}
      </div>

      {gerando && aviso && (
        <p role="status" className="flex items-start gap-2 border border-fio bg-white px-4 py-3 text-sm text-cinza-800">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-aco-800" />
          {aviso}
        </p>
      )}

      {/* Antes da primeira emissão: o que acontece com o documento e as fotos. */}
      {!laudo.emitido && !previa && (
        <p className="text-xs leading-relaxed text-cinza-600">
          Ao gerar, o PDF fica guardado na sua conta e pode ser baixado de novo quando quiser,
          sempre igual. As fotos originais ficam guardadas por {RETENCAO_FOTOS_MESES} meses após a
          emissão, para eventuais revisões, e depois são apagadas. O PDF continua com elas.
        </p>
      )}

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

/**
 * Laudo pericial: itens mínimos da NBR 13752:2024 (7.3.3.4.8) e do CPC (art.
 * 473). Só o quesito sem resposta bloqueia; o resto orienta.
 */
function VerificacaoNorma({
  itens,
  quesitosSemResposta,
  editar,
}: {
  itens: ReturnType<typeof verificarNorma>;
  quesitosSemResposta: number;
  editar: string;
}) {
  const faltam = itens.filter((i) => !i.ok).length;
  return (
    <div className="rounded-md border border-fio bg-white p-4 text-sm text-tinta">
      <p className="font-medium">
        Itens mínimos do laudo pericial (NBR 13752:2024, 7.3.3.4.8; CPC, art. 473)
        {faltam ? ` — ${faltam} ${faltam === 1 ? "pendente" : "pendentes"}` : " — completo"}
      </p>
      <ul className="mt-2 space-y-1">
        {itens.map((i) => (
          <li key={i.rotulo} className="flex items-start gap-2">
            {i.ok ? (
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-estado-gerado" strokeWidth={3} />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            )}
            <span className={cn(!i.ok && "font-medium")}>
              {i.rotulo} <span className="text-cinza-600">({i.fonte})</span>
              {i.automatico && <span className="text-cinza-600"> · preenchido pelo Vistorin</span>}
              {i.dica && <span className="block text-[13px] font-normal text-cinza-600">{i.dica}</span>}
            </span>
          </li>
        ))}
      </ul>
      {quesitosSemResposta > 0 && (
        <p className="mt-2 font-medium text-estado-erro">
          {quesitosSemResposta === 1 ? "1 quesito está" : `${quesitosSemResposta} quesitos estão`} sem resposta: o laudo
          não é emitido assim.
        </p>
      )}
      {faltam > 0 && (
        <Link href={editar} className="mt-2 inline-block font-medium underline">
          Completar os capítulos
        </Link>
      )}
    </div>
  );
}

function Linha({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-fio pb-2 last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium text-foreground">{v}</span>
    </div>
  );
}
