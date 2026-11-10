"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  HelpCircle,
  ImagePlus,
  Loader2,
  RefreshCw,
  ScanEye,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import Image from "next/image";
import type { Criticidade, ObservacaoItem, Plano, TipoLaudo } from "@/types/laudo";
import { cn } from "@/lib/utils";
import {
  CRITICIDADES,
  CRIT_INFO,
  PRIORIDADE_CRITERIO,
  EXTENSOES,
  PRAZO_PADRAO,
  SISTEMAS,
  infoCriticidade,
} from "@/lib/criticidade";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AutoTextarea } from "@/components/ui/auto-textarea";
import { LinkPlanos, SeloPlano, temPlano } from "@/components/shared/PlanoGate";
import { perfilDe, rotuloNumerado } from "@/lib/modalidade";
import {
  NATUREZA_INFO,
  NATUREZAS,
  ORIGEM_INFO,
  origensDoTipo,
  type Natureza,
  type Origem,
} from "@/lib/classificacao";

export interface ObservacaoCardProps {
  observacao: ObservacaoItem;
  index: number;
  plano: Plano;
  tipoLaudo: TipoLaudo;
  onUpdate: (id: string, dados: Partial<ObservacaoItem>) => void;
  onRemove: (id: string) => void;
  onEnriquecer: (id: string, esclarecimentos?: string) => Promise<void>;
  onUploadFoto: (id: string, files: File[]) => Promise<void>;
  /** `indiceFoto` diz qual legenda gerar quando há mais de uma foto. */
  onGerarLegenda: (id: string, indiceFoto: number) => Promise<void>;
  onRemoverFoto: (id: string, indiceFoto: number) => void;
  /** Análise da foto que preenche a ficha inteira (plano Perito). */
  onAnalisarImagem: (id: string, indiceFoto: number) => Promise<void>;
  /** Redações automáticas já usadas neste laudo, e o teto do plano. */
  redacoesUsadas: number;
  cotaRedacao: number;
}


