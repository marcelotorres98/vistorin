"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Plus, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { ObservacaoItem, Plano, Template } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { uploadFoto } from "@/lib/cloudinary";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AutoTextarea } from "@/components/ui/auto-textarea";
import { SeloPlano, temPlano } from "@/components/shared/PlanoGate";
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

  /**
   * Lista MAIS RECENTE de anomalias.
   *
   * As chamadas de IA e de upload levam segundos. Antes, ao voltar, o handler
   * reconstruía a lista a partir de `observacoes` capturado no INÍCIO da
   * chamada — e tudo o que o perito digitou nesse meio-tempo (inclusive em
   * outras anomalias) era sobrescrito em silêncio. Toda escrita agora parte
   * desta ref, que acompanha o último estado.
   */
  const atual = useRef(observacoes);
  atual.current = observacoes;

  function aplicar(fn: (lista: ObservacaoItem[]) => ObservacaoItem[]) {
    const arr = fn(atual.current);
    atual.current = arr; // duas escritas no mesmo tick se compõem
    onChange(arr);
    return arr;
  }

  // Pendentes = já têm texto do perito, mas ainda não passaram pela IA.
  const pendentes = observacoes.filter((o) => o.texto.trim() && !o.textoEnriquecido);

  /**
   * Cota de redação automática por laudo (gratuito: 3).
   * Espelha a contagem do backend: conta anomalias JÁ redigidas, então apagar
   * uma devolve a vaga e reescrever uma existente não consome cota nova.
   */
  const cotaRedacao = plano === "GRATUITO" ? 3 : Infinity;
  const redacoesUsadas = observacoes.filter((o) => o.textoEnriquecido).length;

  /**
   * A conclusão é escrita a partir das anomalias — inclusive do grau de risco.
   * Mexer em qualquer uma delas depois de gerar a conclusão a invalida, e o
   * guard bloqueia o export. Antes, a descoberta só acontecia na tela de gerar
   * PDF; aqui o aviso aparece onde a causa está.
   */
  const fonteConclusao = observacoes
    .map((o) => `${o.id}|${o.criticidade ?? ""}|${(o.textoEnriquecido || o.texto || "").trim()}`)
    .join("\n");
  const fonteQuandoGerou = useRef<string | null>(null);
  const conclusaoDesatualizada =
    Boolean(conclusao.trim()) &&
    fonteQuandoGerou.current !== null &&
    fonteQuandoGerou.current !== fonteConclusao;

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
      fonteQuandoGerou.current = fonteConclusao; // marco para detectar mudanças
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
    aplicar((lista) => lista.map((o) => (o.id === id ? { ...o, ...dados } : o)));
  }

  function adicionar() {
    aplicar((lista) => [...lista, { id: novoId(), texto: "" }]);
  }

  function remover(id: string) {
    const arr = aplicar((lista) => lista.filter((o) => o.id !== id));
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
      aplicar((lista) => lista.map((o) => (o.id === id ? { ...o, ...resultado } : o)));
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

    aplicar((lista) =>
      lista.map((o) => (resultados.has(o.id) ? { ...o, ...resultados.get(o.id) } : o)),
    );
    setLote(null);

    if (falhas) {
      toast.error(
        `${resultados.size} enriquecida(s), ${falhas} falhou(ram). O texto original foi preservado.`,
      );
    } else {
      toast.success(`${resultados.size} observação(ões) enriquecida(s).`);
    }
  }

  /**
   * Remove uma foto pelo índice na lista unificada (principal + adicionais).
   * Se a principal sai, a primeira adicional é promovida — assim `imagemUrl`
   * nunca fica vazio com adicionais órfãs penduradas.
   */
  function removerFoto(id: string, indiceFoto: number) {
    const arr = aplicar((lista) =>
      lista.map((o) => {
        if (o.id !== id) return o;
        if (indiceFoto === 0 && o.imagemUrl) {
          const [proxima, ...resto] = o.imagens ?? [];
          return { ...o, imagemUrl: proxima?.url, legenda: proxima?.legenda, imagens: resto };
        }
        const k = o.imagemUrl ? indiceFoto - 1 : indiceFoto;
        return { ...o, imagens: (o.imagens ?? []).filter((_, j) => j !== k) };
      }),
    );
    persistirArray(arr);
    toast.success("Foto removida.");
  }

  async function enviarFoto(id: string, files: File[]) {
    try {
      const urls = await Promise.all(files.map(uploadFoto));
      const arr = aplicar((lista) =>
        lista.map((o) => {
          if (o.id !== id) return o;
          // A primeira foto ocupa `imagemUrl` (campo antigo); o resto vai para
          // `imagens`, o que mantém legíveis os laudos gravados antes disso.
          const [primeira, ...resto] = urls;
          if (!o.imagemUrl) {
            return { ...o, imagemUrl: primeira, imagens: [...(o.imagens ?? []), ...resto.map((url) => ({ url }))] };
          }
          return { ...o, imagens: [...(o.imagens ?? []), ...urls.map((url) => ({ url }))] };
        }),
      );
      await persistirArray(arr);
      toast.success(files.length > 1 ? `${files.length} fotos adicionadas.` : "Foto adicionada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha no upload da foto.");
    }
  }

  /**
   * Análise da foto (plano Perito): preenche a ficha inteira a partir da
   * imagem. O resultado é RASCUNHO — sobrescreve os campos vazios e os
   * gerados, mas nunca o grau de risco, que a análise não devolve.
   */
  async function analisarImagem(id: string, indiceFoto: number) {
    const obs = observacoes.find((o) => o.id === id);
    if (!obs) return;
    const fotos = [
      ...(obs.imagemUrl ? [{ url: obs.imagemUrl }] : []),
      ...(obs.imagens ?? []),
    ];
    const alvo = fotos[indiceFoto];
    if (!alvo) return;

    try {
      const r = await api.post<{
        titulo: string;
        legenda: string;
        constatacao: string;
        diagnostico: string;
        causa_provavel: string;
        recomendacao: string;
        ambiente: string;
        sistema: string;
        extensao: string;
        informacoes_faltantes: string[];
        analisesRestantes?: number;
      }>("/api/ia/analisar-imagem", { imagemUrl: alvo.url, tipoLaudo: template.nome });

      const arr = aplicar((lista) => lista.map((o) =>
        o.id === id
          ? {
              ...o,
              titulo: r.titulo,
              // O texto do perito é a fonte; se ele já escreveu, não sobrescreve.
              texto: o.texto.trim() || r.constatacao,
              textoEnriquecido: r.constatacao,
              diagnostico: r.diagnostico,
              causa: r.causa_provavel,
              recomendacao: r.recomendacao,
              ambiente: o.ambiente || r.ambiente,
              sistema: o.sistema || r.sistema,
              extensao: o.extensao || r.extensao,
              informacoesFaltantes: r.informacoes_faltantes,
              ...(indiceFoto === 0 && o.imagemUrl
                ? { legenda: r.legenda }
                : {
                    imagens: (o.imagens ?? []).map((im, j) =>
                      j === (o.imagemUrl ? indiceFoto - 1 : indiceFoto)
                        ? { ...im, legenda: r.legenda }
                        : im,
                    ),
                  }),
            }
          : o,
      ));
      await persistirArray(arr);
      toast.success(
        r.analisesRestantes != null
          ? `Ficha preenchida pela foto. Restam ${r.analisesRestantes} análises este mês.`
          : "Ficha preenchida pela foto. Revise antes de assinar.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível analisar a imagem.");
    }
  }

  async function gerarLegenda(id: string, indiceFoto: number) {
    const obs = observacoes.find((o) => o.id === id);
    if (!obs) return;
    if (!obs.texto.trim()) {
      toast.error("Escreva o que foi observado antes — sem isso a legenda sai genérica.");
      return;
    }
    const fotos = [
      ...(obs.imagemUrl ? [{ url: obs.imagemUrl }] : []),
      ...(obs.imagens ?? []),
    ];
    const alvo = fotos[indiceFoto];
    if (!alvo) return;

    try {
      const { legenda } = await api.post<{ legenda: string }>("/api/ia/legenda", {
        imagemUrl: alvo.url,
        contexto: obs.textoEnriquecido || obs.texto,
        tipoLaudo: template.nome,
        // O mesmo contexto do enriquecimento: sem ele a legenda descreve um
        // elemento genérico e sai desconexa da foto.
        ambiente: obs.ambiente || undefined,
        sistema: obs.sistema || undefined,
      });

      const arr = aplicar((lista) =>
        lista.map((o) => {
          if (o.id !== id) return o;
          if (indiceFoto === 0 && o.imagemUrl) return { ...o, legenda };
          const extras = [...(o.imagens ?? [])];
          const k = o.imagemUrl ? indiceFoto - 1 : indiceFoto;
          extras[k] = { ...extras[k], legenda };
          return { ...o, imagens: extras };
        }),
      );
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
          onAnalisarImagem={analisarImagem}
          redacoesUsadas={redacoesUsadas}
          cotaRedacao={cotaRedacao}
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

      <div className="rounded-md border border-fio bg-superficie p-5">
        <div className="mb-3">
          <h3 className="font-display font-semibold text-tinta">Conclusão do laudo</h3>
          <p className="text-sm text-cinza-700">
            Gerada com base em todas as observações registradas.
          </p>
        </div>

        {conclusaoDesatualizada && (
          <div className="mb-3 rounded-md border border-amber-300 bg-amber-50 p-3">
            <p className="flex items-center gap-1.5 text-sm font-medium text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              A conclusão não reflete mais as anomalias
            </p>
            <p className="mt-1 text-sm text-amber-900/80">
              Você alterou o texto ou o grau de risco de alguma anomalia depois de gerar a conclusão.
              Regenere antes de exportar — o laudo não sai enquanto os dois discordarem.
            </p>
            <Button
              variant="accent"
              size="sm"
              className="mt-2"
              onClick={gerarConclusao}
              disabled={gerandoConclusao}
            >
              {gerandoConclusao ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Regenerar conclusão
            </Button>
          </div>
        )}

        {/*
          A conclusão é sempre editável — inclusive no gratuito. O que o plano
          define é se ela pode ser REDIGIDA automaticamente. Um laudo sem
          conclusão não é um laudo; bloquear o campo entregaria documento
          incompleto a quem está avaliando a ferramenta.
        */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label className="text-xs">Texto da conclusão (editável)</Label>
            {!temPlano(plano, "PROFISSIONAL") && (
              <SeloPlano planoNecessario="PROFISSIONAL" texto="Redigir conclusão · plano Profissional" />
            )}
          </div>
          <AutoTextarea
            value={conclusao}
            placeholder={
              temPlano(plano, "PROFISSIONAL")
                ? "Gere a conclusão ou escreva aqui."
                : "Escreva aqui a conclusão do laudo."
            }
            onChange={(e) => {
              conclusaoTocada.current = true;
              setConclusao(e.target.value);
            }}
          />
          {temPlano(plano, "PROFISSIONAL") && (
            <Button
              variant={conclusao ? "outline" : "accent"}
              size="sm"
              onClick={gerarConclusao}
              disabled={gerandoConclusao || !observacoes.some((o) => o.texto.trim())}
            >
              {gerandoConclusao ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : conclusao ? (
                <RefreshCw className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {gerandoConclusao ? "Redigindo..." : conclusao ? "Regenerar" : "Redigir conclusão"}
            </Button>
          )}
        </div>
      </div>

      {/* ART/RRT, constatações documentais e limitações — seções que já iam ao
          PDF a partir de padrões e não tinham onde ser ajustadas. */}
      <EncerramentoLaudo laudoId={laudoId} />
    </div>
  );
}
