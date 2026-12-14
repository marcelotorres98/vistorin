"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Camera, Loader2, Plus, RefreshCw, Sparkles } from "lucide-react";
import { fotosDoItem, FOTOS_POR_ITEM_SUGERIDO } from "@/lib/pdfProgresso";
import { ehAnexo, romano } from "@/lib/pericial";
import { toast } from "sonner";
import type { ObservacaoItem, Plano, Template } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { mensagemDoErro } from "@/lib/api";
import { useUpload } from "@/lib/useUpload";
import { emLote } from "@/lib/cloudinary";
import { Button } from "@/components/ui/button";
import { AutoTextarea } from "@/components/ui/auto-textarea";
import { LinkPlanos, SeloPlano, temPlano } from "@/components/shared/PlanoGate";
import { ObservacaoCard } from "./ObservacaoCard";
import { EncerramentoLaudo } from "./EncerramentoLaudo";
import { concordar, itemMinusculo, perfilDe, rotuloNumerado } from "@/lib/modalidade";
import { origensDoTipo } from "@/lib/classificacao";
import { LayoutEtapa, type ItemIndice } from "./form/LayoutEtapa";
import { Campo, Secao } from "./form/primitivos";

interface Props {
  observacoes: ObservacaoItem[];
  plano: Plano;
  template: Template;
  laudoId: string | null;
  conclusaoInicial?: string;
  onChange: (obs: ObservacaoItem[]) => void;
  /** Cota de leitura de foto: do mês (assinatura) ou do laudo (teste e avulso). */
  escopoFotos?: "mes" | "laudo";
}

/**
 * Junta o resultado da redação à anomalia. O título vem como SUGESTÃO
 * (`tituloSugerido`) e só ocupa o campo se o perito não escreveu um — sem
 * título, o quadro-resumo do PDF mostrava o texto cortado.
 */
type RespostaRedacao = Partial<ObservacaoItem> & {
  tituloSugerido?: string;
  legendasSugeridas?: string[];
  fotosLidas?: number;
  fotosIgnoradas?: "plano" | "cota";
  analisesRestantes?: number;
};

function aplicarRedacao(o: ObservacaoItem, r: RespostaRedacao): ObservacaoItem {
  // Metadados da resposta não entram na anomalia gravada.
  const {
    tituloSugerido,
    legendasSugeridas = [],
    fotosLidas: _f,
    fotosIgnoradas: _i,
    analisesRestantes: _a,
    ...resto
  } = r;
  // Legendas sugeridas pela leitura das fotos: só onde estiver vazio.
  const vazia = (l?: string) => !l || !l.trim();
  let k = 0;
  const legenda = o.imagemUrl ? (vazia(o.legenda) ? legendasSugeridas[k] || o.legenda : o.legenda) : o.legenda;
  if (o.imagemUrl) k++;
  const imagens = o.imagens?.map((im) => {
    const sugerida = legendasSugeridas[k++];
    return vazia(im.legenda) && sugerida ? { ...im, legenda: sugerida } : im;
  });
  return {
    ...o,
    ...resto,
    legenda,
    ...(imagens ? { imagens } : {}),
    titulo: o.titulo?.trim() ? o.titulo : tituloSugerido || o.titulo,
  };
}

/** Fotos que a redação da IA lê por item (MAX_FOTOS no backend). */
const FOTOS_LIDAS_PELA_IA = 3;