export function ObservacaoCard({
  observacao,
  index,
  plano,
  tipoLaudo,
  onUpdate,
  onRemove,
  onEnriquecer,
  onUploadFoto,
  onGerarLegenda,
  onRemoverFoto,
  onAnalisarImagem,
  redacoesUsadas,
  cotaRedacao,
}: ObservacaoCardProps) {
  const [enriquecendo, setEnriquecendo] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [gerandoLegenda, setGerandoLegenda] = useState(false);
  const [analisando, setAnalisando] = useState(false);
  const [escritaManual, setEscritaManual] = useState(false);
  const [esclarecimentos, setEsclarecimentos] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Os blocos aparecem depois do enriquecimento — ou quando o perito opta por
  // escrever à mão. Nunca vazios por padrão: num laudo com 8 anomalias isso
  // seriam 32 caixas em branco na tela.
  const temResultado = Boolean(observacao.textoEnriquecido) || escritaManual;

  // O que este tipo de laudo pode conter (lib/modalidade.ts).
  const perfil = perfilDe(tipoLaudo);
  // Texto de análise escrito antes da regra por modalidade: fica guardado, mas
  // não vai para o PDF. Sem avisar, o perito acharia que sumiu.
  const analiseGuardada =
    !perfil.analiseCausal &&
    Boolean(observacao.diagnostico?.trim() || observacao.causa?.trim() || observacao.recomendacao?.trim());

  const contexto = [observacao.sistema, observacao.ambiente].filter(Boolean).join(" · ");
  // Tolerante à escala anterior: laudo antigo não pode quebrar a tela.
  const infoBase = infoCriticidade(observacao.criticidade);
  // Inspeção predial: o mesmo valor, apresentado como patamar de prioridade
  // (IBAPE 2025). Patologias e constatação seguem com grau de risco.
  const porPrioridade = perfilDe(tipoLaudo).escalaRisco === "prioridade";
  const rotuloEscala = (c: Criticidade) =>
    porPrioridade ? `Prioridade ${CRIT_INFO[c].patamar}` : CRIT_INFO[c].label;
  const info =
    infoBase && observacao.criticidade && CRIT_INFO[observacao.criticidade]
      ? { ...infoBase, label: rotuloEscala(observacao.criticidade) }
      : infoBase;

  // Lista unificada de fotos: a principal (campo antigo) mais as adicionais.
  // Manter `imagemUrl` preserva os laudos gravados antes das múltiplas fotos.
  const fotos = [
    ...(observacao.imagemUrl
      ? [{ url: observacao.imagemUrl, legenda: observacao.legenda, data: observacao.dataFoto }]
      : []),
    ...(observacao.imagens ?? []),
  ];

  /** Data e hora da foto: lida do arquivo da câmera ou informada pelo perito. */
  function atualizarData(indice: number, valor: string) {
    const data = valor ? `${valor.slice(0, 16)}:00` : undefined;
    if (indice === 0 && observacao.imagemUrl) return onUpdate(observacao.id, { dataFoto: data });
    const extras = [...(observacao.imagens ?? [])];
    const k = observacao.imagemUrl ? indice - 1 : indice;
    extras[k] = { ...extras[k], data };
    onUpdate(observacao.id, { imagens: extras });
  }

  function atualizarLegenda(indice: number, legenda: string) {
    if (indice === 0 && observacao.imagemUrl) return onUpdate(observacao.id, { legenda });
    const extras = [...(observacao.imagens ?? [])];
    const k = observacao.imagemUrl ? indice - 1 : indice;
    extras[k] = { ...extras[k], legenda };
    onUpdate(observacao.id, { imagens: extras });
  }

  const pendencias = observacao.informacoesFaltantes ?? [];
  // Só bloqueia quando a anomalia ainda NÃO tem redação: reenriquecer uma que
  // já passou não consome cota nova (mesma regra do backend).
  const semCotaRedacao =
    Number.isFinite(cotaRedacao) && redacoesUsadas >= cotaRedacao && !observacao.textoEnriquecido;

  async function executar(
    fn: () => Promise<void>,
    setLoading: (v: boolean) => void,
  ) {
    setLoading(true);
    try {
      await fn();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      id={`anomalia-${observacao.id}`}
      className="scroll-mt-24 space-y-4 rounded-md border border-fio border-l-[3px] border-l-accent bg-white p-5"
    >
      {/* Cabeçalho identifica a anomalia: número + sistema + ambiente, com a
          criticidade visível em vez de enterrada no rodapé do bloco. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="font-display font-semibold text-tinta">
            {rotuloNumerado(perfil, index)}
            {observacao.titulo?.trim() && (
              <span className="font-normal"> — {observacao.titulo.trim()}</span>
            )}
            {contexto && (
              <span className="block text-xs font-normal text-cinza-700">{contexto}</span>
            )}
          </h3>
          {info && (
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", info.classe)}>
              {info.label}
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => onRemove(observacao.id)}
        >
          <Trash2 className="h-4 w-4" />
          Remover
        </Button>
      </div>

      {/* Título escrito pelo perito — vai para a ficha e para o quadro-resumo
          do laudo. Nunca gerado por IA. */}
      <div className="space-y-2">
        <Label htmlFor={`titulo-${observacao.id}`}>Título</Label>
        <Input
          id={`titulo-${observacao.id}`}
          value={observacao.titulo ?? ""}
          placeholder="Ex: Eflorescência no muro externo"
          onChange={(e) => onUpdate(observacao.id, { titulo: e.target.value || undefined })}
        />
        <p className="text-xs text-cinza-700">
          Aparece no cabeçalho da ficha e no Quadro-Resumo do laudo.
        </p>
      </div>

      <div className="space-y-2">
        <Label>O que foi observado?</Label>
        <AutoTextarea
          value={observacao.texto}
          placeholder="Ex: Fissura vertical de aproximadamente 1mm próxima à porta da sala, no canto superior do batente."
          onChange={(e) => onUpdate(observacao.id, { texto: e.target.value })}
        />
      </div>

      {/* Contexto estruturado — é o que mais melhora o texto da IA: sem
          ambiente e sistema ela não sabe se o "muro" é de divisa ou de arrimo
          e acaba escrevendo a alternativa dentro do laudo. Discreto porque é
          contexto, não a identificação da anomalia. */}
      <div className="grid gap-2 rounded-md bg-superficie/60 p-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-[11px] font-normal text-cinza-700">Ambiente / local</Label>
          <Input
            className="h-8 text-sm"
            value={observacao.ambiente ?? ""}
            placeholder="Ex: Suíte 2, Fachada oeste"
            onChange={(e) => onUpdate(observacao.id, { ambiente: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-normal text-cinza-700">Sistema</Label>
          <select
            value={observacao.sistema ?? ""}
            onChange={(e) => onUpdate(observacao.id, { sistema: e.target.value || undefined })}
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="">Selecione…</option>
            {SISTEMAS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-normal text-cinza-700">Extensão</Label>
          <select
            value={observacao.extensao ?? ""}
            onChange={(e) => onUpdate(observacao.id, { extensao: e.target.value || undefined })}
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="">—</option>
            {EXTENSOES.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) executar(() => onUploadFoto(observacao.id, files), setEnviandoFoto);
            e.target.value = "";
          }}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileRef.current?.click()}
          disabled={enviandoFoto}
        >
          {enviandoFoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {enviandoFoto ? "Enviando..." : fotos.length ? "Adicionar mais fotos" : "Adicionar foto"}
        </Button>
        <Button
          variant="accent"
          size="sm"
          onClick={() => executar(() => onEnriquecer(observacao.id), setEnriquecendo)}
          disabled={
            enriquecendo ||
            // No Perito a foto basta: a redação lê a imagem.
            (!observacao.texto.trim() && !(temPlano(plano, "PERITO") && fotos.length > 0)) ||
            semCotaRedacao
          }
          title={
            semCotaRedacao
              ? `Seu plano permite ${cotaRedacao} redações automáticas por laudo`
              : temPlano(plano, "PERITO") && fotos.length > 0
                ? "Redige lendo o texto e as fotos"
                : undefined
          }
        >
          {enriquecendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {enriquecendo ? "Redigindo..." : "Redigir com assistência"}
        </Button>

        {/* Análise da foto — exclusiva do Perito. Fica ao lado do enriquecer
            porque é a alternativa a ele: em vez de partir do texto, parte da
            imagem e preenche a ficha inteira. */}
        {fotos.length > 0 &&
          (temPlano(plano, "PERITO") ? (
            <Button
              variant="default"
              size="sm"
              onClick={() => executar(() => onAnalisarImagem(observacao.id, 0), setAnalisando)}
              disabled={analisando}
            >
              {analisando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanEye className="h-4 w-4" />}
              {analisando ? "Analisando a foto..." : "Preencher pela foto"}
            </Button>
          ) : (
            <LinkPlanos
              title="Disponível no plano Perito"
              className="inline-flex h-9 items-center gap-2 border border-estado-plano/50 bg-estado-plano/[0.08] px-3 font-display text-[13px] font-semibold tracking-[0.04em] text-aco-900 hover:bg-estado-plano/20"
            >
              <ScanEye className="h-4 w-4" strokeWidth={1.5} />
              Preencher pela foto
              <span className="font-display text-[10px] uppercase tracking-[0.12em] text-cinza-700">
                Perito
              </span>
            </LinkPlanos>
          ))}
      </div>

      {/* Cota de redação automática do plano (gratuito: 3 por laudo). */}
      {Number.isFinite(cotaRedacao) && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-cinza-700">
          {semCotaRedacao ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-estado-rascunho" />
              Você usou as {cotaRedacao} redações automáticas deste laudo. Continue escrevendo as
              demais manualmente — os campos seguem abertos.
            </>
          ) : (
            <>
              {redacoesUsadas} de {cotaRedacao} redações automáticas usadas neste laudo.
            </>
          )}
          <LinkPlanos className="font-display text-[11px] uppercase tracking-[0.12em] text-aco hover:text-aco-700">
            Obtenha mais com o plano Profissional →
          </LinkPlanos>
        </p>
      )}

      {/* Escape hatch discreto para quem não quer gastar crédito de IA. */}
      {!temResultado && (
        <button
          type="button"
          onClick={() => setEscritaManual(true)}
          className="text-xs text-cinza-700 underline underline-offset-2 hover:text-tinta"
        >
          escrever manualmente
        </button>
      )}

      {/* Fotos: a principal e as adicionais, cada uma com sua legenda. */}
      {fotos.map((foto, k) => (
        <div key={`${foto.url}-${k}`} className="flex gap-4">
          <div className="relative h-[120px] w-[120px] shrink-0 overflow-hidden rounded-md border border-fio">
            <Image
              src={foto.url}
              alt={`Foto ${k + 1} — ${rotuloNumerado(perfil, index)}`}
              fill
              sizes="120px"
              className="object-cover"
            />
            <button
              type="button"
              onClick={() => onRemoverFoto(observacao.id, k)}
              title="Remover foto"
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex-1 space-y-2">
            <Label className="text-xs">
              Legenda da foto {fotos.length > 1 ? `${k + 1} de ${fotos.length}` : ""}
            </Label>
            {/* AutoTextarea: a legenda técnica passa de uma linha e o Input
                escondia o resto do texto. */}
            <AutoTextarea
              value={foto.legenda ?? ""}
              placeholder="Legenda técnica da imagem"
              alturaMaxima={160}
              onChange={(e) => atualizarLegenda(k, e.target.value)}
            />
            {/* Data da foto: sai na legenda do laudo. Vem do arquivo da câmera
                (EXIF); print de tela e foto reenviada por aplicativo de
                mensagem costumam não ter — aí o perito informa, se souber. */}
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor={`data-${observacao.id}-${k}`} className="text-xs">
                Data e hora da foto
              </Label>
              <Input
                id={`data-${observacao.id}-${k}`}
                type="datetime-local"
                step={60}
                value={(foto.data ?? "").slice(0, 16)}
                onChange={(e) => atualizarData(k, e.target.value)}
                className="h-8 w-auto text-xs"
              />
              {!foto.data && (
                <span className="text-xs text-cinza-700">Não encontrada no arquivo. Informe, se souber.</span>
              )}
            </div>
            {/* Legenda automática a partir do Profissional. O campo acima
                continua aberto para escrever à mão em qualquer plano. */}
            {temPlano(plano, "PROFISSIONAL") ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => executar(() => onGerarLegenda(observacao.id, k), setGerandoLegenda)}
                disabled={gerandoLegenda || !observacao.texto.trim()}
                title={
                  observacao.texto.trim()
                    ? undefined
                    : "Escreva o que foi observado primeiro — sem isso a legenda sai genérica"
                }
              >
                {gerandoLegenda ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                {gerandoLegenda ? "Gerando..." : "Gerar legenda"}
              </Button>
            ) : (
              <SeloPlano planoNecessario="PROFISSIONAL" texto="Legenda automática · plano Profissional" />
            )}
          </div>
        </div>
      ))}

      {temResultado && (
        <div className="space-y-4 rounded-md border border-fio border-l-[3px] border-l-success bg-superficie p-4">
          <p className="flex items-center gap-1.5 font-tech text-xs font-semibold uppercase tracking-wider text-success">
            <Sparkles className="h-3.5 w-3.5" />
            Resultado técnico
          </p>

          {/* Degradação nunca é silenciosa: o modelo principal falhou e o
              texto veio de um modelo menor. */}
          {observacao.qualidadeDegradada && (
            <p className="flex items-start gap-1.5 rounded-sm border border-warning/40 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Gerado por um modelo alternativo porque o principal falhou. Revise este trecho com
              atenção extra.
            </p>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs">📝 Texto técnico</Label>
            <AutoTextarea
              value={observacao.textoEnriquecido ?? ""}
              onChange={(e) => onUpdate(observacao.id, { textoEnriquecido: e.target.value })}
            />
          </div>

          {/*
            Os campos abaixo ficam SEMPRE abertos para escrita, em qualquer
            plano. O que o plano define é se a redação vem pronta — daí o selo
            ao lado do rótulo, no lugar do bloqueio que existia antes.
            Bloquear o campo impedia o profissional de escrever o laudo dele.
          */}
          {perfil.analiseCausal && (
            <>
              <CampoTecnico
                rotulo="🔍 Diagnóstico"
                valor={observacao.diagnostico}
                placeholder="Diagnóstico técnico da manifestação"
                plano={plano}
                planoDaRedacao="PROFISSIONAL"
                onChange={(v) => onUpdate(observacao.id, { diagnostico: v })}
              />

              {/* Causa provável — o campo mais contestável de um laudo pericial.
                  Ordem igual à do PDF. */}
              <CampoTecnico
                rotulo={porPrioridade ? "🧪 Hipótese de causa" : "🧪 Causa provável"}
                valor={observacao.causa}
                placeholder="Hipótese da causa da manifestação"
                plano={plano}
                planoDaRedacao="PERITO"
                onChange={(v) => onUpdate(observacao.id, { causa: v })}
              />

              <CampoTecnico
                rotulo="🔧 Recomendação"
                valor={observacao.recomendacao}
                placeholder="Recomendação de intervenção ou monitoramento"
                plano={plano}
                planoDaRedacao="PROFISSIONAL"
                onChange={(v) => onUpdate(observacao.id, { recomendacao: v })}
              />
            </>
          )}
        </div>
      )}

      {analiseGuardada && (
        <p className="text-xs text-cinza-700">
          Este tipo de laudo registra o que foi constatado, sem causa e sem recomendação de reparo
          (ABNT NBR 13752:2024). O diagnóstico, a causa e a recomendação escritos antes ficam
          guardados, mas não entram no PDF.
        </p>
      )}

      {/* Classificação quanto à origem (e, nas patologias, à natureza): item
          obrigatório do laudo — IBAPE 2025, 5.4, e NBR 13752:2024, 7.3.3.4.5.
          Sempre visível, como o grau de risco: a emissão depende dela. */}
      {perfil.classificaOrigem && (
        <div
          className={cn(
            "grid gap-4 border border-fio bg-white p-4",
            perfil.classificaNatureza && "sm:grid-cols-2",
          )}
        >
          <div className="space-y-1.5">
            <Label className="text-xs">
              🧭 Origem <span className="text-danger">*</span>
            </Label>
            <select
              value={observacao.origem ?? ""}
              onChange={(e) =>
                onUpdate(observacao.id, { origem: (e.target.value || undefined) as Origem | undefined })
              }
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
            >
              <option value="">Selecione…</option>
              {origensDoTipo(tipoLaudo).map((o) => (
                <option key={o} value={o}>
                  {ORIGEM_INFO[o].label}
                </option>
              ))}
            </select>
            {observacao.origem && (
              <p className="text-xs text-cinza-700">{ORIGEM_INFO[observacao.origem].ajuda}</p>
            )}
          </div>
          {perfil.classificaNatureza && (
            <div className="space-y-1.5">
              <Label className="text-xs">
                🏷️ Natureza <span className="text-danger">*</span>
              </Label>
              <select
                value={observacao.natureza ?? ""}
                onChange={(e) =>
                  onUpdate(observacao.id, {
                    natureza: (e.target.value || undefined) as Natureza | undefined,
                  })
                }
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="">Selecione…</option>
                {NATUREZAS.map((n) => (
                  <option key={n} value={n}>
                    {NATUREZA_INFO[n].label}
                  </option>
                ))}
              </select>
              {observacao.natureza && (
                <p className="text-xs text-cinza-700">{NATUREZA_INFO[observacao.natureza].ajuda}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/*
        Grau de risco e prazo ficam SEMPRE visíveis.

        Antes estavam dentro do "Resultado técnico", que só abre depois da
        redação assistida ou de um clique no link "escrever manualmente". Quem
        só digitava a observação não via o campo — e o export bloqueava pedindo
        exatamente ele. O grau é obrigatório para emitir, então não pode
        depender de a pessoa achar um link discreto.
      */}
      <div
        className={cn(
          "grid gap-4 border border-fio bg-white p-4",
          perfil.planoPrioridades && "sm:grid-cols-2",
        )}
      >
        {/* Criticidade é ato profissional do perito: disponível em todos os
            planos. O que é pago é a SUGESTÃO automática da IA. Obrigatória
            só onde a modalidade a prevê; na constatação é opcional. */}
        <div className="space-y-1.5">
          <Label className="text-xs">
            ⚠️ {porPrioridade ? "Prioridade" : "Grau de risco"}{" "}
            {perfil.grauRisco === "obrigatorio" ? (
              <span className="text-danger">*</span>
            ) : (
              <span className="font-normal text-cinza-600">(opcional)</span>
            )}
          </Label>
          {perfil.grauRisco === "opcional" && !observacao.criticidade && (
            <p className="text-xs text-cinza-700">
              Classifique só se quiser sinalizar risco ao usuário.
            </p>
          )}
          <div className="flex items-center gap-2">
            <select
              value={observacao.criticidade ?? ""}
              onChange={(e) =>
                onUpdate(observacao.id, {
                  criticidade: (e.target.value || undefined) as Criticidade | undefined,
                  criticidadeOrigem: "perito",
                })
              }
              className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            >
              <option value="">Selecione…</option>
              {CRITICIDADES.map((c) => (
                <option key={c} value={c}>
                  {rotuloEscala(c)}
                </option>
              ))}
            </select>
            {info && (
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", info.classe)}>
                {info.label}
              </span>
            )}
          </div>
  
          {/* O critério da norma fica à vista na hora de classificar — é o
              que separa marcar um grau de fundamentar um grau. */}
          {observacao.criticidade && CRIT_INFO[observacao.criticidade] && (
            <p className="text-xs text-cinza-700">
              {porPrioridade
                ? PRIORIDADE_CRITERIO[CRIT_INFO[observacao.criticidade].patamar]
                : CRIT_INFO[observacao.criticidade].criterio}{" "}
              {/* Patamar de prioridade é conceito da NBR 16747 (inspeção predial). */}
              {perfil.modalidade === "inspecao_predial" && !porPrioridade && (
                <span className="whitespace-nowrap text-ink-tertiary">
                  (patamar {CRIT_INFO[observacao.criticidade].patamar} — NBR 16747)
                </span>
              )}
            </p>
          )}
  
          {/* Anomalia gravada antes da correção de terminologia. */}
          {observacao.criticidade && !CRIT_INFO[observacao.criticidade] && (
            <p className="flex items-center gap-1.5 text-xs text-warning">
              <Sparkles className="h-3 w-3 shrink-0" />
              Classificada na escala anterior. Remarque com {porPrioridade ? "a prioridade" : "o grau de risco"} da norma.
            </p>
          )}
        </div>
  
        {/* Prazo de intervenção é juízo profissional, não tabela. O valor
            por criticidade é ponto de partida, não decisão — por isso o
            campo existe em todos os planos, como a criticidade. Só onde há
            plano de prioridades: prazo de intervenção é solução, e a
            constatação não prescreve solução. */}
        {perfil.planoPrioridades && (
        <div className="space-y-1.5">
          <Label className="text-xs">⏱️ Prazo de intervenção</Label>
          <Input
            value={observacao.prazoIntervencao ?? ""}
            placeholder={
              observacao.criticidade
                ? `Padrão: ${PRAZO_PADRAO[observacao.criticidade]}`
                : `Defina ${porPrioridade ? "a prioridade" : "o grau de risco"} ou escreva o prazo`
            }
            onChange={(e) =>
              onUpdate(observacao.id, { prazoIntervencao: e.target.value || undefined })
            }
          />
          <p className="text-xs text-cinza-700">
            {observacao.prazoIntervencao?.trim()
              ? `Prazo definido por você — substitui o padrão ${porPrioridade ? "da prioridade" : "do grau de risco"}.`
              : observacao.criticidade
                ? `Em branco, o laudo usa "${PRAZO_PADRAO[observacao.criticidade]}".`
                : `Sem ${porPrioridade ? "prioridade" : "grau de risco"}, o plano de prioridades registra “A definir”.`}
          </p>
        </div>
        )}
      </div>

      {/* Campo "NBR aplicável" removido: norma citada errada num laudo
          assinado custa mais do que a referência agrega. Quando o perito
          quiser citar norma, escreve no próprio texto. */}

      {/* Pendências: perguntas que a IA levantou em vez de escrever alternativa
          no texto. Não é erro nem alarme — e nunca entra no PDF. */}
      {pendencias.length > 0 && (
        <div className="space-y-3 rounded-md border border-fio border-l-[3px] border-l-accent bg-superficie p-4">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-medium text-tinta">
              <HelpCircle className="h-4 w-4 text-accent" />
              Para deixar este trecho mais preciso, responda:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-cinza-700">
              {pendencias.map((p, i) => (
                <li key={i}>• {p}</li>
              ))}
            </ul>
          </div>
          {/*
            Responder às pendências e reescrever a partir delas é do plano
            Perito. Nos demais, as perguntas continuam visíveis — elas são úteis
            por si só, indicam o que falta apurar — mas o campo de resposta dá
            lugar ao convite de upgrade.
          */}
          {temPlano(plano, "PERITO") ? (
            <>
              <AutoTextarea
                value={esclarecimentos}
                placeholder="Responda em texto livre — pode responder só o que souber."
                alturaMaxima={220}
                onChange={(e) => setEsclarecimentos(e.target.value)}
              />
              <Button
                variant="accent"
                size="sm"
                disabled={enriquecendo || !esclarecimentos.trim()}
                onClick={() =>
                  executar(async () => {
                    await onEnriquecer(observacao.id, esclarecimentos);
                    setEsclarecimentos("");
                  }, setEnriquecendo)
                }
              >
                {enriquecendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Reescrever com estas informações
              </Button>
            </>
          ) : (
            <p className="flex flex-wrap items-center gap-2 text-sm text-cinza-700">
              Responda a estas perguntas no próprio texto acima, ou
              <LinkPlanos className="font-display text-[11px] uppercase tracking-[0.12em] text-aco hover:text-aco-700">
                reescreva automaticamente com o plano Perito →
              </LinkPlanos>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Campo técnico do resultado: sempre editável, com selo indicando em qual
 * plano a redação vem pronta.
 *
 * Esta é a regra do produto: o plano limita a assistência, nunca o documento.
 * A versão anterior borrava o campo, o que impedia o profissional de escrever
 * o próprio laudo — exatamente o oposto do que a ferramenta se propõe a ser.
 */
function CampoTecnico({
  rotulo,
  valor,
  placeholder,
  plano,
  planoDaRedacao,
  onChange,
}: {
  rotulo: string;
  valor?: string;
  placeholder: string;
  plano: Plano;
  planoDaRedacao: Plano;
  onChange: (v: string) => void;
}) {
  const temRedacao = temPlano(plano, planoDaRedacao);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs">{rotulo}</Label>
        {!temRedacao && <SeloPlano planoNecessario={planoDaRedacao} />}
      </div>
      <AutoTextarea
        value={valor ?? ""}
        placeholder={temRedacao ? placeholder : `${placeholder} (escreva aqui)`}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
