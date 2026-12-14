"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  FileText,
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
import { cloudinaryLoader } from "@/lib/imagemCloudinary";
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
import { Input } from "@/components/ui/input";
import { AutoTextarea } from "@/components/ui/auto-textarea";
import { LinkPlanos, SeloPlano, temPlano } from "@/components/shared/PlanoGate";
import { perfilDe, rotuloNumerado } from "@/lib/modalidade";
import { Campo } from "./form/primitivos";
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
  /**
   * Laudo pericial: a ficha é um anexo fotográfico — título, descrição e
   * fotos, sem redação técnica nem classificação. `rotulo` é o numeral (I, II…).
   */
  anexo?: { rotulo: string };
  /** Anexo do laudo pericial: documento em PDF (lib/anexosPdf no backend). */
  onAnexarDocumento?: (id: string, arquivo: File) => Promise<void>;
  onRemoverDocumento?: (id: string) => Promise<void>;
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
  anexo,
  onAnexarDocumento,
  onRemoverDocumento,
}: ObservacaoCardProps) {
  const [enviandoDoc, setEnviandoDoc] = useState(false);
  const docRef = useRef<HTMLInputElement>(null);
  const [enriquecendo, setEnriquecendo] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [gerandoLegenda, setGerandoLegenda] = useState(false);
  const [analisando, setAnalisando] = useState(false);
  const [escritaManual, setEscritaManual] = useState(false);
  const [esclarecimentos, setEsclarecimentos] = useState("");
  // Ficha recolhível: aberta por padrão; recolhida mostra só o resumo.
  const [aberto, setAberto] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  // Os blocos aparecem depois do enriquecimento — ou quando o perito opta por
  // escrever à mão. Nunca vazios por padrão: num laudo com 8 anomalias isso
  // seriam 32 caixas em branco na tela.
  const temResultado = Boolean(observacao.textoEnriquecido) || escritaManual;
  // A leitura da foto preenche a ficha inteira — no Perito, é o caminho mais
  // rápido. Ficha vazia: convite para começar pela foto. Ficha com foto e sem
  // texto técnico: o botão da foto vira o principal.
  const lePelaFoto = temPlano(plano, "PERITO");
  const fichaVazia = !observacao.texto.trim() && !observacao.textoEnriquecido && !observacao.imagemUrl && !(observacao.imagens ?? []).length;
  const fotoPrimeiro = lePelaFoto && !temResultado && Boolean(observacao.imagemUrl || (observacao.imagens ?? []).length);
  // Enviar e já preencher (botão da ficha vazia).
  const preencherAposEnvio = useRef(false);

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

  const resumo = (observacao.textoEnriquecido || observacao.texto || "").trim();
  const idTitulo = `titulo-${observacao.id}`;

  return (
    <article id={`anomalia-${observacao.id}`} className="blueprint scroll-mt-6 bg-white">
      <i className="corner tr" aria-hidden="true" />
      <i className="corner br" aria-hidden="true" />

      {/* Cabeçalho: número, título e o estado da ficha à vista — inclusive
          recolhida, para percorrer um laudo de 20 itens sem abrir cada um. */}
      <header className={cn("flex items-center gap-3 px-4 py-3 sm:px-5", aberto && "border-b border-fio")}>
        <span className="flex h-9 min-w-9 shrink-0 items-center justify-center bg-aco-900 px-1.5 font-display text-[15px] font-semibold tabular-nums text-papel">
          {anexo ? anexo.rotulo : String(index + 1).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={() => setAberto((a) => !a)}
          aria-expanded={aberto}
          className="min-w-0 flex-1 text-left"
        >
          {/* Na inspeção e nas patologias, a falha sai como "Falha" no laudo. */}
          <span className="kicker block">
            {anexo ? "Anexo fotográfico" : perfil.rotuloItem === "Anomalia" && observacao.origem?.startsWith("falha_") ? "Falha" : perfil.rotuloItem}
          </span>
          <span className="mt-1 block truncate font-display text-[18px] font-semibold leading-tight text-tinta">
            {observacao.titulo?.trim() || <span className="font-normal text-cinza-600">Sem título</span>}
          </span>
          {(contexto || (!aberto && resumo)) && (
            <span className="mt-0.5 block truncate text-[13px] text-cinza-700">
              {!aberto && resumo ? [contexto, resumo].filter(Boolean).join(" — ") : contexto}
            </span>
          )}
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {fotos.length > 0 && (
            <span className="hidden items-center gap-1 border border-fio px-2 py-1 text-[12px] tabular-nums text-cinza-700 sm:flex">
              <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
              {fotos.length}
            </span>
          )}
          {info && (
            <span className="flex items-center gap-1.5 border border-fio px-2 py-1 font-display text-[12px] font-semibold uppercase tracking-[0.08em] text-tinta">
              <span
                aria-hidden
                className="h-2 w-2"
                style={{ background: observacao.criticidade ? COR_ESCALA[observacao.criticidade] ?? "#98989b" : "#98989b" }}
              />
              {info.label}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="text-cinza-600 hover:bg-estado-erro/10 hover:text-estado-erro"
            onClick={() => onRemove(observacao.id)}
            title={`Remover ${anexo ? `Anexo ${anexo.rotulo}` : rotuloNumerado(perfil, index)}`}
            aria-label={`Remover ${anexo ? `Anexo ${anexo.rotulo}` : rotuloNumerado(perfil, index)}`}
          >
            <Trash2 />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-cinza-700"
            onClick={() => setAberto((a) => !a)}
            aria-label={aberto ? "Recolher ficha" : "Abrir ficha"}
          >
            <ChevronDown className={cn("transition-transform", aberto && "rotate-180")} />
          </Button>
        </div>
      </header>

      {aberto && (
        <div className="space-y-8 px-4 py-6 sm:px-5">
          {/* ---------------------------------------------------------------- */}
          <div className="space-y-5">
            {/* Ficha vazia: o caminho mais rápido é começar pela foto. */}
            {!anexo && (fichaVazia || (analisando && !temResultado)) && (
              <div className="border border-aco/60 border-l-4 border-l-aco bg-aco-100/70 p-4 sm:p-5">
                <p className="flex items-center gap-2 font-display text-[17px] font-semibold text-aco-900">
                  <ScanEye className="h-5 w-5 shrink-0" />
                  Comece pela foto
                </p>
                <p className="mt-1.5 text-[14px] leading-snug text-cinza-800">
                  {lePelaFoto
                    ? `Envie a foto da anomalia: o Vistorin lê a imagem e preenche a ficha — título, local, sistema e constatação${perfil.analiseCausal ? ", e também diagnóstico, hipótese de causa e recomendação" : ""}. Você revisa e classifica.`
                    : "Anexe a foto da anomalia e escreva a anotação de campo abaixo. No Perito e no laudo avulso, a ficha é preenchida a partir da foto."}
                </p>
                <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                  {lePelaFoto ? (
                    <Button
                      variant="accent"
                      disabled={analisando || enviandoFoto}
                      onClick={() => {
                        preencherAposEnvio.current = true;
                        fileRef.current?.click();
                      }}
                    >
                      {analisando || enviandoFoto ? <Loader2 className="animate-spin" /> : <ScanEye />}
                      {enviandoFoto ? "Enviando a foto…" : analisando ? "Lendo a foto…" : "Enviar foto e preencher a ficha"}
                    </Button>
                  ) : (
                    <>
                      <Button variant="outline" className="bg-white" disabled={enviandoFoto} onClick={() => fileRef.current?.click()}>
                        {enviandoFoto ? <Loader2 className="animate-spin" /> : <ImagePlus />}
                        Adicionar foto
                      </Button>
                      <LinkPlanos className="font-display text-[12px] font-semibold uppercase tracking-[0.1em] text-aco hover:text-aco-700">
                        Preencher pela foto: Perito ou avulso →
                      </LinkPlanos>
                    </>
                  )}
                  {lePelaFoto && !analisando && !enviandoFoto && (
                    <span className="text-[13px] text-cinza-700">ou escreva a anotação de campo abaixo</span>
                  )}
                </div>
              </div>
            )}

            <p className="vt-bloco-titulo">Registro de campo</p>

            {/* Título escrito pelo perito — vai para a ficha e para o
                quadro-resumo do laudo. Nunca gerado por IA. */}
            <Campo
              rotulo={anexo ? "Título do anexo" : "Título"}
              htmlFor={idTitulo}
              ajuda={anexo ? "Sai como \"Anexo " + anexo.rotulo + " — título\" no laudo e na relação de anexos." : "Aparece no cabeçalho da ficha e no quadro-resumo do laudo."}
            >
              <Input
                id={idTitulo}
                value={observacao.titulo ?? ""}
                placeholder={anexo ? "Ex.: Ocorrência anterior — 2020" : "Ex.: Eflorescência no muro externo"}
                onChange={(e) => onUpdate(observacao.id, { titulo: e.target.value || undefined })}
              />
            </Campo>

            <Campo rotulo={anexo ? "Descrição (opcional)" : "O que foi observado?"} htmlFor={`texto-${observacao.id}`}>
              <AutoTextarea
                id={`texto-${observacao.id}`}
                value={observacao.texto}
                placeholder={
                  anexo
                    ? "Ex.: Fotos cedidas pelo proprietário, tiradas em dezembro de 2020, antes dos eventos."
                    : "Anote como falaria em campo. Ex.: fissura vertical de uns 1 mm perto da porta da sala, no canto superior do batente."
                }
                onChange={(e) => onUpdate(observacao.id, { texto: e.target.value })}
              />
            </Campo>

            {/* Contexto estruturado — é o que mais melhora o texto da IA: sem
                ambiente e sistema ela não sabe se o "muro" é de divisa ou de
                arrimo e acaba escrevendo a alternativa dentro do laudo. */}
            {!anexo && (
            <div className="grid gap-x-4 gap-y-4 border border-fio bg-papel/60 p-4 sm:grid-cols-3">
              <Campo rotulo="Ambiente / local" htmlFor={`ambiente-${observacao.id}`}>
                <Input
                  id={`ambiente-${observacao.id}`}
                  className="vt-compacto"
                  value={observacao.ambiente ?? ""}
                  placeholder="Ex.: Suíte 2, fachada oeste"
                  onChange={(e) => onUpdate(observacao.id, { ambiente: e.target.value })}
                />
              </Campo>
              <Campo rotulo="Sistema" htmlFor={`sistema-${observacao.id}`}>
                <select
                  id={`sistema-${observacao.id}`}
                  className="vt-compacto"
                  value={observacao.sistema ?? ""}
                  onChange={(e) => onUpdate(observacao.id, { sistema: e.target.value || undefined })}
                >
                  <option value="">Selecione…</option>
                  {SISTEMAS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Extensão" htmlFor={`extensao-${observacao.id}`}>
                <select
                  id={`extensao-${observacao.id}`}
                  className="vt-compacto"
                  value={observacao.extensao ?? ""}
                  onChange={(e) => onUpdate(observacao.id, { extensao: e.target.value || undefined })}
                >
                  <option value="">—</option>
                  {EXTENSOES.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>
            )}
          </div>

          {/* ---------------------------------------------------------------- */}
          <div className="space-y-4">
            <p className="vt-bloco-titulo">
              Fotos{fotos.length > 0 && <span className="tabular-nums text-cinza-600">· {fotos.length}</span>}
            </p>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                const depois = preencherAposEnvio.current;
                preencherAposEnvio.current = false;
                if (!files.length) return;
                if (depois) {
                  // Um clique: envia a foto e a ficha volta preenchida.
                  executar(async () => {
                    setEnviandoFoto(true);
                    try {
                      await onUploadFoto(observacao.id, files);
                    } finally {
                      setEnviandoFoto(false);
                    }
                    await onAnalisarImagem(observacao.id, 0);
                  }, setAnalisando);
                } else {
                  executar(() => onUploadFoto(observacao.id, files), setEnviandoFoto);
                }
                e.target.value = "";
              }}
            />

            {/* Fotos: a principal e as adicionais, cada uma com sua legenda. */}
            {fotos.map((foto, k) => (
              <div key={`${foto.url}-${k}`} className="grid gap-4 border border-fio p-3 sm:grid-cols-[148px_minmax(0,1fr)]">
                <div className="relative aspect-[4/3] w-full overflow-hidden border border-fio bg-papel sm:aspect-square">
                  <Image
                    src={foto.url}
                    loader={cloudinaryLoader}
                    alt={`Foto ${k + 1} — ${rotuloNumerado(perfil, index)}`}
                    fill
                    sizes="(max-width: 640px) 100vw, 148px"
                    className="object-cover"
                  />
                  <span className="absolute left-0 top-0 bg-aco-900 px-1.5 py-0.5 font-display text-[11px] font-semibold tabular-nums text-papel">
                    {k + 1}/{fotos.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoverFoto(observacao.id, k)}
                    title="Remover foto"
                    aria-label={`Remover foto ${k + 1}`}
                    className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center bg-tinta/70 text-papel hover:bg-estado-erro"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="min-w-0 space-y-3">
                  <Campo
                    rotulo="Legenda"
                    htmlFor={`legenda-${observacao.id}-${k}`}
                    direita={
                      /* Legenda automática a partir do Profissional. O campo
                         continua aberto para escrever à mão em qualquer plano. */
                      temPlano(plano, "PROFISSIONAL") ? (
                        <button
                          type="button"
                          onClick={() => executar(() => onGerarLegenda(observacao.id, k), setGerandoLegenda)}
                          disabled={gerandoLegenda || !observacao.texto.trim()}
                          title={
                            observacao.texto.trim()
                              ? undefined
                              : "Escreva o que foi observado primeiro — sem isso a legenda sai genérica"
                          }
                          className="flex items-center gap-1.5 text-[13px] font-medium text-aco-700 hover:underline disabled:no-underline"
                        >
                          {gerandoLegenda ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                          {gerandoLegenda ? "Gerando…" : "Gerar legenda"}
                        </button>
                      ) : (
                        <SeloPlano planoNecessario="PROFISSIONAL" texto="Legenda automática · Perito ou avulso" />
                      )
                    }
                  >
                    {/* AutoTextarea: a legenda técnica passa de uma linha e o
                        Input escondia o resto do texto. */}
                    <AutoTextarea
                      id={`legenda-${observacao.id}-${k}`}
                      rows={2}
                      value={foto.legenda ?? ""}
                      placeholder="Legenda técnica da imagem"
                      alturaMaxima={160}
                      onChange={(e) => atualizarLegenda(k, e.target.value)}
                    />
                  </Campo>
                  {/* Data da foto: sai na legenda do laudo. Vem do arquivo da
                      câmera (EXIF); print de tela e foto reenviada por aplicativo
                      de mensagem costumam não ter — aí o perito informa. */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <label htmlFor={`data-${observacao.id}-${k}`} className="vt-rotulo">
                      Data e hora
                    </label>
                    <Input
                      id={`data-${observacao.id}-${k}`}
                      type="datetime-local"
                      step={60}
                      value={(foto.data ?? "").slice(0, 16)}
                      onChange={(e) => atualizarData(k, e.target.value)}
                      className="vt-compacto w-auto"
                    />
                    {!foto.data && (
                      <span className="vt-ajuda">Não encontrada no arquivo. Informe, se souber.</span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={enviandoFoto}
              className="flex w-full items-center justify-center gap-2 border border-dashed border-tinta/35 bg-papel/50 px-4 py-4 text-[14px] font-medium text-aco-800 transition-colors hover:border-aco hover:bg-aco-100"
            >
              {enviandoFoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {enviandoFoto ? "Enviando…" : fotos.length ? "Adicionar mais fotos" : "Adicionar fotos"}
            </button>
          </div>

          {/* Anexo: documento em PDF, juntado ao fim do laudo emitido. */}
          {anexo && onAnexarDocumento && (
            <div className="space-y-3">
              <p className="vt-bloco-titulo">Documento em PDF</p>
              {observacao.documento ? (
                <div className="flex flex-wrap items-center gap-3 border border-fio bg-papel/60 px-3 py-2.5">
                  <FileText className="h-5 w-5 shrink-0 text-aco-800" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-tinta">{observacao.documento.nome}</p>
                    <p className="text-[12px] text-cinza-700">
                      {observacao.documento.paginas} {observacao.documento.paginas === 1 ? "página" : "páginas"} ·{" "}
                      {tamanhoArquivo(observacao.documento.bytes)} · juntado ao fim do
                      laudo emitido, depois da assinatura
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={enviandoDoc}
                    onClick={() => executar(() => onRemoverDocumento?.(observacao.id) ?? Promise.resolve(), setEnviandoDoc)}
                  >
                    Remover
                  </Button>
                </div>
              ) : (
                <>
                  <input
                    ref={docRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const arquivo = e.target.files?.[0];
                      e.target.value = "";
                      if (arquivo) executar(() => onAnexarDocumento(observacao.id, arquivo), setEnviandoDoc);
                    }}
                  />
                  <Button variant="outline" disabled={enviandoDoc} onClick={() => docRef.current?.click()}>
                    {enviandoDoc ? <Loader2 className="animate-spin" /> : <FileText />}
                    {enviandoDoc ? "Enviando o PDF…" : "Anexar documento em PDF"}
                  </Button>
                  <p className="vt-ajuda">
                    ART, notas fiscais, orçamentos, circulares, atas… Até 10 MB por documento e 30 MB por laudo. O PDF
                    entra inteiro no fim do laudo emitido, depois de uma folha de rosto &quot;Anexo {anexo.rotulo}&quot;.
                  </p>
                </>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------------- */}
          {!anexo && (
          <div className="space-y-4">
            <p className="vt-bloco-titulo">Redação técnica</p>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                // Com foto e sem texto técnico, o caminho principal é a foto.
                variant={fotoPrimeiro ? "outline" : "accent"}
                onClick={() => executar(() => onEnriquecer(observacao.id), setEnriquecendo)}
                disabled={
                  enriquecendo ||
                  // No Perito a foto basta: a redação lê a imagem.
                  (!observacao.texto.trim() && !(temPlano(plano, "PERITO") && fotos.length > 0)) ||
                  semCotaRedacao
                }
                title={
                  semCotaRedacao
                    ? `Este laudo permite ${cotaRedacao} redações automáticas`
                    : temPlano(plano, "PERITO") && fotos.length > 0
                      ? "Redige lendo o texto e as fotos"
                      : undefined
                }
              >
                {enriquecendo ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {enriquecendo ? "Redigindo…" : temResultado ? "Redigir de novo" : "Redigir com assistência"}
              </Button>

              {/* Análise da foto — exclusiva do Perito. Fica ao lado do
                  enriquecer porque é a alternativa a ele: em vez de partir do
                  texto, parte da imagem e preenche a ficha inteira. */}
              {fotos.length > 0 &&
                (temPlano(plano, "PERITO") ? (
                  <Button
                    variant={fotoPrimeiro ? "accent" : "default"}
                    className={fotoPrimeiro ? "order-first" : undefined}
                    onClick={() => executar(() => onAnalisarImagem(observacao.id, 0), setAnalisando)}
                    disabled={analisando}
                    title="Lê a foto e preenche a ficha — o que estiver vazio"
                  >
                    {analisando ? <Loader2 className="animate-spin" /> : <ScanEye />}
                    {analisando ? "Analisando a foto…" : "Preencher pela foto"}
                  </Button>
                ) : (
                  <LinkPlanos
                    title="Disponível no Perito e no laudo avulso"
                    className="inline-flex h-10 items-center gap-2 border border-estado-plano/50 bg-estado-plano/[0.08] px-3 font-display text-[14px] font-semibold tracking-[0.04em] text-aco-900 hover:bg-estado-plano/20"
                  >
                    <ScanEye className="h-4 w-4" strokeWidth={1.5} />
                    Preencher pela foto
                    <span className="font-display text-[10px] uppercase tracking-[0.12em] text-cinza-700">
                      Perito
                    </span>
                  </LinkPlanos>
                ))}

              {/* Escape hatch discreto para quem não quer gastar crédito de IA. */}
              {!temResultado && (
                <button
                  type="button"
                  onClick={() => setEscritaManual(true)}
                  className="px-1 text-[13px] font-medium text-aco-700 underline-offset-2 hover:underline"
                >
                  ou escrever o texto técnico à mão
                </button>
              )}
            </div>

            {/* Cota de redação automática do plano (gratuito: 3 por laudo). */}
            {Number.isFinite(cotaRedacao) && (
              <p className="vt-ajuda flex flex-wrap items-center gap-x-2 gap-y-1">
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
                  Redação sem limite no Perito ou no laudo avulso →
                </LinkPlanos>
              </p>
            )}

            {temResultado && (
              <div className="space-y-5 border border-fio border-l-[3px] border-l-estado-gerado bg-papel/60 p-4">
                {/* Degradação nunca é silenciosa: o modelo principal falhou e
                    o texto veio de um modelo menor. */}
                {observacao.qualidadeDegradada && (
                  <p className="flex items-start gap-1.5 border border-warning/40 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Gerado por um modelo alternativo porque o principal falhou. Revise este trecho com
                    atenção extra.
                  </p>
                )}

                <Campo
                  rotulo={perfil.analiseCausal ? "Constatação (texto técnico)" : "Texto técnico"}
                  htmlFor={`tecnico-${observacao.id}`}
                  ajuda="É este texto que vai para o laudo. Revise antes de assinar."
                >
                  <AutoTextarea
                    id={`tecnico-${observacao.id}`}
                    value={observacao.textoEnriquecido ?? ""}
                    onChange={(e) => onUpdate(observacao.id, { textoEnriquecido: e.target.value })}
                  />
                </Campo>

                {/*
                  Os campos abaixo ficam SEMPRE abertos para escrita, em
                  qualquer plano. O que o plano define é se a redação vem
                  pronta — daí o selo ao lado do rótulo, no lugar do bloqueio.
                */}
                {perfil.analiseCausal && (
                  <>
                    <CampoTecnico
                      rotulo="Diagnóstico"
                      valor={observacao.diagnostico}
                      placeholder="Diagnóstico técnico da manifestação"
                      plano={plano}
                      planoDaRedacao="PROFISSIONAL"
                      onChange={(v) => onUpdate(observacao.id, { diagnostico: v })}
                    />

                    {/* Causa provável — o campo mais contestável de um laudo
                        pericial. Ordem igual à do PDF. */}
                    <CampoTecnico
                      rotulo={porPrioridade ? "Hipótese de causa" : "Causa provável"}
                      valor={observacao.causa}
                      placeholder="Hipótese da causa da manifestação"
                      plano={plano}
                      planoDaRedacao="PERITO"
                      onChange={(v) => onUpdate(observacao.id, { causa: v })}
                    />

                    <CampoTecnico
                      rotulo="Recomendação"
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
              <p className="vt-ajuda">
                Este tipo de laudo registra o que foi constatado, sem causa e sem recomendação de reparo
                (ABNT NBR 13752:2024). O diagnóstico, a causa e a recomendação escritos antes ficam
                guardados, mas não entram no PDF.
              </p>
            )}

            {/* Pendências: perguntas que a IA levantou em vez de escrever
                alternativa no texto. Não é erro nem alarme — e nunca entra no PDF. */}
            {pendencias.length > 0 && (
              <div className="space-y-3 border border-fio border-l-[3px] border-l-aco bg-aco-100/60 p-4">
                <div>
                  <p className="flex items-center gap-1.5 text-[14px] font-medium text-tinta">
                    <HelpCircle className="h-4 w-4 text-aco" />
                    Para deixar este trecho mais preciso, responda:
                  </p>
                  <ul className="mt-2 space-y-1 text-[14px] text-cinza-800">
                    {pendencias.map((p, i) => (
                      <li key={i}>• {p}</li>
                    ))}
                  </ul>
                </div>
                {/*
                  Responder às pendências e reescrever a partir delas é do plano
                  Perito. Nos demais, as perguntas continuam visíveis — elas são
                  úteis por si só —, mas o campo de resposta dá lugar ao convite.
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
                      {enriquecendo ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                      Reescrever com estas informações
                    </Button>
                  </>
                ) : (
                  <p className="flex flex-wrap items-center gap-2 text-[14px] text-cinza-700">
                    Responda a estas perguntas no próprio texto acima, ou
                    <LinkPlanos className="font-display text-[11px] uppercase tracking-[0.12em] text-aco hover:text-aco-700">
                      reescreva automaticamente no Perito ou no laudo avulso →
                    </LinkPlanos>
                  </p>
                )}
              </div>
            )}
          </div>

          )}

          {/* ---------------------------------------------------------------- */}
          {!anexo && (
          <>
          {/*
            Classificação SEMPRE visível: a emissão depende dela (origem e
            natureza — IBAPE 2025, 5.4, e NBR 13752:2024, 7.3.3.4.5 — e o grau
            de risco ou a prioridade, onde a modalidade exige). Antes ficava
            dentro do resultado técnico, e quem só digitava não via o campo.
          */}
          <div className="space-y-5">
            <p className="vt-bloco-titulo">Classificação</p>

            {/* Criticidade é ato profissional do perito: disponível em todos
                os planos. Obrigatória só onde a modalidade a prevê. */}
            <Campo
              rotulo={porPrioridade ? "Prioridade" : "Grau de risco"}
              obrigatorio={perfil.grauRisco === "obrigatorio"}
              opcional={perfil.grauRisco === "opcional"}
              ajuda={
                observacao.criticidade && CRIT_INFO[observacao.criticidade]
                  ? `${
                      porPrioridade
                        ? PRIORIDADE_CRITERIO[CRIT_INFO[observacao.criticidade].patamar]
                        : CRIT_INFO[observacao.criticidade].criterio
                    }${
                      perfil.modalidade === "inspecao_predial" && !porPrioridade
                        ? ` (patamar ${CRIT_INFO[observacao.criticidade].patamar} — NBR 16747)`
                        : ""
                    }`
                  : perfil.grauRisco === "opcional"
                    ? "Classifique só se quiser sinalizar risco ao usuário."
                    : undefined
              }
            >
              <div className="vt-seg" role="radiogroup">
                {CRITICIDADES.map((c) => {
                  const marcado = observacao.criticidade === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={marcado}
                      // Clicar de novo desmarca: equivale ao "Selecione…" de antes.
                      onClick={() =>
                        onUpdate(observacao.id, {
                          criticidade: marcado ? undefined : c,
                          criticidadeOrigem: "perito",
                        })
                      }
                    >
                      <span className="inline-flex items-center gap-2">
                        <span aria-hidden className="h-2.5 w-2.5 shrink-0" style={{ background: COR_ESCALA[c] }} />
                        {rotuloEscala(c)}
                      </span>
                    </button>
                  );
                })}
              </div>
              {/* Anomalia gravada antes da correção de terminologia. */}
              {observacao.criticidade && !CRIT_INFO[observacao.criticidade] && (
                <p className="flex items-center gap-1.5 text-[13px] text-warning">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Classificada na escala anterior ({info?.label}). Remarque com{" "}
                  {porPrioridade ? "a prioridade" : "o grau de risco"} da norma.
                </p>
              )}
            </Campo>

            {/* Prazo de intervenção é juízo profissional, não tabela. Só onde
                há plano de prioridades: prazo é solução, e a constatação não
                prescreve solução. */}
            {perfil.planoPrioridades && (
              <Campo
                rotulo="Prazo de intervenção"
                htmlFor={`prazo-${observacao.id}`}
                ajuda={
                  observacao.prazoIntervencao?.trim()
                    ? `Prazo definido por você — substitui o padrão ${porPrioridade ? "da prioridade" : "do grau de risco"}.`
                    : observacao.criticidade
                      ? `Em branco, o laudo usa "${PRAZO_PADRAO[observacao.criticidade]}".`
                      : `Sem ${porPrioridade ? "prioridade" : "grau de risco"}, o plano de prioridades registra “A definir”.`
                }
              >
                <Input
                  id={`prazo-${observacao.id}`}
                  value={observacao.prazoIntervencao ?? ""}
                  placeholder={
                    observacao.criticidade
                      ? `Padrão: ${PRAZO_PADRAO[observacao.criticidade]}`
                      : `Defina ${porPrioridade ? "a prioridade" : "o grau de risco"} ou escreva o prazo`
                  }
                  onChange={(e) => onUpdate(observacao.id, { prazoIntervencao: e.target.value || undefined })}
                />
              </Campo>
            )}

            {perfil.classificaOrigem && (
              <div className={cn("grid gap-x-6 gap-y-5", perfil.classificaNatureza && "sm:grid-cols-2")}>
                <Campo
                  rotulo="Origem"
                  htmlFor={`origem-${observacao.id}`}
                  obrigatorio
                  ajuda={observacao.origem ? ORIGEM_INFO[observacao.origem].ajuda : undefined}
                >
                  <select
                    id={`origem-${observacao.id}`}
                    value={observacao.origem ?? ""}
                    onChange={(e) =>
                      onUpdate(observacao.id, { origem: (e.target.value || undefined) as Origem | undefined })
                    }
                  >
                    <option value="">Selecione…</option>
                    {origensDoTipo(tipoLaudo).map((o) => (
                      <option key={o} value={o}>
                        {ORIGEM_INFO[o].label}
                      </option>
                    ))}
                  </select>
                </Campo>
                {perfil.classificaNatureza && (
                  <Campo
                    rotulo="Natureza"
                    htmlFor={`natureza-${observacao.id}`}
                    obrigatorio
                    ajuda={observacao.natureza ? NATUREZA_INFO[observacao.natureza].ajuda : undefined}
                  >
                    <select
                      id={`natureza-${observacao.id}`}
                      value={observacao.natureza ?? ""}
                      onChange={(e) =>
                        onUpdate(observacao.id, {
                          natureza: (e.target.value || undefined) as Natureza | undefined,
                        })
                      }
                    >
                      <option value="">Selecione…</option>
                      {NATUREZAS.map((n) => (
                        <option key={n} value={n}>
                          {NATUREZA_INFO[n].label}
                        </option>
                      ))}
                    </select>
                  </Campo>
                )}
              </div>
            )}
          </div>

          {/* Campo "NBR aplicável" removido: norma citada errada num laudo
              assinado custa mais do que a referência agrega. */}
          </>
          )}
        </div>
      )}
    </article>
  );
}

/** "820 KB", "2,4 MB" — um PDF pequeno não aparece como "0,0 MB". */
function tamanhoArquivo(bytes: number): string {
  if (bytes < 100 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

/** Cor do marcador de cada grau — cor de ESTADO, nunca de marca. */
const COR_ESCALA: Record<string, string> = {
  critico: "#a33a34",
  medio: "#b5761f",
  minimo: "#2f7d4f",
};

/**
 * Campo técnico do resultado: sempre editável, com selo indicando em qual
 * plano a redação vem pronta.
 *
 * Esta é a regra do produto: o plano limita a assistência, nunca o documento.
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
    <Campo rotulo={rotulo} direita={!temRedacao ? <SeloPlano planoNecessario={planoDaRedacao} /> : undefined}>
      <AutoTextarea
        value={valor ?? ""}
        placeholder={temRedacao ? placeholder : `${placeholder} (escreva aqui)`}
        onChange={(e) => onChange(e.target.value)}
      />
    </Campo>
  );
}
