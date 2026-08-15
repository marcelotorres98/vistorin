"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  HelpCircle,
  ImagePlus,
  Loader2,
  RefreshCw,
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
  EXTENSOES,
  PRAZO_PADRAO,
  SISTEMAS,
  infoCriticidade,
} from "@/lib/criticidade";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AutoTextarea } from "@/components/ui/auto-textarea";
import { PlanoGate } from "@/components/shared/PlanoGate";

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
}: ObservacaoCardProps) {
  const [enriquecendo, setEnriquecendo] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [gerandoLegenda, setGerandoLegenda] = useState(false);
  const [escritaManual, setEscritaManual] = useState(false);
  const [esclarecimentos, setEsclarecimentos] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Os blocos aparecem depois do enriquecimento — ou quando o perito opta por
  // escrever à mão. Nunca vazios por padrão: num laudo com 8 anomalias isso
  // seriam 32 caixas em branco na tela.
  const temResultado = Boolean(observacao.textoEnriquecido) || escritaManual;

  const contexto = [observacao.sistema, observacao.ambiente].filter(Boolean).join(" · ");
  // Tolerante à escala anterior: laudo antigo não pode quebrar a tela.
  const info = infoCriticidade(observacao.criticidade);

  // Lista unificada de fotos: a principal (campo antigo) mais as adicionais.
  // Manter `imagemUrl` preserva os laudos gravados antes das múltiplas fotos.
  const fotos = [
    ...(observacao.imagemUrl
      ? [{ url: observacao.imagemUrl, legenda: observacao.legenda }]
      : []),
    ...(observacao.imagens ?? []),
  ];

  function atualizarLegenda(indice: number, legenda: string) {
    if (indice === 0 && observacao.imagemUrl) return onUpdate(observacao.id, { legenda });
    const extras = [...(observacao.imagens ?? [])];
    const k = observacao.imagemUrl ? indice - 1 : indice;
    extras[k] = { ...extras[k], legenda };
    onUpdate(observacao.id, { imagens: extras });
  }

  const pendencias = observacao.informacoesFaltantes ?? [];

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
    <div className="space-y-4 rounded-md border border-border border-l-[3px] border-l-accent bg-white p-5 shadow-card">
      {/* Cabeçalho identifica a anomalia: número + sistema + ambiente, com a
          criticidade visível em vez de enterrada no rodapé do bloco. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="font-display font-semibold text-navy-900">
            Anomalia {String(index + 1).padStart(2, "0")}
            {observacao.titulo?.trim() && (
              <span className="font-normal"> — {observacao.titulo.trim()}</span>
            )}
            {contexto && (
              <span className="block text-xs font-normal text-ink-secondary">{contexto}</span>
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
        <Label htmlFor={`titulo-${observacao.id}`}>Título da anomalia</Label>
        <Input
          id={`titulo-${observacao.id}`}
          value={observacao.titulo ?? ""}
          placeholder="Ex: Eflorescência no muro externo"
          onChange={(e) => onUpdate(observacao.id, { titulo: e.target.value || undefined })}
        />
        <p className="text-xs text-ink-secondary">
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
      <div className="grid gap-2 rounded-md bg-navy-50/60 p-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-[11px] font-normal text-ink-secondary">Ambiente / local</Label>
          <Input
            className="h-8 text-sm"
            value={observacao.ambiente ?? ""}
            placeholder="Ex: Suíte 2, Fachada oeste"
            onChange={(e) => onUpdate(observacao.id, { ambiente: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-normal text-ink-secondary">Sistema</Label>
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
          <Label className="text-[11px] font-normal text-ink-secondary">Extensão</Label>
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
          disabled={enriquecendo || !observacao.texto.trim()}
        >
          {enriquecendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {enriquecendo ? "Analisando..." : "Enriquecer com IA"}
        </Button>
      </div>

      {/* Escape hatch discreto para quem não quer gastar crédito de IA. */}
      {!temResultado && (
        <button
          type="button"
          onClick={() => setEscritaManual(true)}
          className="text-xs text-ink-secondary underline underline-offset-2 hover:text-navy-900"
        >
          escrever manualmente
        </button>
      )}

      {/* Fotos: a principal e as adicionais, cada uma com sua legenda. */}
      {fotos.map((foto, k) => (
        <div key={`${foto.url}-${k}`} className="flex gap-4">
          <div className="relative h-[120px] w-[120px] shrink-0 overflow-hidden rounded-md border border-border">
            <Image
              src={foto.url}
              alt={`Foto ${k + 1} da anomalia ${index + 1}`}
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
          </div>
        </div>
      ))}

      {temResultado && (
        <div className="space-y-4 rounded-md border border-border border-l-[3px] border-l-success bg-navy-50 p-4">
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
            <Label className="text-xs">📝 Texto enriquecido</Label>
            <AutoTextarea
              value={observacao.textoEnriquecido ?? ""}
              onChange={(e) => onUpdate(observacao.id, { textoEnriquecido: e.target.value })}
            />
          </div>

          <PlanoGate planoNecessario="PROFISSIONAL" planoAtual={plano}>
            <div className="space-y-1.5">
              <Label className="text-xs">🔍 Diagnóstico</Label>
              <AutoTextarea
                value={observacao.diagnostico ?? ""}
                placeholder="Diagnóstico técnico"
                onChange={(e) => onUpdate(observacao.id, { diagnostico: e.target.value })}
              />
            </div>
          </PlanoGate>

          {/* Causa provável — antes era gerada pela IA e impressa no PDF sem
              que o perito pudesse corrigir. É o campo mais contestável de um
              laudo pericial. Ordem igual à do PDF. */}
          <PlanoGate planoNecessario="PERITO" planoAtual={plano}>
            <div className="space-y-1.5">
              <Label className="text-xs">🧪 Causa provável</Label>
              <AutoTextarea
                value={observacao.causa ?? ""}
                placeholder="Hipótese de origem da manifestação"
                onChange={(e) => onUpdate(observacao.id, { causa: e.target.value })}
              />
            </div>
          </PlanoGate>

          <PlanoGate planoNecessario="PROFISSIONAL" planoAtual={plano}>
            <div className="space-y-1.5">
              <Label className="text-xs">🔧 Recomendação</Label>
              <AutoTextarea
                value={observacao.recomendacao ?? ""}
                placeholder="Recomendação de intervenção ou monitoramento"
                onChange={(e) => onUpdate(observacao.id, { recomendacao: e.target.value })}
              />
            </div>
          </PlanoGate>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Criticidade é ato profissional do perito: disponível em todos os
                planos. O que é pago é a SUGESTÃO automática da IA. */}
            <div className="space-y-1.5">
              <Label className="text-xs">⚠️ Grau de risco</Label>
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
                      {CRIT_INFO[c].label}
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
                <p className="text-xs text-ink-secondary">
                  {CRIT_INFO[observacao.criticidade].criterio}{" "}
                  <span className="whitespace-nowrap text-ink-tertiary">
                    (patamar {CRIT_INFO[observacao.criticidade].patamar} — NBR 16747)
                  </span>
                </p>
              )}

              {/* Anomalia gravada antes da correção de terminologia. */}
              {observacao.criticidade && !CRIT_INFO[observacao.criticidade] && (
                <p className="flex items-center gap-1.5 text-xs text-warning">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  Classificada na escala anterior. Remarque com o grau de risco da norma.
                </p>
              )}
            </div>

            {/* Prazo de intervenção é juízo profissional, não tabela. O valor
                por criticidade é ponto de partida, não decisão — por isso o
                campo existe em todos os planos, como a criticidade. */}
            <div className="space-y-1.5">
              <Label className="text-xs">⏱️ Prazo de intervenção</Label>
              <Input
                value={observacao.prazoIntervencao ?? ""}
                placeholder={
                  observacao.criticidade
                    ? `Padrão: ${PRAZO_PADRAO[observacao.criticidade]}`
                    : "Defina a criticidade ou escreva o prazo"
                }
                onChange={(e) =>
                  onUpdate(observacao.id, { prazoIntervencao: e.target.value || undefined })
                }
              />
              <p className="text-xs text-ink-secondary">
                {observacao.prazoIntervencao?.trim()
                  ? "Prazo definido por você — substitui o padrão da criticidade."
                  : observacao.criticidade
                    ? `Em branco, o laudo usa "${PRAZO_PADRAO[observacao.criticidade]}".`
                    : "Sem criticidade, o plano de prioridades registra “A definir”."}
              </p>
            </div>
          </div>

          {/* Campo "NBR aplicável" removido: norma citada errada num laudo
              assinado custa mais do que a referência agrega. Quando o perito
              quiser citar norma, escreve no próprio texto. */}
        </div>
      )}

      {/* Pendências: perguntas que a IA levantou em vez de escrever alternativa
          no texto. Não é erro nem alarme — e nunca entra no PDF. */}
      {pendencias.length > 0 && (
        <div className="space-y-3 rounded-md border border-border border-l-[3px] border-l-accent bg-navy-50 p-4">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-medium text-navy-900">
              <HelpCircle className="h-4 w-4 text-accent" />
              Para deixar este trecho mais preciso, responda:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-ink-secondary">
              {pendencias.map((p, i) => (
                <li key={i}>• {p}</li>
              ))}
            </ul>
          </div>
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
            Re-enriquecer com estas informações
          </Button>
        </div>
      )}
    </div>
  );
}