/** URLs das fotos da anomalia, na ordem em que aparecem no laudo. */
function fotosDe(o: ObservacaoItem): string[] {
  return [...(o.imagemUrl ? [o.imagemUrl] : []), ...(o.imagens ?? []).map((i) => i.url)];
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
  escopoFotos = "mes",
}: Props) {
  // Cota de leitura de foto: do mês (assinatura) ou do próprio laudo (teste e avulso).
  const periodoFotos = escopoFotos === "laudo" ? "neste laudo" : "este mês";
  const fimFotos = escopoFotos === "laudo" ? "As leituras de foto deste laudo acabaram" : "As análises de foto do mês acabaram";
  const api = useApi();
  const { uploadFotoVistoria } = useUpload();
  // Rótulo dos itens e o que eles contêm, conforme o tipo de laudo.
  const perfil = perfilDe(template.tipo);
  // Laudo pericial: as fichas são as ocorrências; os anexos fotográficos são
  // itens à parte (sem redação nem classificação), numerados I, II, III…
  const pericial = template.tipo === "laudo-pericial";
  const itensFicha = pericial ? observacoes.filter((o) => !ehAnexo(o)) : observacoes;
  const anexosFoto = pericial ? observacoes.filter(ehAnexo) : [];
  const item = itemMinusculo(perfil);
  const itens = itemMinusculo(perfil, true);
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

  /**
   * A redação lê as fotos no plano Perito. Nos outros, ela parte só do texto
   * — e a tela diz isso, em vez de deixar a pessoa achar que a foto foi vista.
   */
  const leFotos = plano === "PERITO";

  // Pendentes = ainda não passaram pela IA e têm de onde partir: texto do
  // perito ou, no Perito, só a foto (o gesto de "jogar as fotos e pedir o laudo").
  const pendentes = itensFicha.filter(
    (o) => !o.textoEnriquecido?.trim() && (o.texto.trim() || (leFotos && fotosDe(o).length > 0)),
  );
  // Fora do Perito, anomalia só com foto não tem entrada para a redação.
  const soFotoSemLeitura = leFotos
    ? []
    : itensFicha.filter((o) => !o.texto.trim() && !o.textoEnriquecido?.trim() && fotosDe(o).length);
  const pendentesComFoto = pendentes.filter((o) => fotosDe(o).length > 0).length;

  // Perguntas que a redação levantou, reunidas num lugar só.
  const comPerguntas = itensFicha
    .map((o, i) => ({ o, i }))
    .filter(({ o }) => (o.informacoesFaltantes?.length ?? 0) > 0);
  const totalPerguntas = comPerguntas.reduce((n, { o }) => n + (o.informacoesFaltantes?.length ?? 0), 0);
  const painelPerguntas = useRef<HTMLDivElement>(null);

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
      toast.error(`Adicione ${itens} antes de gerar a conclusão.`);
      return;
    }
    setGerandoConclusao(true);
    try {
      const { conclusao: gerada } = await api.postRepetivel<{ conclusao: string }>("/api/ia/conclusao", {
        laudoId,
      });
      conclusaoTocada.current = false; // já salvo pelo backend
      fonteQuandoGerou.current = fonteConclusao; // marco para detectar mudanças
      setConclusao(gerada);
      toast.success("Conclusão gerada.");
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível gerar a conclusão agora. Tente de novo em instantes.");
    } finally {
      setGerandoConclusao(false);
    }
  }

  async function persistirArray(arr: ObservacaoItem[]) {
    if (!laudoId) return;
    try {
      await api.put(`/api/laudos/${laudoId}`, { observacoes: arr });
    } catch {
      toast.error(`Não foi possível salvar ${concordar(perfil, "as", "os")} ${itens}.`);
    }
  }

  function atualizar(id: string, dados: Partial<ObservacaoItem>) {
    aplicar((lista) => lista.map((o) => (o.id === id ? { ...o, ...dados } : o)));
  }

  function adicionar() {
    aplicar((lista) => [...lista, { id: novoId(), texto: "" }]);
  }

  function adicionarAnexo() {
    aplicar((lista) => [...lista, { id: novoId(), texto: "", papel: "anexo" }]);
  }

  /** Documento em PDF do anexo: o servidor confere e guarda no bucket privado. */
  async function enviarDocumento(id: string, arquivo: File) {
    if (!laudoId) {
      toast.error("Salve o rascunho antes de anexar documentos.");
      return;
    }
    if (!/.pdf$/i.test(arquivo.name) && arquivo.type !== "application/pdf") {
      toast.error("Anexe o documento em PDF.");
      return;
    }
    const MB = 1024 * 1024;
    if (arquivo.size > 10 * MB) {
      toast.error("O PDF passa de 10 MB. Reduza o arquivo (Imprimir → Salvar como PDF costuma diminuir) e anexe de novo.");
      return;
    }
    const usados = observacoes.reduce((n, o) => n + (o.documento?.bytes ?? 0), 0);
    if (usados + arquivo.size > 30 * MB) {
      toast.error("Os documentos do laudo passariam de 30 MB. Reduza o PDF ou remova outro documento.");
      return;
    }
    try {
      const documento = await api.postArquivo<NonNullable<ObservacaoItem["documento"]>>(
        `/api/anexos/${laudoId}`,
        new Blob([arquivo], { type: "application/pdf" }),
        arquivo.name,
      );
      const arr = aplicar((lista) => lista.map((o) => (o.id === id ? { ...o, documento } : o)));
      await persistirArray(arr);
      toast.success(`Documento anexado (${documento.paginas} ${documento.paginas === 1 ? "página" : "páginas"}).`);
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível anexar o documento. Tente de novo.");
    }
  }

  async function removerDocumento(id: string) {
    const doc = observacoes.find((o) => o.id === id)?.documento;
    if (!doc || !laudoId) return;
    const arr = aplicar((lista) => lista.map((o) => (o.id === id ? { ...o, documento: undefined } : o)));
    await persistirArray(arr);
    // O arquivo sai do armazenamento; se falhar, fica órfão sem aparecer no laudo.
    api.del(`/api/anexos/${laudoId}?caminho=${encodeURIComponent(doc.caminho)}`).catch(() => {});
    toast.success("Documento removido.");
  }

  /**
   * Remover com desfazer. Antes, um toque em "Remover" apagava a anomalia —
   * texto, fotos e redação — e gravava na hora, sem volta. No celular, em
   * campo, um toque errado perdia o trabalho.
   */
  function remover(id: string) {
    const posicao = atual.current.findIndex((o) => o.id === id);
    const removida = atual.current[posicao];
    if (!removida) return;
    const arr = aplicar((lista) => lista.filter((o) => o.id !== id));
    persistirArray(arr);
    const temConteudo =
      Boolean(removida.texto?.trim() || removida.textoEnriquecido?.trim()) ||
      Boolean(removida.imagemUrl || removida.imagens?.length || removida.documento);
    if (!temConteudo) return;
    // Rótulo pela posição dentro do grupo (ocorrência ou anexo), não na lista inteira.
    const grupo = atual.current.filter((o) => ehAnexo(o) === ehAnexo(removida));
    const indice = grupo.findIndex((o) => o.id === id);
    const rotulo = ehAnexo(removida)
      ? `Anexo ${romano(indice + 1)} removido`
      : `${rotuloNumerado(perfil, indice)} ${concordar(perfil, "removida", "removido")}`;
    toast(`${rotulo}.`, {
      duration: 8000,
      action: {
        label: "Desfazer",
        onClick: () => {
          const restaurada = aplicar((lista) => {
            if (lista.some((o) => o.id === id)) return lista;
            const copia = [...lista];
            copia.splice(Math.min(posicao, copia.length), 0, removida);
            return copia;
          });
          persistirArray(restaurada);
        },
      },
    });
  }

  /** Corpo da chamada de redação para uma anomalia. */
  function payloadRedacao(obs: ObservacaoItem, esclarecimentos?: string) {
    const fotos = fotosDe(obs);
    return {
      laudoId,
      observacaoId: obs.id,
      texto: obs.texto,
      tipoLaudo: template.nome,
      // Contexto estruturado: é o que evita o texto ambíguo no laudo.
      ambiente: obs.ambiente || undefined,
      sistema: obs.sistema || undefined,
      extensao: obs.extensao || undefined,
      // Respostas do perito às pendências levantadas na chamada anterior.
      esclarecimentos: esclarecimentos || undefined,
      // No Perito a redação lê as fotos junto com o texto.
      // Só as que a IA lê (as 3 primeiras): item com muitas fotos não pode
      // virar "Requisição inválida".
      ...(leFotos && fotos.length ? { imagens: fotos.slice(0, FOTOS_LIDAS_PELA_IA) } : {}),
    };
  }

  function avisoFotos(r: RespostaRedacao): string {
    if (r.fotosLidas) {
      return r.analisesRestantes != null
        ? ` Fotos lidas; restam ${r.analisesRestantes} análises de foto ${periodoFotos}.`
        : " Fotos lidas.";
    }
    if (r.fotosIgnoradas === "cota") return ` ${fimFotos}: redigida só pelo texto.`;
    return "";
  }

  async function enriquecer(id: string, esclarecimentos?: string) {
    if (!laudoId) {
      toast.error("Salve o rascunho antes de pedir a redação.");
      return;
    }
    const obs = atual.current.find((o) => o.id === id);
    if (!obs) return;
    if (!obs.texto.trim() && !(leFotos && fotosDe(obs).length)) {
      toast.error("Escreva a anotação de campo primeiro.");
      return;
    }

    try {
      const resultado = await api.postRepetivel<RespostaRedacao>(
        "/api/ia/enriquecer",
        payloadRedacao(obs, esclarecimentos),
      );
      aplicar((lista) => lista.map((o) => (o.id === id ? aplicarRedacao(o, resultado) : o)));
      toast.success(
        `${perfil.rotuloItem} ${concordar(perfil, "redigida", "redigido")}. Revise antes de assinar.${avisoFotos(resultado)}`,
      );
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível redigir agora. Seu texto foi preservado — tente de novo em instantes.");
    }
  }

  /**
   * Redige todas as anomalias pendentes — o gesto de "jogar as fotos e pedir o
   * laudo", só que com fidelidade ao que o perito viu.
   *
   * Os resultados são acumulados e aplicados de uma vez, sobre a lista mais
   * recente. Concorrência 4: com 2, um laudo de 15 anomalias passava de um
   * minuto de espera.
   */
  async function enriquecerTodas() {
    if (!laudoId) {
      toast.error("Salve o rascunho antes de pedir a redação.");
      return;
    }
    const fila = [...pendentes];
    if (!fila.length) return;

    setLote({ total: fila.length, feitas: 0 });
    const resultados = new Map<string, RespostaRedacao>();
    let falhas = 0;
    let fotosLidas = 0;
    let semCotaFoto = false;
    let restantes: number | undefined;

    const trabalhador = async () => {
      for (;;) {
        const obs = fila.shift();
        if (!obs) return;
        try {
          const r = await api.postRepetivel<RespostaRedacao>("/api/ia/enriquecer", payloadRedacao(obs));
          resultados.set(obs.id, r);
          if (r.fotosLidas) fotosLidas++;
          if (r.fotosIgnoradas === "cota") semCotaFoto = true;
          if (r.analisesRestantes != null) restantes = Math.min(restantes ?? Infinity, r.analisesRestantes);
        } catch {
          falhas++;
        }
        setLote((l) => (l ? { ...l, feitas: l.feitas + 1 } : l));
      }
    };

    await Promise.all(Array.from({ length: Math.min(4, fila.length) }, () => trabalhador()));

    const final = aplicar((lista) =>
      lista.map((o) => (resultados.has(o.id) ? aplicarRedacao(o, resultados.get(o.id)!) : o)),
    );
    setLote(null);

    const perguntas = final.reduce((n, o) => n + (o.informacoesFaltantes?.length ?? 0), 0);
    const partes = [
      resultados.size === 1
        ? `1 ${item} ${concordar(perfil, "redigida", "redigido")}`
        : `${resultados.size} ${itens} ${concordar(perfil, "redigidas", "redigidos")}`,
      fotosLidas ? `${fotosLidas} com leitura das fotos` : null,
      perguntas ? `${perguntas} pergunta(s) para deixar o laudo mais preciso` : null,
    ].filter(Boolean);
    const extras = [
      semCotaFoto ? `${fimFotos}; as demais foram redigidas só pelo texto.` : null,
      restantes != null && fotosLidas ? `Restam ${restantes} análises de foto ${periodoFotos}.` : null,
    ].filter(Boolean);

    if (falhas) {
      toast.error(
        `${partes.join(" · ")}. ${falhas} não ${falhas === 1 ? "pôde" : "puderam"} ser redigida(s) agora — o texto original foi preservado.`,
      );
    } else {
      toast.success(`${partes.join(" · ")}. Revise antes de assinar.${extras.length ? " " + extras.join(" ") : ""}`, {
        duration: 8000,
      });
    }
    // Leva às perguntas: é o que transforma a redação em laudo preciso.
    if (perguntas) {
      setTimeout(() => painelPerguntas.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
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
          return { ...o, imagemUrl: proxima?.url, legenda: proxima?.legenda, dataFoto: proxima?.data, imagens: resto };
        }
        const k = o.imagemUrl ? indiceFoto - 1 : indiceFoto;
        return { ...o, imagens: (o.imagens ?? []).filter((_, j) => j !== k) };
      }),
    );
    persistirArray(arr);
    toast.success("Foto removida.");
  }

  async function enviarFoto(id: string, files: File[]) {
    // 3 por vez, com progresso, e sem que uma falha descarte as outras.
    const progresso = files.length > 1 ? toast.loading(`Enviando fotos: 0 de ${files.length}…`) : undefined;
    const resultados = await emLote(files, uploadFotoVistoria, 3, (feitas) => {
      if (progresso !== undefined) toast.loading(`Enviando fotos: ${feitas} de ${files.length}…`, { id: progresso });
    });
    if (progresso !== undefined) toast.dismiss(progresso);
    const enviadas = resultados.flatMap((r) => (r.ok ? [r.valor] : []));
    const falhas = resultados.flatMap((r) => (r.ok ? [] : [r.erro]));
    const motivo = falhas[0] instanceof Error ? falhas[0].message : "Falha no upload da foto.";
    if (!enviadas.length) {
      toast.error(files.length > 1 ? `Nenhuma foto foi enviada. ${motivo}` : motivo);
      return;
    }
    try {
      // A data da câmera acompanha cada foto e sai na legenda do laudo.
      const extra = (f: { url: string; dataFoto: string | null }) =>
        f.dataFoto ? { url: f.url, data: f.dataFoto } : { url: f.url };
      const arr = aplicar((lista) =>
        lista.map((o) => {
          if (o.id !== id) return o;
          // A primeira foto ocupa `imagemUrl` (campo antigo); o resto vai para
          // `imagens`, o que mantém legíveis os laudos gravados antes disso.
          const [primeira, ...resto] = enviadas;
          if (!o.imagemUrl) {
            return {
              ...o,
              imagemUrl: primeira.url,
              dataFoto: primeira.dataFoto ?? undefined,
              imagens: [...(o.imagens ?? []), ...resto.map(extra)],
            };
          }
          return { ...o, imagens: [...(o.imagens ?? []), ...enviadas.map(extra)] };
        }),
      );
      await persistirArray(arr);
      if (falhas.length) {
        toast.warning(
          `${enviadas.length} de ${files.length} fotos adicionadas. ${falhas.length} não ${falhas.length > 1 ? "foram enviadas" : "foi enviada"}: ${motivo} Selecione ${falhas.length > 1 ? "essas fotos" : "essa foto"} de novo.`,
          { duration: 12_000 },
        );
      } else {
        toast.success(enviadas.length > 1 ? `${enviadas.length} fotos adicionadas.` : "Foto adicionada.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao registrar as fotos.");
    }
  }

  /**
   * Análise da foto (plano Perito): completa a ficha a partir da imagem.
   *
   * Preenche SÓ o que está vazio. Antes ela substituía título, texto técnico,
   * diagnóstico, causa e recomendação já escritos — e, sem receber o registro
   * do perito, chegou a descrever "componente com queima" onde ele anotou
   * "tubulação danificada". Agora o que o perito escreveu vai como contexto
   * e nada do que está preenchido é tocado. Nunca mexe no grau de risco.
   */
  async function analisarImagem(id: string, indiceFoto: number) {
    const obs = atual.current.find((o) => o.id === id);
    if (!obs) return;
    const fotos = [
      ...(obs.imagemUrl ? [{ url: obs.imagemUrl, legenda: obs.legenda }] : []),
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
      }>("/api/ia/analisar-imagem", {
        // O acesso e a cota de fotos são do laudo (teste e avulso).
        laudoId: laudoId ?? undefined,
        imagemUrl: alvo.url,
        tipoLaudo: template.nome,
        contexto: {
          titulo: obs.titulo || undefined,
          texto: obs.textoEnriquecido || obs.texto || undefined,
          ambiente: obs.ambiente || undefined,
          sistema: obs.sistema || undefined,
        },
      });

      const vazio = (v?: string | null) => !v || !v.trim();
      let mantidos = 0;
      const ou = (atualV: string | undefined, novoV: string) => {
        if (!vazio(atualV)) {
          mantidos++;
          return atualV;
        }
        return novoV?.trim() ? novoV : atualV;
      };

      const arr = aplicar((lista) =>
        lista.map((o) => {
          if (o.id !== id) return o;
          const k = o.imagemUrl ? indiceFoto - 1 : indiceFoto;
          return {
            ...o,
            titulo: ou(o.titulo, r.titulo),
            texto: o.texto.trim() || r.constatacao,
            textoEnriquecido: ou(o.textoEnriquecido, r.constatacao),
            // Constatação: a foto não preenche análise que o tipo não tem.
            ...(perfil.analiseCausal
              ? {
                  diagnostico: ou(o.diagnostico, r.diagnostico),
                  causa: ou(o.causa, r.causa_provavel),
                  recomendacao: ou(o.recomendacao, r.recomendacao),
                }
              : {}),
            ambiente: o.ambiente || r.ambiente?.trim() || o.ambiente,
            sistema: o.sistema || r.sistema,
            extensao: o.extensao || r.extensao,
            informacoesFaltantes: r.informacoes_faltantes,
            ...(indiceFoto === 0 && o.imagemUrl
              ? { legenda: ou(o.legenda, r.legenda) }
              : {
                  imagens: (o.imagens ?? []).map((im, j) =>
                    j === k ? { ...im, legenda: ou(im.legenda, r.legenda) } : im,
                  ),
                }),
          };
        }),
      );
      await persistirArray(arr);
      const restantes =
        r.analisesRestantes != null ? ` Restam ${r.analisesRestantes} análises ${periodoFotos}.` : "";
      toast.success(
        mantidos
          ? `Campos vazios preenchidos pela foto; o que você já tinha escrito foi mantido.${restantes}`
          : `Ficha preenchida pela foto. Revise antes de assinar.${restantes}`,
      );
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível analisar a imagem agora.");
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
      const { legenda } = await api.postRepetivel<{ legenda: string }>("/api/ia/legenda", {
        laudoId: laudoId ?? undefined,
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
      toast.error(mensagemDoErro(err) ?? "Não foi possível gerar a legenda agora.");
    }
  }

  // Índice lateral: cada item com o que falta para o laudo sair.
  const origensValidas = origensDoTipo(template.tipo) as string[];
  const indice: ItemIndice[] = [
    ...itensFicha.map((o, i): ItemIndice => {
      const falta = !(o.texto?.trim() || o.textoEnriquecido?.trim())
        ? "sem texto"
        : perfil.grauRisco === "obrigatorio" && !o.criticidade
          ? perfil.escalaRisco === "prioridade"
            ? "falta a prioridade"
            : "falta o grau de risco"
          : perfil.classificaOrigem && !origensValidas.includes(o.origem ?? "")
            ? "falta a origem"
            : perfil.classificaNatureza && !o.natureza
              ? "falta a natureza"
              : null;
      return {
        id: `anomalia-${o.id}`,
        titulo: o.titulo?.trim() || rotuloNumerado(perfil, i),
        estado: falta ? "pendente" : "completo",
        detalhe: falta ?? undefined,
      };
    }),
    ...(pericial
      ? [{ id: "secao-anexos", titulo: "Anexos fotográficos", numero: "—", detalhe: anexosFoto.length ? `${anexosFoto.length} anexos` : undefined }]
      : [
          {
            id: "secao-conclusao",
            titulo: "Conclusão",
            numero: "—",
            estado: (conclusao.trim() && !conclusaoDesatualizada ? "completo" : "pendente") as ItemIndice["estado"],
            detalhe: !conclusao.trim() ? "em branco" : conclusaoDesatualizada ? "desatualizada" : undefined,
          },
        ]),
    { id: "secao-encerramento", titulo: "ART e ressalvas", numero: "—" },
  ];

  return (
    <LayoutEtapa indice={indice} titulo={perfil.rotuloItemPlural}>
      {/* Faixa de resumo da etapa, com as ações de lista sempre no topo. */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-fio bg-white px-4 py-3 sm:px-5">
        <p className="text-[15px] text-tinta">
          <span className="font-display text-[22px] font-semibold tabular-nums leading-none">{observacoes.length}</span>{" "}
          {observacoes.length === 1 ? item : itens}
          {pendentes.length > 0 && (
            <span className="text-cinza-700">
              {" "}
              · {pendentes.length} sem redação técnica
            </span>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {/* Lote só aparece quando há mais de uma pendente — para uma só, o
              botão da própria ficha resolve. */}
          {pendentes.length > 1 && (
            <Button
              variant="accent"
              size="sm"
              onClick={enriquecerTodas}
              disabled={Boolean(lote)}
              title={
                leFotos && pendentesComFoto
                  ? `Redige ${pendentes.length} ${itens} lendo texto e fotos`
                  : `Redige ${pendentes.length} ${itens} a partir do texto`
              }
            >
              {lote ? (
                <>
                  <Loader2 className="animate-spin" />
                  Redigindo {lote.feitas}/{lote.total}…
                </>
              ) : (
                <>
                  <Sparkles />
                  Redigir todas ({pendentes.length})
                </>
              )}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={adicionar} disabled={Boolean(lote)}>
            <Plus />
            Adicionar {item}
          </Button>
        </div>
      </div>

      {/* O que a redação em lote vai (e não vai) ler — sem deixar a pessoa
          achar que a foto foi vista quando não foi. */}
      {pendentes.length > 1 && !lote && (
        <p className="vt-ajuda -mt-3">
          {leFotos
            ? pendentesComFoto
              ? `A redação lê o texto e as fotos de cada ${item} (${pendentesComFoto} com foto; cada uma usa 1 análise de foto do mês).`
              : `A redação parte do texto de cada ${item}. Com fotos, ela também as lê.`
            : `A redação parte do texto de cada ${item}.`}{" "}
          {!leFotos && observacoes.some((o) => fotosDe(o).length) && (
            <LinkPlanos>No Perito e no laudo avulso, a redação também lê as fotos →</LinkPlanos>
          )}
        </p>
      )}
      {soFotoSemLeitura.length > 0 && (
        <p className="-mt-3 text-[13px] text-warning">
          {soFotoSemLeitura.length === 1 ? `1 ${item} tem` : `${soFotoSemLeitura.length} ${itens} têm`} só
          foto, sem texto: escreva o que foi observado para {concordar(perfil, "redigi-las", "redigi-los")}.
        </p>
      )}

      {/*
        Perguntas da redação, reunidas. É o diferencial frente a "jogar as
        fotos num chat": em vez de inventar o que não foi informado, a
        assistência pergunta.
      */}
      {totalPerguntas > 0 && (
        <div ref={painelPerguntas} className="scroll-mt-6 border border-fio border-l-[3px] border-l-aco bg-aco-100/60 p-4 sm:p-5">
          <p className="font-display text-[17px] font-semibold text-tinta">
            {totalPerguntas === 1
              ? "1 pergunta para deixar o laudo mais preciso"
              : `${totalPerguntas} perguntas para deixar o laudo mais preciso`}
          </p>
          <p className="mt-1 text-[14px] text-cinza-800">
            A redação não supõe o que não foi informado — pergunta.{" "}
            {temPlano(plano, "PERITO")
              ? `Responda em cada ${item} e peça para reescrever com as respostas.`
              : `Responda no próprio texto de cada ${item}.`}{" "}
            As perguntas nunca vão para o laudo.
          </p>
          <ul className="mt-3 space-y-3">
            {comPerguntas.map(({ o, i }) => (
              <li key={o.id} className="text-[14px]">
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById(`anomalia-${o.id}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                  className="font-medium text-aco-800 underline-offset-2 hover:underline"
                >
                  {rotuloNumerado(perfil, i)}
                  {o.titulo?.trim() ? ` — ${o.titulo.trim()}` : ""} →
                </button>
                <ul className="mt-1 space-y-0.5 text-cinza-800">
                  {o.informacoesFaltantes!.map((p, j) => (
                    <li key={j}>• {p}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Muitas fotos num só item: laudo difícil de ler e PDF demorado. */}
      {(() => {
        const cheios = itensFicha
          .map((o, i) => ({ i, n: fotosDoItem(o) }))
          .filter((x) => x.n > FOTOS_POR_ITEM_SUGERIDO);
        if (!cheios.length) return null;
        const quais = cheios.map((x) => `${rotuloNumerado(perfil, x.i)} (${x.n} fotos)`).join(", ");
        return (
          <div className="border border-fio bg-white p-4 text-[14px] text-cinza-800">
            <p className="flex items-center gap-1.5 font-medium text-tinta">
              <Camera className="h-4 w-4 shrink-0 text-aco-800" />
              Muitas fotos {concordar(perfil, "numa só", "num só")} {item}: {quais}
            </p>
            <p className="mt-1">
              O laudo fica difícil de ler e o PDF demora mais a gerar. Separe as fotos em{" "}
              {itens} por ambiente ou elemento, {concordar(perfil, "cada uma", "cada um")} com sua
              descrição.
            </p>
            {pericial ? (
              <p className="mt-1">
                Fotos de contexto, documentos e históricos ficam melhor nos anexos fotográficos, logo abaixo das
                ocorrências: cada anexo tem título e numeração própria (Figura I.1, I.2…).
              </p>
            ) : template.tipo !== "relatorio-fotografico" && (
              <p className="mt-1">
                Se o objetivo é registrar fotos, o{" "}
                <Link href="/novo-laudo/relatorio-fotografico" className="font-medium text-aco-800 underline underline-offset-2">
                  Relatório Fotográfico
                </Link>{" "}
                foi feito para isso: registros com fotos e legendas, sem diagnóstico.
              </p>
            )}
          </div>
        );
      })()}

      {itensFicha.map((obs, i) => (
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

      <button
        type="button"
        onClick={adicionar}
        disabled={Boolean(lote)}
        className="flex w-full items-center justify-center gap-2 border border-dashed border-tinta/35 bg-white/60 px-4 py-5 font-display text-[15px] font-semibold tracking-[0.04em] text-aco-800 transition-colors hover:border-aco hover:bg-aco-100"
      >
        <Plus className="h-4 w-4" />
        Adicionar {item}
      </button>

      {pericial && (
        <Secao
          id="secao-anexos"
          titulo="Anexos fotográficos"
          descricao="Fotos e documentos que não são ocorrências: estado anterior, histórico, ART, notas fiscais, circulares, intervenções de terceiros. Cada anexo tem título e numeração própria (Anexo I — Figura I.1…); um documento em PDF entra inteiro no fim do laudo emitido."
        >
          <div className="space-y-5">
            {anexosFoto.map((obs, k) => (
              <ObservacaoCard
                key={obs.id}
                observacao={obs}
                index={k}
                anexo={{ rotulo: romano(k + 1) }}
                onAnexarDocumento={enviarDocumento}
                onRemoverDocumento={removerDocumento}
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
            <Button variant="outline" onClick={adicionarAnexo} disabled={Boolean(lote)}>
              <Plus />
              Adicionar anexo fotográfico
            </Button>
          </div>
        </Secao>
      )}

      {pericial ? (
        <p className="vt-ajuda">
          A conclusão do laudo pericial é um dos capítulos, na etapa 2 (Perícia e capítulos).
        </p>
      ) : (
      <Secao
        id="secao-conclusao"
        titulo="Conclusão do laudo"
        descricao={`Parte ${concordar(perfil, "das", "dos")} ${itens} ${concordar(perfil, "registradas", "registrados")}. É a parte mais lida pelo solicitante.`}
        acoes={
          !temPlano(plano, "PROFISSIONAL") ? (
            <SeloPlano planoNecessario="PROFISSIONAL" texto="Redigir conclusão · Perito ou avulso" />
          ) : undefined
        }
      >
        {conclusaoDesatualizada && (
          <div className="mb-4 border border-amber-300 bg-amber-50 p-3.5">
            <p className="flex items-center gap-1.5 text-[14px] font-medium text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              A conclusão não reflete mais {concordar(perfil, "as", "os")} {itens}
            </p>
            <p className="mt-1 text-[14px] text-amber-900/80">
              Você alterou o texto ou {perfil.escalaRisco === "prioridade" ? "a prioridade" : "o grau de risco"} de{" "}
              {concordar(perfil, "alguma", "algum")} {item} depois de gerar a conclusão.
              Regenere antes de exportar — o laudo não sai enquanto os dois discordarem.
            </p>
            <Button
              variant="accent"
              size="sm"
              className="mt-2.5"
              onClick={gerarConclusao}
              disabled={gerandoConclusao}
            >
              {gerandoConclusao ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              Regenerar conclusão
            </Button>
          </div>
        )}

        {/*
          A conclusão é sempre editável — inclusive no gratuito. O que o plano
          define é se ela pode ser REDIGIDA automaticamente. Um laudo sem
          conclusão não é um laudo.
        */}
        <Campo rotulo="Texto da conclusão" htmlFor="conclusao-laudo">
          <AutoTextarea
            id="conclusao-laudo"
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
        </Campo>
        {temPlano(plano, "PROFISSIONAL") && (
          <Button
            variant={conclusao ? "outline" : "accent"}
            className="mt-3"
            onClick={gerarConclusao}
            disabled={gerandoConclusao || !observacoes.some((o) => o.texto.trim())}
          >
            {gerandoConclusao ? <Loader2 className="animate-spin" /> : conclusao ? <RefreshCw /> : <Sparkles />}
            {gerandoConclusao ? "Redigindo…" : conclusao ? "Redigir de novo" : "Redigir conclusão"}
          </Button>
        )}
      </Secao>
      )}

      {/* ART/RRT, constatações documentais e limitações — seções que já iam ao
          PDF a partir de padrões e não tinham onde ser ajustadas. */}
      <div id="secao-encerramento" className="scroll-mt-6 space-y-6">
        <EncerramentoLaudo laudoId={laudoId} />
      </div>
    </LayoutEtapa>
  );
}
