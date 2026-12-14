import puppeteer from "puppeteer";
import axios from "axios";
import type { Plano, TipoLaudo } from "@prisma/client";
import { NOME_LAUDO, textosDoLaudo } from "./textosFixos.js";
import { camposPreenchidos, valorResposta } from "./camposTemplate.js";
import { grauRiscoGeral, PATAMAR_NBR, ROTULO as ROTULO_CRITICIDADE } from "../lib/criticidade.js";
import { contextoNormativo } from "../lib/contextoNormativo.js";
import { normalizarNivel } from "../lib/nivelInspecao.js";
import { planoDePrioridades, resumirAnomalia } from "../lib/prioridades.js";
import { montarLimitacoes } from "../lib/limitacoes.js";
import { lerCroqui, parametrosCroqui, VERSAO_CROQUI_MANUAL, type Croqui } from "../lib/croqui.js";
import { COR_PADRAO, identidadeDoPdf, VERSAO_IDENTIDADE_PDF, type Identidade } from "../lib/identidade.js";
import { constatacoesDocumentais } from "../lib/constatacoesDocumentais.js";
import { dataDaEmissao, emissaoDe, LAYOUT_VERSION } from "../lib/emissao.js";
import { perfilParaRender, rotuloNumerado, type PerfilLaudo } from "../lib/modalidade.js";
import { GRAU_RISCO_CRITERIO } from "../lib/contextoNormativo.js";
import { normalizarCriticidade } from "../lib/criticidade.js";
import { requisicaoPdfPermitida } from "../lib/urlsImagem.js";
import { fotoParaPdf } from "../lib/fotoPdf.js";
import { CSS_TEXTO_FORMATADO, textoFormatado } from "../lib/textoFormatado.js";
import { documentosDoLaudo, juntarDocumentos, type DocumentoAnexo } from "../lib/anexosPdf.js";
import { lerPdf } from "../lib/armazenamentoPdf.js";
import {
  capitulosDoLaudo,
  credencialPericial,
  ehAnexo,
  lerQuesitos,
  linhaRelacaoAnexo,
  quesitosPorParte,
  romano,
  textoEncerramento,
  tituloAnexos,
} from "../lib/pericial.js";
import { criarFilaUnica } from "../lib/filaUnica.js";
import {
  ASPECTOS_MANUTENCAO,
  FONTE_IBAPE_2025,
  PATAMAR_CRITERIO,
  rotuloPrioridade,
} from "../lib/inspecao2025.js";
import {
  DEFINICAO_NATUREZA,
  DEFINICAO_ORIGEM,
  ehNatureza,
  ehOrigem,
  ROTULO_NATUREZA,
  ROTULO_ORIGEM,
} from "../lib/classificacao.js";

/**
 * Versão de layout com que o documento é renderizado: a da emissão, se o laudo
 * já foi emitido; a vigente, caso contrário. Mudanças de conteúdo do PDF ficam
 * atrás desta versão para que reabrir um laudo assinado não mude o texto dele.
 */
/**
 * v14: o registro já costuma vir com a sigla ("CREA-DF 12345/D", "ART 0700…"):
 * nesse caso sai como digitado, sem "CREA/CAU nº" na frente.
 */
export function comSigla(valor: string, sigla: RegExp, rotulo: string, versao: number): string {
  const v = valor.trim();
  return versao >= 14 && sigla.test(v) ? v : `${rotulo} ${v}`;
}
export const SIGLA_CREA = /^(crea|cau)\b/i;
export const SIGLA_ART = /^(art|rrt)\b/i;

/** Título do item. v14: na inspeção e nas patologias, a falha é "Falha 03". */
export function rotuloDoItem(perfil: PerfilLaudo, i: number, origem: unknown, versao: number): string {
  if (versao >= 14 && perfil.rotuloItem === "Anomalia" && typeof origem === "string" && origem.startsWith("falha_")) {
    return `Falha ${String(i + 1).padStart(2, "0")}`;
  }
  return rotuloNumerado(perfil, i);
}

/** v14: local igual ao próprio título (locação: "Sala") não se repete. */
const mesmoTexto = (a?: string, b?: string) =>
  Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

function versaoDoLayout(laudo: { conteudoGerado?: unknown }): number {
  return emissaoDe(laudo.conteudoGerado)?.layoutVersion ?? LAYOUT_VERSION;
}

/**
 * Primeira letra maiúscula. Texto que vai cru para o laudo ("piso da garagem
 * com fissuras…") não começa frase em minúscula num documento assinado. Não
 * altera nenhuma palavra.
 */
/**
 * Legenda sem "Figura"/"Foto" no início: o documento já imprime "Figura N —".
 * A IA às vezes começava por "Figura registra…", e saía "Figura 1 — Figura registra…".
 */
export function legendaLimpa(t: string | undefined | null): string {
  const s = (t ?? "").trim().replace(/^(figura|foto(grafia)?|imagem)\s*(n?º?\s*\d+)?\s*[—–:-]?\s*/i, "");
  return s ? capitalizar(s) : "Registro fotográfico";
}

/**
 * Data e hora da foto para a legenda: "2026-11-09T14:32:05" → "09/11/2026, 14:32".
 * Hora local da câmera, sem fuso — é como o EXIF a registra.
 */
export function dataHoraFoto(iso: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}, ${m[4]}:${m[5]}` : null;
}

export function capitalizar(t: string): string {
  const s = t.trimStart();
  return s ? s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1) : s;
}

/**
 * Número impresso no documento. Em revisão traz o sufixo (IP-2026-002-R2),
 * para que duas emissões nunca circulem sob a mesma identificação.
 */
function numeroExibido(laudo: { numeroLaudo: string | null; conteudoGerado?: unknown }): string {
  return emissaoDe(laudo.conteudoGerado)?.numeroExibido || laudo.numeroLaudo || "—";
}

function revisaoDe(laudo: { conteudoGerado?: unknown }): number {
  return emissaoDe(laudo.conteudoGerado)?.revisao ?? 1;
}

/**
 * Feature flag (padrão: ligado) — permite rollback sem deploy.
 * Unifica o vocabulário de risco no PDF: imprime a maior criticidade
 * classificada nas anomalias em vez do "Grau" preenchido à mão, e mostra o
 * badge de criticidade em todos os planos (a classificação é ato profissional
 * do perito, não recurso pago).
 */
export const FLAG_CRITICIDADE_UNIFICADA =
  (process.env.FLAG_PDF_CRITICIDADE_UNIFICADA ?? "true") !== "false";

/**
 * Feature flag (padrão: ligado) — nomeia as fichas como "Anomalia NN" e
 * acrescenta sistema/ambiente ao título.
 *
 * A conclusão passou a referenciar "Anomalia 01" (Fase 1); manter "Observação 1"
 * na ficha deixaria o documento se referindo a si mesmo com dois nomes.
 */
export const FLAG_ANOMALIA_NUMERADA =
  (process.env.FLAG_PDF_ANOMALIA_NUMERADA ?? "true") !== "false";

/**
 * Feature flag (padrão: ligado) — layout e conteúdo da Fase 4.
 *
 * Cabeçalho/rodapé corridos, ficha de anomalia com blocos rotulados e chips de
 * normas, quadro-resumo, plano de prioridades, limitações e ressalvas,
 * constatações documentais. `FLAG_PDF_V2=false` volta ao layout anterior sem
 * deploy.
 */
export const FLAG_PDF_V2 = (process.env.FLAG_PDF_V2 ?? "true") !== "false";

interface ObservacaoPdf {
  id?: string;
  /** Classificação quanto à origem e à natureza (layout v8). */
  origem?: string;
  natureza?: string;
  texto?: string;
  textoEnriquecido?: string;
  diagnostico?: string;
  causa?: string;
  criticidade?: string;
  /** Título escrito pelo perito. Sem IA. */
  titulo?: string;
  /** Rótulo congelado na emissão — vence a tabela vigente. */
  criticidadeLabel?: string;
  recomendacao?: string;
  referenciaNBR?: string;
  imagemUrl?: string;
  /** Fotos adicionais além da principal. */
  imagens?: { url: string; legenda?: string; data?: string }[];
  /** Data e hora da foto principal (layout v9). */
  dataFoto?: string;
  legenda?: string;
  sistema?: string;
  ambiente?: string;
  normasAplicaveis?: string[];
  prazoIntervencao?: string;
}

/** Bloco gerado/editado pelo perito que acompanha o laudo. */
interface ConteudoGerado {
  conclusao?: string;
  limitacoes?: string;
  artRrt?: string;
  constatacoesRemovidas?: string[];
}

export interface LaudoCompleto {
  numeroLaudo: string | null;
  tipo: TipoLaudo;
  cliente: string;
  cpfCnpj: string | null;
  endereco: string;
  dataVistoria: Date;
  latitude: number | null;
  longitude: number | null;
  respostasTemplate: unknown;
  conteudoGerado: unknown;
  observacoes: unknown;
  usuario: {
    nome: string | null;
    crea: string | null;
    /** Graduação ("Engenheiro Civil"). Impressa a partir da v7. */
    formacao?: string | null;
    logoUrl?: string | null;
    carimboUrl?: string | null;
    /** Emissão em nome de pessoa jurídica (plano Profissional+). */
    empresaNome?: string | null;
    empresaCnpj?: string | null;
    empresaRegistro?: string | null;
    emitirComoEmpresa?: boolean | null;
    /** Identidade do PDF (v15, Profissional+). */
    corMarca?: string | null;
    contatoTelefone?: string | null;
    contatoEmail?: string | null;
    contatoSite?: string | null;
    contatoEndereco?: string | null;
  };
}

/**
 * Quem emite o laudo.
 *
 * Mesmo emitido em nome da empresa, a assinatura continua sendo da pessoa
 * física habilitada — a responsabilidade técnica é dela, não da PJ. A empresa
 * entra como emitente, acima da linha de assinatura.
 */
function emitente(
  u: LaudoCompleto["usuario"],
  plano: Plano,
): { empresa: { nome: string; cnpj?: string; registro?: string } | null } {
  const habilitado = RANK[plano] >= RANK.PROFISSIONAL;
  const nome = u.empresaNome?.trim();
  if (!habilitado || !u.emitirComoEmpresa || !nome) return { empresa: null };
  return {
    empresa: {
      nome,
      cnpj: u.empresaCnpj?.trim() || undefined,
      registro: u.empresaRegistro?.trim() || undefined,
    },
  };
}

const RANK: Record<Plano, number> = { GRATUITO: 0, PROFISSIONAL: 1, PERITO: 2 };

/**
 * Rótulos impressos. A escala vigente é a da Norma IBAPE (2012); os quatro
 * valores antigos ficam para que laudos gravados antes da correção continuem
 * renderizando com o vocabulário em que foram escritos.
 */
const CRIT: Record<string, { label: string; bg: string; cor: string }> = {
  critico: { label: "CRÍTICO", bg: "#fee2e2", cor: "#991b1b" },
  medio: { label: "MÉDIO", bg: "#fef3c7", cor: "#92400e" },
  minimo: { label: "MÍNIMO", bg: "#d1fae5", cor: "#065f46" },
  // Escala anterior
  baixa: { label: "BAIXA", bg: "#d1fae5", cor: "#065f46" },
  media: { label: "MÉDIA", bg: "#fef3c7", cor: "#92400e" },
  alta: { label: "ALTA", bg: "#ffedd5", cor: "#9a3412" },
  critica: { label: "CRÍTICA", bg: "#fee2e2", cor: "#991b1b" },
};

/**
 * Rótulo a imprimir para uma anomalia.
 *
 * O rótulo congelado na emissão VENCE a tabela vigente: laudo já assinado não
 * muda de vocabulário porque a escala do produto mudou depois.
 */
export function rotuloCriticidade(
  obs: { criticidade?: string; criticidadeLabel?: string },
  perfil?: PerfilLaudo,
): string | null {
  // v11, inspeção predial: patamar de prioridade (IBAPE 2025, 5.6). Vem da
  // chave, não do rótulo congelado — a escala é definida pela versão do
  // layout, que também fica congelada na emissão.
  if (perfil?.escalaRisco === "prioridade") {
    const k = normalizarCriticidade(obs.criticidade);
    return k ? rotuloPrioridade(k).toUpperCase() : null;
  }
  if (obs.criticidadeLabel) return obs.criticidadeLabel.toUpperCase();
  const c = obs.criticidade?.toLowerCase();
  return c && CRIT[c] ? CRIT[c].label : null;
}

/**
 * v17: o texto dos itens mantém parágrafos e quebras de linha. Antes, um texto
 * de vários parágrafos (ou um laudo inteiro colado no item) saía no PDF como um
 * bloco corrido — "4. METODOLOGIA A elaboração...". Linhas em branco repetidas
 * viram uma só.
 */
const VERSAO_QUEBRAS_TEXTO = 17;
/** v18: subtítulos, listas e tabelas no texto do perito (lib/textoFormatado.ts). */
const VERSAO_TEXTO_FORMATADO = 18;

export function comQuebras(texto: string | null | undefined): string {
  const limpo = String(texto ?? "")
    .replace(/\r\n?/g, "\n")
    .trim()
    .replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, "\n\n");
  return esc(limpo).replace(/\n/g, "<br>");
}

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dataBR(d: Date): string {
  return new Date(d).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

/**
 * "14 de agosto de 2026" — praxe no encerramento de laudo.
 * No fuso de Brasília: o servidor roda em UTC, e uma emissão às 22h já seria o
 * dia seguinte.
 */
function dataPorExtenso(d: Date): string {
  return new Date(d).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const UFS = new Set([
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
]);

/**
 * "Cidade - UF" para o local de emissão, extraído do endereço da vistoria.
 *
 * A versão anterior procurava o primeiro trecho com duas maiúsculas e devolvia
 * só ele — em "Brasília - DF, 70336-000, Brasil" isso dava "DF", a UF sozinha,
 * e o laudo terminava com um "DF," solto acima da assinatura.
 *
 * Agora localiza a UF e usa o trecho ANTERIOR como cidade. Sem UF reconhecível
 * não se inventa cidade: devolve string vazia e o bloco de data sai sem local.
 */
export function cidadeDoEndereco(endereco: string): string {
  const partes = endereco
    .split(/[,\n]|\s-\s|\s\/\s/)
    .map((p) => p.trim())
    .filter(Boolean);

  const iUf = partes.findIndex((p) => UFS.has(p.toUpperCase()));
  if (iUf > 0) {
    const cidade = partes[iUf - 1]
      .replace(/\d{5}-?\d{3}/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cidade && !/^\d+$/.test(cidade)) return `${cidade} - ${partes[iUf].toUpperCase()}`;
  }

  // "Brasília/DF" sem espaços ao redor da barra.
  const colado = endereco.match(/([A-Za-zÀ-ú][A-Za-zÀ-ú\s.']{2,})\/([A-Z]{2})\b/);
  if (colado && UFS.has(colado[2])) return `${colado[1].trim()} - ${colado[2]}`;

  return "";
}

/**
 * Mapa do imóvel. Com `obra` (cautelar, v10), vira o croqui exigido pela norma
 * do IBAPE/SP (7-g): imóvel vistoriado (V) e obra (O) no mesmo mapa, sem
 * centro nem zoom fixos — o Static Maps enquadra os dois marcadores e
 * geocodifica o endereço da obra.
 */
async function mapaBase64(
  lat: number | null,
  lng: number | null,
  obra?: string | null,
  croqui?: Croqui | null,
): Promise<string | null> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  try {
    const qs = croqui ? parametrosCroqui(croqui) : new URLSearchParams({ size: "600x300", maptype: "roadmap" });
    qs.set("key", key);
    if (croqui) {
      // Enquadramento e marcadores exatamente como o perito marcou.
    } else if (lat == null || lng == null) {
      return null;
    } else if (obra) {
      qs.append("markers", `color:blue|label:V|${lat},${lng}`);
      qs.append("markers", `color:red|label:O|${obra}`);
    } else {
      qs.set("center", `${lat},${lng}`);
      qs.set("zoom", "17");
      qs.append("markers", `color:red|${lat},${lng}`);
    }
    const { data } = await axios.get(`https://maps.googleapis.com/maps/api/staticmap?${qs}`, {
      responseType: "arraybuffer",
    });
    return `data:image/png;base64,${Buffer.from(data).toString("base64")}`;
  } catch {
    return null;
  }
}

function obsHtml(
  obs: ObservacaoPdf,
  i: number,
  plano: Plano,
  numeroFigura: number,
  versao: number,
  perfil: PerfilLaudo,
): string {
  // v4+: imprime todo campo preenchido. O plano define se a IA REDIGE o campo,
  // não se o texto que o perito escreveu à mão entra no documento — antes o
  // editor aceitava o diagnóstico no Gratuito e o PDF o descartava calado.
  // Emissões anteriores mantêm a regra com que foram assinadas.
  const tudo = versao >= 4;
  // v17: parágrafos e quebras de linha do perito chegam ao PDF.
  // v18: subtítulos, listas e tabelas coladas do Word (lib/textoFormatado.ts).
  const textoDoPerito = (t: string | undefined) =>
    versao >= VERSAO_TEXTO_FORMATADO
      ? textoFormatado(t)
      : versao >= VERSAO_QUEBRAS_TEXTO
        ? comQuebras(t ?? "")
        : esc(t);
  // v6: na constatação a norma veda causa e solução (NBR 13752:2024, 6.4.1) —
  // diagnóstico, causa e recomendação não entram, mesmo se escritos antes.
  const causal = perfil.analiseCausal;
  const prof = causal && (tudo || RANK[plano] >= RANK.PROFISSIONAL);
  const perito = causal && (tudo || RANK[plano] >= RANK.PERITO);
  const mostraCriticidadeLegado = RANK[plano] >= RANK.PERITO;
  const nivel = obs.criticidade?.toLowerCase();
  const base = nivel ? CRIT[nivel] : null;
  // Rótulo congelado vence; cores seguem a chave, que não muda.
  const crit = base ? { ...base, label: rotuloCriticidade(obs, perfil) ?? base.label } : null;

  const item = (label: string, texto: string) =>
    `<div class="obs-item"><span class="obs-label">${label}:</span> <span class="obs-texto">${esc(texto)}</span></div>`;

  // O título é escrito pelo perito. Sistema e ambiente descem para uma linha
  // secundária: são contexto, não identificação da anomalia.
  const nomeDado = obs.titulo?.trim();
  const contexto = [obs.sistema, versao >= 14 && mesmoTexto(obs.ambiente, nomeDado) ? "" : obs.ambiente]
    .filter(Boolean)
    .join(" · ");
  const titulo = FLAG_ANOMALIA_NUMERADA
    ? `${rotuloDoItem(perfil, i, obs.origem, versao)}${nomeDado ? ` — ${esc(nomeDado)}` : ""}`
    : `Observação ${i + 1}`;

  const mostraCriticidade = FLAG_CRITICIDADE_UNIFICADA ? crit : mostraCriticidadeLegado && crit;
  const capV = (t: string) => (tudo ? capitalizar(t) : t);
  const constatacao = tudo
    ? capitalizar(obs.textoEnriquecido || obs.texto || "")
    : obs.textoEnriquecido || obs.texto;

  // --- Layout anterior (flag desligada) -------------------------------------
  if (!FLAG_PDF_V2) {
    return `
  <div class="obs">
    <div class="obs-numero">${titulo}</div>
    <div class="obs-constatacao"><p>${esc(obs.textoEnriquecido || obs.texto)}</p></div>
    ${prof && obs.diagnostico ? item("Diagnóstico", obs.diagnostico) : ""}
    ${perito && obs.causa ? item("Causa provável", obs.causa) : ""}
    ${prof && obs.recomendacao ? item("Recomendação", obs.recomendacao) : ""}
    ${mostraCriticidade ? `<div class="obs-criticidade criticidade-${nivel}">Criticidade: ${crit!.label}</div>` : ""}
    ${perito && obs.referenciaNBR ? item("Norma aplicável", obs.referenciaNBR) : ""}
    ${
      obs.imagemUrl
        ? `<div class="obs-foto"><img src="${esc(obs.imagemUrl)}" /><p class="foto-legenda">Figura ${numeroFigura} — ${esc(obs.legenda || "Registro fotográfico")}</p></div>`
        : ""
    }
  </div>`;
  }

  // --- Ficha de anomalia (Fase 4.2) -----------------------------------------
  // Blocos rotulados com fundo leve e rótulo lateral, em vez de parágrafos
  // corridos indiferenciados. Criticidade vai na barra de título, não como
  // última linha de texto.
  const bloco = (label: string, texto: string) => `
    <div class="ficha-bloco">
      <div class="ficha-rotulo">${label}</div>
      <div class="ficha-texto">${textoDoPerito(texto)}</div>
    </div>`;

  // Chips de NBR removidos do documento: norma citada errada num laudo
  // assinado custa mais do que a referência agrega. Quando o perito quiser
  // citar norma, ela vai no texto, sob responsabilidade dele.

  // Fotos: a principal mais as adicionais, numeradas em sequência.
  const fotos = [
    ...(obs.imagemUrl ? [{ url: obs.imagemUrl, legenda: obs.legenda, data: obs.dataFoto }] : []),
    ...(obs.imagens ?? []),
  ];

  return `
  <div class="ficha">
    <div class="ficha-barra">
      <span class="ficha-titulo">${titulo}${contexto ? `<span class="ficha-contexto">${esc(contexto)}</span>` : ""}</span>
      ${mostraCriticidade ? `<span class="ficha-badge criticidade-${nivel}">${crit!.label}</span>` : ""}
    </div>
    <div class="ficha-corpo">
      <div class="ficha-constatacao">${textoDoPerito(constatacao)}</div>
      ${prof && obs.diagnostico ? bloco("Diagnóstico", capV(obs.diagnostico)) : ""}
      ${perito && obs.causa ? bloco(perfil.escalaRisco === "prioridade" ? "Hipótese de causa" : "Causa provável", capV(obs.causa)) : ""}
      ${(() => {
        const partes = [
          perfil.classificaOrigem && ehOrigem(obs.origem) ? `Origem: ${ROTULO_ORIGEM[obs.origem]}` : "",
          perfil.classificaNatureza && ehNatureza(obs.natureza) ? `Natureza: ${ROTULO_NATUREZA[obs.natureza]}` : "",
        ].filter(Boolean);
        return partes.length ? bloco("Classificação", partes.join(" · ")) : "";
      })()}
      ${prof && obs.recomendacao ? bloco("Recomendação", capV(obs.recomendacao)) : ""}
      ${
        fotos.length
          ? `<div class="fotos-grid${fotos.length > 1 ? " multi" : ""}">${fotos
              .map(
                (f, k) =>
                  `<figure class="obs-foto"><img src="${esc(fotoParaPdf(f.url, versao))}" /><figcaption class="foto-legenda">Figura ${numeroFigura + k} — ${esc(tudo ? legendaLimpa(f.legenda) : f.legenda || "Registro fotográfico")}${versao >= 9 && dataHoraFoto(f.data) ? ` <span class="foto-data">(foto de ${dataHoraFoto(f.data)})</span>` : ""}</figcaption></figure>`,
              )
              .join("")}</div>`
          : ""
      }
    </div>
  </div>`;
}

/** Campos da inspeção predial 2025 com seção própria (fora da caracterização). */
const IDS_IP_2025 = [
  "documentosSolicitados",
  "analiseDocumentacao",
  "sistemasNaoInspecionados",
  ...ASPECTOS_MANUTENCAO.map((a) => a.id),
  "manutencaoObservacoes",
  "usoSistemas",
  "usoObservacoes",
  "periodicidadeProximaInspecao",
  "responsavelLegal",
  "equipe",
];

/** Linhas da identificação da inspeção predial 2025 (5.9-a e c). */
function ip2025Ident(laudo: LaudoCompleto, versao: number): string {
  if (laudo.tipo !== "INSPECAO_PREDIAL" || versao < 11) return "";
  const r = (laudo.respostasTemplate as Record<string, unknown> | null) ?? null;
  const linha = (rotulo: string, id: string) => {
    const v = valorResposta(r, id);
    return v ? `<tr><td class="k">${rotulo}</td><td colspan="3">${esc(v).split("\n").join("<br>")}</td></tr>` : "";
  };
  return linha("Responsável legal pela edificação", "responsavelLegal") + linha("Equipe da inspeção", "equipe");
}

/**
 * Laudo pericial: atuação, finalidade, processo, partes e objeto na
 * identificação (NBR 13752:2024, 7.3.3.4.8-a a c; IBAPE/SP 2002, 6.3.1:
 * Tribunal ou Vara e número dos autos).
 */
function pericialIdent(laudo: LaudoCompleto): string {
  if (laudo.tipo !== "LAUDO_PERICIAL") return "";
  const r = (laudo.respostasTemplate as Record<string, unknown> | null) ?? null;
  const v = (id: string) => esc(valorResposta(r, id)).split("\n").join("<br>");
  const linha = (rotulo: string, id: string) =>
    valorResposta(r, id) ? `<tr><td class="k">${rotulo}</td><td colspan="3">${v(id)}</td></tr>` : "";
  const atuacao = valorResposta(r, "papelPerito");
  const finalidade = valorResposta(r, "finalidade");
  return (
    linha("Descrição do objeto", "objetoPericia") +
    (atuacao || finalidade
      ? `<tr><td class="k">Atuação</td><td>${v("papelPerito") || "—"}</td><td class="k">Finalidade</td><td>${v("finalidade") || "—"}</td></tr>`
      : "") +
    linha("Processo", "processo") +
    linha("Juízo / Tribunal", "juizo") +
    linha("Partes", "partes") +
    linha("Data(s) dos eventos", "datasEventos")
  );
}

interface EntradaPericial {
  respostas: Record<string, unknown> | null;
  observacoes: ObservacaoPdf[];
  anexosFoto: ObservacaoPdf[];
  plano: Plano;
  versao: number;
  perfil: PerfilLaudo;
  htmlClassificacao: string;
  criterioGrau: string;
  ressalvasPadrao: string;
  artRrt?: string;
  figurasOcorrencias: number;
  /** Documentos em PDF juntados ao fim, por numeral do anexo (lib/anexosPdf.ts). */
  documentos: Map<string, DocumentoAnexo>;
}

/**
 * Seções do laudo pericial: os capítulos na ordem do perito; as fichas das
 * ocorrências e as respostas aos quesitos dentro dos capítulos próprios;
 * depois os anexos fotográficos, a relação de anexos e o encerramento.
 */
function secoesPericial(e: EntradaPericial): { titulo: string; html: string }[] {
  const quesitos = lerQuesitos(e.respostas);
  const secoes: { titulo: string; html: string }[] = [];
  const temOcorrencias = e.observacoes.length > 0;

  // Figuras das fichas em sequência, só entre as ocorrências.
  const figuraDe: number[] = [];
  let fig = 0;
  e.observacoes.forEach((o, i) => {
    const qtd = (o.imagemUrl ? 1 : 0) + (o.imagens?.length ?? 0);
    figuraDe[i] = qtd ? fig + 1 : 0;
    fig += qtd;
  });

  const fichas = () =>
    `${e.htmlClassificacao}${e.criterioGrau}${e.observacoes
      .map((o, i) => obsHtml(o, i, e.plano, figuraDe[i], e.versao, e.perfil))
      .join("")}`;

  const htmlQuesitos = () =>
    quesitosPorParte(quesitos)
      .map(
        (g) =>
          `<p class="tx-subtitulo">${esc(g.titulo)}</p>${g.quesitos
            .map(
              (q, k) =>
                `<div class="quesito"><p class="quesito-pergunta"><strong>Quesito ${k + 1}:</strong> ${esc(q.quesito)}</p><div class="quesito-resposta"><strong>Resposta:</strong> ${
                  q.resposta ? textoFormatado(q.resposta) : "<em>Sem resposta.</em>"
                }</div></div>`,
            )
            .join("")}`,
      )
      .join("");

  const lista = capitulosDoLaudo(e.respostas, { temOcorrencias, temQuesitos: quesitos.length > 0 });

  for (const c of lista) {
    const numero = String(secoes.length + 1);
    const texto = c.texto.trim()
      ? textoFormatado(c.texto, c.numeroOriginal ? { renumerar: { de: c.numeroOriginal, para: numero } } : {})
      : "";
    let html = texto;
    if (c.chave === "ocorrencias") html += temOcorrencias ? fichas() : "";
    if (c.chave === "quesitos") html += htmlQuesitos();
    // Pressupostos e ressalvas são item mínimo (7.3.3.4.8-d): sem texto do
    // perito, entram as ressalvas padrão do Vistorin.
    if (c.chave === "pressupostos" && !texto) html = e.ressalvasPadrao;
    if (!html.trim()) continue;
    secoes.push({ titulo: c.titulo, html });
  }

  // Anexos fotográficos (CPC, art. 473, § 3º): figuras numeradas por anexo.
  let figurasAnexos = 0;
  if (e.anexosFoto.length) {
    const html = e.anexosFoto
      .map((a, i) => {
        const r = romano(i + 1);
        const fotos = [
          ...(a.imagemUrl ? [{ url: a.imagemUrl, legenda: a.legenda, data: a.dataFoto }] : []),
          ...(a.imagens ?? []),
        ];
        figurasAnexos += fotos.length;
        const descricao = (a.textoEnriquecido || a.texto || "").trim();
        const doc = e.documentos.get(r);
        return `<div class="anexo-pericial"><p class="tx-subtitulo">Anexo ${r} — ${esc(a.titulo?.trim() || "Registro fotográfico")}</p>${
          descricao ? textoFormatado(descricao) : ""
        }${
          doc
            ? `<p class="texto"><em>Documento em PDF juntado ao final deste laudo, após a assinatura: ${esc(doc.nome)} (${doc.paginas} ${doc.paginas === 1 ? "página" : "páginas"}).</em></p>`
            : ""
        }${
          fotos.length
            ? `<div class="fotos-grid${fotos.length > 1 ? " multi" : ""}">${fotos
                .map(
                  (f, k) =>
                    `<figure class="obs-foto"><img src="${esc(fotoParaPdf(f.url, e.versao))}" /><figcaption class="foto-legenda">Figura ${r}.${k + 1} — ${esc(
                      legendaLimpa(f.legenda) || "Registro fotográfico",
                    )}${dataHoraFoto(f.data) ? ` <span class="foto-data">(foto de ${dataHoraFoto(f.data)})</span>` : ""}</figcaption></figure>`,
                )
                .join("")}</div>`
            : ""
        }</div>`;
      })
      .join("");
    secoes.push({ titulo: tituloAnexos(e.documentos.size > 0), html });
  }

  // Relação de anexos (7.3.3.4.8-o) e encerramento (IBAPE/SP 2002, 8.7).
  const relacao = [
    ...e.anexosFoto.map((a, i) => linhaRelacaoAnexo(a, i, e.documentos.get(romano(i + 1))?.paginas)),
    e.artRrt?.trim() ? `Anotação ou Registro de Responsabilidade Técnica nº ${e.artRrt.trim()}.` : "",
  ].filter(Boolean);
  if (relacao.length)
    secoes.push({
      titulo: "Relação de Anexos",
      html: `<ul class="lista-limitacoes">${relacao.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>`,
    });

  secoes.push({
    titulo: "Encerramento",
    html: `<p class="texto">${esc(
      textoEncerramento({
        capitulos: secoes.length + 1,
        figuras: e.figurasOcorrencias + figurasAnexos,
        anexos: e.anexosFoto.length,
        temDocumento: e.documentos.size > 0,
      }),
    )}</p>`,
  });
  return secoes;
}

/** Endereço da obra para o croqui: só na cautelar emitida a partir da v10. */
function enderecoObraDoCroqui(laudo: LaudoCompleto): string | null {
  if (laudo.tipo !== "VISTORIA_CAUTELAR" || versaoDoLayout(laudo) < 10) return null;
  const respostas = (laudo.respostasTemplate as Record<string, unknown> | null) ?? null;
  return valorResposta(respostas, "enderecoObra") || null;
}

/** v13: croqui com V e O posicionados pelo perito (ver lib/croqui.ts). */
function croquiManual(laudo: LaudoCompleto): Croqui | null {
  if (laudo.tipo !== "VISTORIA_CAUTELAR" || versaoDoLayout(laudo) < VERSAO_CROQUI_MANUAL) return null;
  const respostas = (laudo.respostasTemplate as Record<string, unknown> | null) ?? null;
  return lerCroqui(respostas?.croqui);
}

/** O mapa do laudo é o croqui (V e O), não a localização simples. */
function ehCroqui(laudo: LaudoCompleto): boolean {
  return Boolean(croquiManual(laudo) || enderecoObraDoCroqui(laudo));
}

/** Identidade aplicada ao laudo: v15 em diante e plano Profissional+. */
function identidadeDoLaudo(laudo: LaudoCompleto, plano: Plano): Identidade | null {
  return identidadeDoPdf(laudo.usuario, versaoDoLayout(laudo) >= VERSAO_IDENTIDADE_PDF && RANK[plano] >= RANK.PROFISSIONAL);
}

/** Opções de renderização que não fazem parte do laudo. */
export interface OpcoesRender {
  /**
   * Prévia do laudo de teste (docs/nova-oferta.md): o documento completo, com
   * a marca "PRÉVIA" em todas as páginas. Não é emissão — nada é congelado
   * nem guardado — e não tem validade.
   */
  previa?: boolean;
}

export function montarHTML(laudo: LaudoCompleto, plano: Plano, mapa: string | null, opcoes: OpcoesRender = {}): string {
  const html = montarHTMLBase(laudo, plano, mapa, opcoes);
  // A cor da marca substitui o azul-marinho do documento (faixas de título,
  // cabeçalhos de tabela, fio do cabeçalho). Só ele: as cores de estado
  // (prioridade, grau de risco) não mudam.
  const id = identidadeDoLaudo(laudo, plano);
  return id && id.cor !== COR_PADRAO ? html.split(COR_PADRAO).join(id.cor) : html;
}

function montarHTMLBase(laudo: LaudoCompleto, plano: Plano, mapa: string | null, opcoes: OpcoesRender = {}): string {
  const versao = versaoDoLayout(laudo);
  const identidade = identidadeDoLaudo(laudo, plano);
  // v20: em nome próprio, o cabeçalho é timbre profissional — formação e
  // registro sob o nome (sozinho e grande, o nome parecia o título do laudo).
  const timbre =
    versao >= 20 && identidade?.nome && !emitente(laudo.usuario, plano).empresa
      ? [
          laudo.usuario.formacao?.trim(),
          laudo.usuario.crea?.trim() ? comSigla(laudo.usuario.crea, SIGLA_CREA, "CREA/CAU", versao) : null,
        ]
          .filter(Boolean)
          .join(" · ") || null
      : null;
  const perfil = perfilParaRender(laudo.tipo, versao);
  const ip2025 = laudo.tipo === "INSPECAO_PREDIAL" && versao >= 11;
  const identidadeImovel = (laudo.tipo === "VISTORIA_LOCACAO" || laudo.tipo === "ENTREGA_OBRA") && versao >= 12;
  const nome = NOME_LAUDO[laudo.tipo];
  const todosItens: ObservacaoPdf[] = Array.isArray(laudo.observacoes)
    ? (laudo.observacoes as ObservacaoPdf[])
    : [];
  // Laudo pericial: os itens da etapa 3 são ocorrências (fichas) ou anexos
  // fotográficos. Tudo o que é derivado das fichas (classificação, figuras,
  // quadro) considera só as ocorrências.
  const pericial = laudo.tipo === "LAUDO_PERICIAL";
  const observacoes = pericial ? todosItens.filter((o) => !ehAnexo(o)) : todosItens;
  const anexosFoto = pericial ? todosItens.filter(ehAnexo) : [];
  const respostas = (laudo.respostasTemplate as Record<string, unknown> | null) ?? null;
  const previa = Boolean(opcoes.previa);
  const marcaDagua = plano === "GRATUITO" && !previa;
  const { empresa } = emitente(laudo.usuario, plano);

  // Índice global de figuras. Cada anomalia recebe o número da PRIMEIRA foto;
  // as adicionais seguem a partir dele, então a sequência não tem buracos.
  const numeroFiguraDe: number[] = [];
  let figura = 0;
  observacoes.forEach((o, i) => {
    const qtd = (o.imagemUrl ? 1 : 0) + (o.imagens?.length ?? 0);
    numeroFiguraDe[i] = qtd ? figura + 1 : 0;
    figura += qtd;
  });
  const temFotos = figura > 0;
  const textos = textosDoLaudo(laudo.tipo, versao, {
    temFotos,
    ensaios: (Array.isArray(respostas?.ensaiosRealizados) ? respostas!.ensaiosRealizados : []).some(
      (m) => typeof m === "string" && !/inspe[cç][aã]o visual/i.test(m),
    ),
    anamnese: Boolean(valorResposta(respostas, "anamnese")),
    metodos: Array.isArray(respostas?.metodologiaUtilizada)
      ? (respostas!.metodologiaUtilizada as unknown[]).map(String).filter(Boolean)
      : [],
  });
  // Respostas de texto livre também vão cruas para o documento.
  const cap = (t: string) => (versao >= 4 ? capitalizar(t) : t);

  // Campos que ganham seção própria (não repetir na Caracterização)
  const idsVcCondicoes = [
    "estadoGeral",
    "estadoConservacao",
    "nivelVistoria",
    "existeFissuras",
    "existeInfiltracoes",
    "existeRecalques",
    "existeOxidacao",
    "existeEflorescencia",
  ];
  // Estes campos têm seção própria e não se repetem na Caracterização.
  const idsIpNivel = [
    "grauRisco",
    "nivelInspecao",
    "nivelJustificativa",
    "nivelDefinidoPeloContratante",
    "sistemasInspecionados",
    "anomaliasUrgentes",
  ];
  // v7: documentos ganham seção própria (item mínimo do laudo na NBR 13752:2024
  // para entrega, conformidade e causalidade; "documentos analisados" na NBR 16747).
  const idsDocumentos = versao >= 7 ? ["documentosConsiderados", "documentosAnalisados"] : [];

  // Locação: as partes do contrato saem na identificação (o solicitante pode
  // ser a imobiliária), e o documento termina com espaço para a ciência de
  // locador e locatário — é a vistoria que as duas partes assinam e comparam
  // na saída (Lei 8.245/1991, arts. 22, V, e 23, III).
  const locacao = laudo.tipo === "VISTORIA_LOCACAO";
  const idsPartes = locacao ? ["locador", "locatario", "administradora"] : [];
  const parte = (rotulo: string, id: string) => {
    const v = valorResposta(respostas, id);
    return v ? `<tr><td class="k">${rotulo}</td><td colspan="3">${esc(v)}</td></tr>` : "";
  };
  const partesLocacao = locacao
    ? parte("Locador", "locador") + parte("Locatário", "locatario") + parte("Imobiliária", "administradora")
    : "";
  const cienciaLocacao = locacao
    ? `<div class="ciencia">
        <p class="texto">As partes declaram ciência do estado do imóvel descrito neste laudo.</p>
        <div class="ciencia-linhas">
          ${[
            ["Locador", valorResposta(respostas, "locador")],
            ["Locatário", valorResposta(respostas, "locatario")],
          ]
            .map(
              ([papel, nome]) =>
                `<div class="ciencia-linha"><div class="linha"></div><div class="nome">${esc(nome || papel)}</div><div class="credencial">${papel}</div><div class="credencial">Data: ____/____/________</div></div>`,
            )
            .join("")}
        </div>
      </div>`
    : "";
  const excluir = [
    ...(laudo.tipo === "VISTORIA_CAUTELAR"
      ? idsVcCondicoes
      : laudo.tipo === "INSPECAO_PREDIAL"
        ? idsIpNivel
        : []),
    ...idsDocumentos,
    ...idsPartes,
    ...(versao >= 8 ? ["anamnese", "resultadosEnsaios"] : []),
    ...(ip2025 ? IDS_IP_2025 : []),
    ...(identidadeImovel ? ["chavesEntregues", "leituraAgua", "leituraEnergia", "leituraGas"] : []),
    ...(laudo.tipo === "ENTREGA_OBRA" && versao >= 12 ? ["testesRealizados", "itensNaoTestados"] : []),
    ...(laudo.tipo === "ENTREGA_OBRA" && versao >= 15 ? ["verificacoesComplementares"] : []),
    // Saíram do formulário na v8; rascunhos antigos ainda guardam o valor, que
    // o perito não vê nem consegue apagar — não pode ir para o documento.
    ...(laudo.tipo === "LAUDO_PATOLOGIAS" && versao >= 12 ? ["grauDeterioracao", "hipoteseCausa"] : []),
    // v13: as áreas não acessadas já saem nas Ressalvas (montarLimitacoes);
    // só quando o perito escreveu ressalvas próprias elas ficam aqui.
    ...(versao >= 13 && !(laudo.conteudoGerado as ConteudoGerado | null)?.limitacoes?.trim()
      ? ["areasNaoAcessadas"]
      : []),
  ];
  const documentos =
    versao >= 7 && !ip2025
      ? [
          ...String(valorResposta(respostas, "documentosConsiderados"))
            .split("\n")
            .map((l) => l.trim().replace(/^[-•*]\s*/, ""))
            .filter(Boolean),
          ...(Array.isArray(respostas?.documentosAnalisados)
            ? (respostas!.documentosAnalisados as unknown[]).map(String).filter(Boolean)
            : []),
        ]
      : [];
  // --- Inspeção predial conforme o IBAPE 2025 (v11) ---------------------------
  // Documentos solicitados x disponibilizados (5.2 e 5.9-e/f): o que não foi
  // entregue também é achado da inspeção.
  let htmlDocsIp = "";
  let htmlManutencao = "";
  let htmlUso = "";
  let htmlPeriodicidade = "";
  if (ip2025) {
    const lista = (id: string) =>
      Array.isArray(respostas?.[id]) ? (respostas![id] as unknown[]).map(String).filter(Boolean) : [];
    const solicitados = lista("documentosSolicitados");
    const disponibilizados = lista("documentosAnalisados");
    const todos = [...new Set([...solicitados, ...disponibilizados])];
    const analise = valorResposta(respostas, "analiseDocumentacao");
    if (todos.length || analise) {
      htmlDocsIp = `${
        todos.length
          ? `<table class="tabela-condicoes"><thead><tr><th>Documento</th><th>Solicitado</th><th>Disponibilizado</th></tr></thead><tbody>${todos
              .map(
                (d) =>
                  `<tr><td>${esc(d)}</td><td>${solicitados.includes(d) ? "Sim" : "—"}</td><td>${disponibilizados.includes(d) ? "Sim" : solicitados.includes(d) ? "Não" : "—"}</td></tr>`,
              )
              .join("")}</tbody></table>`
          : ""
      }${analise ? `<p class="texto">${esc(cap(analise)).split("\n").join("<br>")}</p>` : ""}`;
    }

    // Avaliação da manutenção (5.7): só os aspectos que o inspetor avaliou —
    // campo em branco não vira "não avaliado" escrito por nós.
    const aspectos = ASPECTOS_MANUTENCAO.map((a) => [a.rotulo, valorResposta(respostas, a.id)] as const).filter(
      ([, v]) => v,
    );
    const obsManut = valorResposta(respostas, "manutencaoObservacoes");
    if (aspectos.length || obsManut) {
      htmlManutencao = `<p class="texto">A manutenção dos sistemas construtivos foi avaliada quanto aos aspectos do item 5.7 da ${FONTE_IBAPE_2025}: programa de manutenção, manutenibilidade e conformidade com a ABNT NBR 5674.</p>${
        aspectos.length
          ? `<table class="tabela-condicoes"><thead><tr><th>Aspecto avaliado</th><th>Resultado</th></tr></thead><tbody>${aspectos
              .map(([r, v]) => `<tr><td>${esc(r)}</td><td>${esc(v)}</td></tr>`)
              .join("")}</tbody></table>`
          : ""
      }${obsManut ? `<p class="texto">${esc(cap(obsManut)).split("\n").join("<br>")}</p>` : ""}`;
    }

    // Avaliação do uso (5.8): regular ou irregular frente aos parâmetros originais.
    const uso = valorResposta(respostas, "usoSistemas");
    const obsUso = valorResposta(respostas, "usoObservacoes");
    if (uso || obsUso) {
      htmlUso = `<p class="texto">O uso dos sistemas construtivos foi avaliado frente aos parâmetros originais da edificação (projetos, normas técnicas, dados de fabricantes, legislação e manual de uso, operação e manutenção), conforme o item 5.8 da ${FONTE_IBAPE_2025}.</p>${
        uso ? `<p class="texto"><strong>Uso dos sistemas construtivos:</strong> ${esc(uso.toLowerCase())}.</p>` : ""
      }${obsUso ? `<p class="texto">${esc(cap(obsUso)).split("\n").join("<br>")}</p>` : ""}`;
    }

    const periodicidade = valorResposta(respostas, "periodicidadeProximaInspecao");
    if (periodicidade) {
      htmlPeriodicidade = `<p class="texto"><strong>Periodicidade recomendada para nova inspeção predial:</strong> ${esc(periodicidade)}.</p>`;
    }
  }

  // v8: anamnese (NBR 13752:2024, 7.3.3.4.4-a; IBAPE 2025, 5.1) e resultados
  // de ensaios em seção própria, fora da tabela de caracterização.
  const textoSecao = (id: string) => {
    const v = versao >= 8 ? valorResposta(respostas, id) : "";
    return v ? `<p class="texto">${esc(cap(v)).split("\n").join("<br>")}</p>` : "";
  };
  const htmlAnamnese = textoSecao("anamnese");
  const htmlEnsaios = textoSecao("resultadosEnsaios");

  // Critério da classificação: definições só das classes usadas no laudo.
  const usadasOrigem = [...new Set(observacoes.map((o) => o.origem).filter(ehOrigem))];
  const usadasNatureza = perfil.classificaNatureza
    ? [...new Set(observacoes.map((o) => o.natureza).filter(ehNatureza))]
    : [];
  const htmlClassificacao =
    perfil.classificaOrigem && (usadasOrigem.length || usadasNatureza.length)
      ? `<p class="texto">${
          laudo.tipo === "INSPECAO_PREDIAL"
            ? "As anomalias e falhas constatadas foram classificadas quanto à sua origem, conforme a Norma de Inspeção Predial do IBAPE (2025), item 5.4."
            : "As ocorrências foram classificadas quanto à origem e à natureza, conforme a ABNT NBR 13752:2024, item 7.3.3.4.5."
        }</p>
        ${[
          ...usadasOrigem.map((k) => [ROTULO_ORIGEM[k], DEFINICAO_ORIGEM[k]] as const),
          ...usadasNatureza.map((k) => [ROTULO_NATUREZA[k], DEFINICAO_NATUREZA[k]] as const),
        ]
          .map(([rotulo, def]) => `<div class="norma-item"><div class="norma-titulo">${esc(rotulo)}</div>${def ? `<div class="norma-texto">${esc(capitalizar(def))}</div>` : ""}</div>`)
          .join("")}`
      : "";

  const htmlDocumentos = documentos.length
    ? `<ul class="lista-limitacoes">${documentos.map((d) => `<li>${esc(cap(d))}</li>`).join("")}</ul>`
    : "";

  // Caracterização da Edificação
  const caracter = camposPreenchidos(laudo.tipo, respostas, excluir);
  const linhaCaracter = (c: (typeof caracter)[number]) =>
    `<tr><td class="label">${esc(c.label)}</td><td class="valor">${
      c.multiline ? esc(cap(c.valor)).replace(/\n/g, "<br>") : esc(cap(c.valor))
    }</td></tr>`;
  // v13, cautelar: imóvel, obra e vistoria em blocos — antes os campos saíam
  // na ordem do formulário, alternando imóvel e obra.
  const gruposCautelar: [string, string[]][] = [
    ["Imóvel vistoriado", ["tipoEdificacao", "numeroPavimentos", "idadeAproximada", "caracteristicasConstrutivas", "padraoConstrutivo", "usoOcupacao"]],
    ["Obra", ["imovelVistoriado", "obraOrigem", "enderecoObra", "distanciaObra"]],
    ["Vistoria", ["autorizacaoAcesso", "presentes", "areasNaoAcessadas"]],
  ];
  const idsAgrupados = gruposCautelar.flatMap(([, ids]) => ids);
  const caracterizacaoTabela = !caracter.length
    ? ""
    : laudo.tipo === "VISTORIA_CAUTELAR" && versao >= 13
      ? `<table class="tabela-caracterizacao">${gruposCautelar
          .map(([titulo, ids], g) => {
            // Campo fora dos grupos (antigo ou novo) entra no último bloco.
            const ultimo = g === gruposCautelar.length - 1;
            const linhas = [
              ...ids.map((id) => caracter.find((c) => c.id === id)).filter((c): c is (typeof caracter)[number] => Boolean(c)),
              ...(ultimo ? caracter.filter((c) => !idsAgrupados.includes(c.id)) : []),
            ];
            return linhas.length
              ? `<tr class="grupo"><td colspan="2">${titulo}</td></tr>${linhas.map(linhaCaracter).join("")}`
              : "";
          })
          .join("")}</table>`
      : `<table class="tabela-caracterizacao">${caracter.map(linhaCaracter).join("")}</table>`;

  // Seções normativas e escopo da vistoria (Inspeção Predial)
  //
  // Dois campos de texto livre saíram do documento por poderem contradizer as
  // anomalias: o "Grau de risco" digitado à mão ("Grau 1 — Baixo", vocabulário
  // que não é o das fichas) e a lista de "anomalias urgentes". O que é urgente
  // hoje é o grau Crítico, marcado por anomalia, que já encabeça o Plano de
  // Prioridades com prazo imediato. Ambos continuam gravados no banco.
  let nivelVistoria = "";
  let contextoNorma = "";
  let criteriosRisco = "";
  if (laudo.tipo === "INSPECAO_PREDIAL") {
    const sistemas = valorResposta(respostas, "sistemasInspecionados");
    const maior = grauRiscoGeral(observacoes);

    const ctx = contextoNormativo({
      nivel: normalizarNivel(valorResposta(respostas, "nivelInspecao")),
      justificativa: valorResposta(respostas, "nivelJustificativa") || null,
      definidoPeloContratante: /^Sim/i.test(
        valorResposta(respostas, "nivelDefinidoPeloContratante"),
      ),
    });

    // Contextualização técnico-normativa: o laudo explica os critérios ANTES
    // de aplicá-los. É o que transforma "Crítico" de adjetivo em classificação
    // fundamentada, e é exigência de conteúdo mínimo nas duas normas.
    contextoNorma = `
      <p class="texto">Segundo o conceito definido pela ${esc(ctx.fonteDefinicao)}, Inspeção Predial é a ${esc(ctx.definicao)}.</p>
      <h3 class="sub">Níveis de inspeção</h3>
      <p class="texto">A inspeção predial é classificada quanto à sua complexidade e à elaboração do laudo, consideradas as características técnicas da edificação, a manutenção e a operação existentes e a necessidade de equipe multidisciplinar. Os níveis podem ser 1, 2 ou 3.</p>
      ${ctx.niveis
        .map(
          (n) =>
            `<div class="norma-item${n.adotado ? " adotado" : ""}">
               <div class="norma-titulo">${esc(n.titulo)}${n.adotado ? ` <span class="chip chip-adotado">Adotado neste laudo</span>` : ""}</div>
               <div class="norma-texto">${esc(n.resumo)} ${esc(n.equipe)}</div>
             </div>`,
        )
        .join("")}
      ${ctx.fraseNivelAdotado ? `<p class="texto destaque-nivel">${esc(ctx.fraseNivelAdotado)}</p>` : ""}`;

    // Classificação de grau de risco: os três critérios do IBAPE, com o
    // patamar de prioridade correspondente da NBR 16747. Na v11, patamares de
    // prioridade do IBAPE 2025 (5.6), com o mesmo conteúdo da NBR 16747.
    criteriosRisco = ip2025
      ? `<p class="texto">As recomendações técnicas foram organizadas em patamares de prioridade, conforme a ${FONTE_IBAPE_2025}, item 5.6, e a ABNT NBR 16747:2020, item 5.3.7.</p>
      ${([1, 2, 3] as const)
        .map(
          (n) =>
            `<div class="norma-item"><div class="norma-titulo"><span class="chip-crit criticidade-${n === 1 ? "critico" : n === 2 ? "medio" : "minimo"}">PRIORIDADE ${n}</span></div><div class="norma-texto">${esc(PATAMAR_CRITERIO[n])}</div></div>`,
        )
        .join("")}
      ${maior ? `<p class="texto"><strong>Maior prioridade identificada nesta edificação:</strong> ${rotuloPrioridade(maior)}.</p>` : ""}`
      : `
      <p class="texto">A cada anomalia ou falha constatada foi atribuído um grau de risco, conforme os critérios da Norma de Inspeção Predial Nacional do IBAPE (2012), considerado o risco oferecido aos usuários, ao meio ambiente e ao patrimônio.</p>
      ${ctx.grausRisco
        .map(
          (g) =>
            `<div class="norma-item">
               <div class="norma-titulo"><span class="chip-crit criticidade-${g.criticidade}">${esc(g.rotulo.toUpperCase())}</span> <span class="patamar">Patamar de prioridade ${g.patamarNBR} — ABNT NBR 16747:2020</span></div>
               <div class="norma-texto">${esc(g.criterio)}</div>
             </div>`,
        )
        .join("")}
      <p class="texto">${esc(ctx.notaPrioridades)}</p>
      ${maior ? `<p class="texto"><strong>Maior grau de risco identificado nesta edificação:</strong> ${ROTULO_CRITICIDADE[maior]}.</p>` : ""}`;

    // v11: sistemas não inspecionados também constam do laudo (IBAPE 2025, 5.9-g).
    const naoInspecionados = ip2025 ? valorResposta(respostas, "sistemasNaoInspecionados") : "";
    if (sistemas || naoInspecionados) {
      nivelVistoria = [
        sistemas ? `<p><strong>Sistemas inspecionados:</strong> ${esc(sistemas)}</p>` : "",
        naoInspecionados
          ? `<p><strong>Sistemas não inspecionados:</strong> ${esc(cap(naoInspecionados)).split("\n").join("<br>")}</p>`
          : "",
      ].join("");
    }
  }

  // Condições Pré-Existentes (Vistoria Cautelar)
  let condicoes = "";
  if (laudo.tipo === "VISTORIA_CAUTELAR") {
    const linhas = [
      ["Estado de conservação (IBAPE/SP)", "estadoConservacao"],
      ["Estado geral de conservação", "estadoGeral"],
      ["Fissuras/trincas pré-existentes", "existeFissuras"],
      ["Infiltrações/umidade", "existeInfiltracoes"],
      ["Recalques/movimentações", "existeRecalques"],
      ["Oxidação/corrosão", "existeOxidacao"],
      ["Eflorescências/manchas", "existeEflorescencia"],
    ]
      .map(([rotulo, id]) => {
        // v12: "Estado geral" (campo antigo, fora do formulário) não convive
        // com a escala do IBAPE/SP — as duas poderiam se contradizer.
        if (id === "estadoGeral" && versao >= 12 && valorResposta(respostas, "estadoConservacao")) return "";
        const v = valorResposta(respostas, id);
        return v ? `<tr><td>${esc(rotulo)}</td><td>${esc(v)}</td></tr>` : "";
      })
      .filter(Boolean)
      .join("");
    if (linhas) {
      condicoes = `<table class="tabela-condicoes"><thead><tr><th>Elemento</th><th>Condição Observada</th></tr></thead><tbody>${linhas}</tbody></table>`;
    }
  }

  // Nível de vistoria da cautelar (v10): Norma de Vistoria Cautelar de
  // Vizinhança do IBAPE/SP (2025), item 5 — item mínimo do laudo (7-d).
  // Resumos redigidos por nós, com a fonte.
  let nivelCautelar = "";
  if (laudo.tipo === "VISTORIA_CAUTELAR" && versao >= 10) {
    const adotado = /^Nível (\d)/.exec(valorResposta(respostas, "nivelVistoria"))?.[1] ?? null;
    const NIVEIS: [string, string][] = [
      ["1", "Caracterizações externas do imóvel, com indicação de eventuais sinais de fragilidade e risco. Indicado quando o acesso ao imóvel é limitado e para imóveis na zona de influência de obras extensas e de baixo impacto."],
      ["2", "Caracterizações externas e internas: tipologia, padrão construtivo (revestimentos de piso, parede e forro, esquadrias e fachadas), estado de conservação, anomalias e falhas existentes e elementos aderidos relevantes."],
      ["3", "Tudo o que prevê o nível 2, com caracterização completa de fachadas, coberturas, telhados, sistemas de captação de águas pluviais, pisos externos, vegetação e cursos d'água."],
    ];
    nivelCautelar = `<p class="texto">A vistoria cautelar de vizinhança é classificada em três níveis, em ordem crescente de detalhamento, conforme a Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025), item 5.</p>
      ${NIVEIS.map(
        ([n, txt]) =>
          `<div class="norma-item${n === adotado ? " adotado" : ""}"><div class="norma-titulo">Nível ${n}${n === adotado ? ` <span class="chip chip-adotado">Adotado neste laudo</span>` : ""}</div><div class="norma-texto">${esc(txt)}</div></div>`,
      ).join("")}`;
  }

  const gerado = (laudo.conteudoGerado as ConteudoGerado | null) ?? null;
  const conclusao = gerado?.conclusao?.trim();

  // --- Seções da Fase 4 ------------------------------------------------------
  const anomaliasPreenchidas = observacoes.filter((o) =>
    (o.textoEnriquecido || o.texto || "").trim(),
  );

  // Grau de risco opcional (constatação): a coluna e o critério só aparecem
  // se o perito classificou algum item. Coluna inteira de "—" diria que o
  // laudo deixou de classificar, quando a modalidade não pede classificação.
  const algumClassificado = anomaliasPreenchidas.some((o) => rotuloCriticidade(o));
  const mostraGrau = perfil.grauRisco === "obrigatorio" || algumClassificado;
  const nomeEscala = perfil.escalaRisco === "prioridade" ? "Prioridade" : "Grau de risco";

  // 4.3 Quadro-resumo: quem paga o laudo geralmente não é engenheiro e precisa
  // da visão geral antes do detalhe.
  // Relatório fotográfico (v12): no lugar do quadro-resumo, um índice com o
  // local, o número de fotos e a data de cada registro.
  // v14: a coluna "Local" sai quando repete o nome de todos os registros.
  const localNoIndice =
    versao < 14 ||
    anomaliasPreenchidas.some((o) => o.ambiente?.trim() && !mesmoTexto(o.ambiente, o.titulo));
  const indiceRegistros =
    FLAG_PDF_V2 && versao >= 12 && perfil.modalidade === "registro" && anomaliasPreenchidas.length
      ? `<table class="tabela-quadro"><thead><tr><th>#</th><th>Registro</th>${localNoIndice ? "<th>Local</th>" : ""}<th>Fotos</th><th>Data da foto</th></tr></thead><tbody>${observacoes
          .map((o, i) => {
            if (!(o.textoEnriquecido || o.texto || "").trim()) return "";
            const datas = [o.dataFoto, ...(o.imagens ?? []).map((im) => im.data)].filter(Boolean) as string[];
            const qtd = (o.imagemUrl ? 1 : 0) + (o.imagens?.length ?? 0);
            return `<tr><td class="num">${String(i + 1).padStart(2, "0")}</td><td>${esc(cap(resumirAnomalia(o)))}</td>${localNoIndice ? `<td>${esc(o.ambiente || "—")}</td>` : ""}<td class="num">${qtd || "—"}</td><td>${datas.length ? esc(dataHoraFoto(datas.sort()[0])) : "—"}</td></tr>`;
          })
          .join("")}</tbody></table>`
      : "";

  // Locação e entrega de obra (v12): medidores e chaves em seção própria — é o
  // que encerra as discussões sobre consumo e acesso na troca de posse.
  const MEDIDORES: [string, string][] = [
    ["Chaves e controles", "chavesEntregues"],
    ["Hidrômetro", "leituraAgua"],
    ["Medidor de energia", "leituraEnergia"],
    ["Medidor de gás", "leituraGas"],
  ];
  const linhasMedidores = identidadeImovel
    ? MEDIDORES.map(([r, id]) => [r, valorResposta(respostas, id)] as const).filter(([, v]) => v)
    : [];
  const htmlMedidores = linhasMedidores.length
    ? `<table class="tabela-condicoes"><thead><tr><th>Item</th><th>Registro</th></tr></thead><tbody>${linhasMedidores
        .map(([r, v]) => `<tr><td>${esc(r)}</td><td>${esc(cap(v)).split("\n").join("<br>")}</td></tr>`)
        .join("")}</tbody></table>`
    : "";

  // Entrega de obra (v12): testes de simples funcionamento (NBR 13752, 7.3.3.6.5-c).
  const testes = laudo.tipo === "ENTREGA_OBRA" && versao >= 12 ? valorResposta(respostas, "testesRealizados") : "";
  const naoTestados = laudo.tipo === "ENTREGA_OBRA" && versao >= 12 ? valorResposta(respostas, "itensNaoTestados") : "";
  // v15: percussão e caimento não são "simples funcionamento" — vão num
  // parágrafo próprio, para o texto da norma continuar verdadeiro.
  const verificacoes =
    laudo.tipo === "ENTREGA_OBRA" && versao >= 15 ? valorResposta(respostas, "verificacoesComplementares") : "";
  // Os itens não testados são limitação do laudo e ficam nas Ressalvas; aqui
  // só a remissão, para não repetir a lista.
  const htmlTestes =
    testes || naoTestados || verificacoes
      ? `${
          testes
            ? `<p class="texto">As instalações e os equipamentos abaixo foram verificados por testes de simples funcionamento, conforme o escopo acordado (ABNT NBR 13752:2024, item 7.3.3.6.5).</p><p class="texto"><strong>Testados:</strong> ${esc(testes)}.</p>`
            : `<p class="texto">Não foram realizados testes de simples funcionamento (ABNT NBR 13752:2024, item 7.3.3.6.5).</p>`
        }${
          verificacoes
            ? `<p class="texto">Foram realizadas também verificações complementares, não destrutivas, cujos resultados estão descritos nas ocorrências constatadas.</p><p class="texto"><strong>Verificações:</strong> ${esc(verificacoes)}.</p>`
            : ""
        }${naoTestados ? `<p class="texto">Os itens não testados estão relacionados em Ressalvas e Condições Limitantes.</p>` : ""}`
      : "";

  // v13: coluna inteira de "—" não informa nada. Sem sistema em nenhum item,
  // a coluna mostra o local (ambiente) ou sai do quadro.
  const colunaLocal: "sistema" | "ambiente" | null =
    versao < 13 || anomaliasPreenchidas.some((o) => o.sistema?.trim())
      ? "sistema"
      : anomaliasPreenchidas.some(
            (o) => o.ambiente?.trim() && (versao < 14 || !mesmoTexto(o.ambiente, o.titulo)),
          )
        ? "ambiente"
        : null;
  const quadroResumo =
    FLAG_PDF_V2 && anomaliasPreenchidas.length
      ? `<table class="tabela-quadro">
          <thead><tr><th>#</th><th>${perfil.rotuloItem}</th>${colunaLocal ? `<th>${colunaLocal === "sistema" ? "Sistema" : "Local"}</th>` : ""}${perfil.classificaOrigem ? "<th>Origem</th>" : ""}${mostraGrau ? `<th>${nomeEscala}</th>` : ""}</tr></thead>
          <tbody>${observacoes
            .map((o, i) => {
              if (!(o.textoEnriquecido || o.texto || "").trim()) return "";
              const c = o.criticidade?.toLowerCase();
              const info = c ? CRIT[c] : null;
              // Título do perito quando existir; senão, resumo do texto. A v4
              // corta na palavra inteira, como o plano de prioridades já fazia
              // (antes saía "abertura aproximada de 2 mm, in…").
              const bruto = (o.titulo || o.textoEnriquecido || o.texto || "")
                .trim()
                .replace(/\s+/g, " ");
              const resumo =
                versao >= 4
                  ? cap(resumirAnomalia(o))
                  : o.titulo?.trim()
                    ? bruto
                    : bruto.length > 90
                      ? bruto.slice(0, 90) + "…"
                      : bruto;
              return `<tr>
                <td class="num">${String(i + 1).padStart(2, "0")}</td>
                <td>${esc(resumo)}</td>
                ${colunaLocal ? `<td>${esc(o[colunaLocal] || "—")}</td>` : ""}
                ${perfil.classificaOrigem ? `<td>${ehOrigem(o.origem) ? esc(ROTULO_ORIGEM[o.origem]) : "—"}</td>` : ""}
                ${mostraGrau ? `<td>${rotuloCriticidade(o, perfil) ? `<span class="chip-crit criticidade-${c}">${rotuloCriticidade(o, perfil)}</span>` : "—"}</td>` : ""}
              </tr>`;
            })
            .join("")}</tbody>
        </table>`
      : "";

  // 4.4 Plano de prioridades — ordenação determinística, sem IA. Só onde a
  // modalidade prescreve intervenção (inspeção predial e causalidade).
  const prioridades = FLAG_PDF_V2 && perfil.planoPrioridades ? planoDePrioridades(observacoes) : [];

  // Fora da inspeção predial (que tem a seção normativa completa), o critério
  // do grau de risco é explicado sempre que algum item foi classificado: um
  // "Crítico" sem critério declarado é adjetivo, não classificação.
  const criterioGrauResumido =
    FLAG_PDF_V2 && laudo.tipo !== "INSPECAO_PREDIAL" && versao >= 6 && algumClassificado
      ? `<p class="texto">${
          perfil.grauRisco === "obrigatorio"
            ? `Cada ${perfil.rotuloItem.toLowerCase()} recebeu um grau de risco`
            : "Os itens em que o responsável técnico julgou necessário sinalizar risco receberam um grau de risco"
        }, ${
          // v14: a norma de inspeção de 2025 não tem mais grau de risco; o
          // critério continua sendo o de 2012, declarado como base.
          versao >= 14
            ? "conforme critério baseado no item 12 da Norma de Inspeção Predial Nacional do IBAPE (2012)"
            : "conforme os critérios da Norma de Inspeção Predial Nacional do IBAPE (2012), item 12"
        }, considerado o risco oferecido aos usuários, ao meio ambiente e ao patrimônio.</p>
         ${(["critico", "medio", "minimo"] as const)
           .map(
             (k) =>
               `<div class="norma-item"><div class="norma-titulo"><span class="chip-crit criticidade-${k}">${ROTULO_CRITICIDADE[k].toUpperCase()}</span></div><div class="norma-texto">${esc(GRAU_RISCO_CRITERIO[k])}</div></div>`,
           )
           .join("")}`
      : "";
  const tabelaPrioridades = prioridades.length
    ? `<p class="texto">A ordenação abaixo decorre ${perfil.escalaRisco === "prioridade" ? "do patamar de prioridade atribuído a cada recomendação" : `${versao >= 14 ? "do grau de risco atribuído" : "da criticidade atribuída"} a cada ${versao >= 6 ? perfil.rotuloItem.toLowerCase() : "anomalia"}`}. Os prazos são recomendações técnicas, contadas a partir da emissão deste laudo.</p>
       <table class="tabela-prioridades">
        <thead><tr><th>Ordem</th><th>Ficha</th><th>${perfil.rotuloItem}</th><th>Sistema</th><th>${nomeEscala}</th><th>Prazo recomendado</th></tr></thead>
        <tbody>${prioridades
          .map((p) => {
            const info = p.criticidade ? CRIT[p.criticidade] : null;
            return `<tr>
              <td class="num">${p.ordem}º</td>
              <td class="num">${String(p.numero).padStart(2, "0")}</td>
              <td>${esc(cap(p.resumo))}</td>
              <td>${esc(p.sistema)}</td>
              <td>${info ? `<span class="chip-crit criticidade-${p.criticidade}">${perfil.escalaRisco === "prioridade" && p.criticidade ? rotuloPrioridade(p.criticidade).toUpperCase() : info.label}</span>` : esc(p.criticidadeRotulo)}</td>
              <td>${esc(p.prazo)}</td>
            </tr>`;
          })
          .join("")}</tbody>
       </table>`
    : "";

  // 4.6 Constatações documentais: ausências são achados de inspeção.
  const documentais = FLAG_PDF_V2
    ? constatacoesDocumentais(respostas, gerado?.constatacoesRemovidas ?? [])
    : [];
  const htmlDocumentais = documentais.length
    ? documentais
        .map((c) => {
          // Registro de não-apuração é sinalizado: o leitor precisa distinguir
          // "verificou-se que não há" de "não foi possível verificar".
          const chips = [
            ...(c.natureza === "nao_apurado"
              ? [`<span class="chip chip-neutro">Não apurado</span>`]
              : []),
            ...(c.norma ? [`<span class="chip">${esc(c.norma)}</span>`] : []),
          ];
          return `<div class="ficha-bloco"><div class="ficha-texto">${esc(c.texto)}</div>${
            chips.length ? `<div class="ficha-chips">${chips.join("")}</div>` : ""
          }</div>`;
        })
        .join("")
    : "";

  // 4.5 Limitações e ressalvas — blindagem do profissional que assina.
  const { itens: itensLimitacoes } = montarLimitacoes({
    textoDoPerito: gerado?.limitacoes,
    areasNaoAcessadas: valorResposta(respostas, "areasNaoAcessadas") || null,
    tipo: laudo.tipo,
    respostas,
    versao,
  });
  const htmlLimitacoes = FLAG_PDF_V2
    ? `<ul class="lista-limitacoes">${itensLimitacoes.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`
    : "";

  // Monta as seções na ordem correta (numeração derivada do índice)
  const secoes: { titulo: string; html: string }[] = [
    { titulo: "Introdução", html: `<p class="texto">${esc(textos.introducao)}</p>` },
    { titulo: "Objetivo", html: `<p class="texto">${esc(textos.objetivo)}</p>` },
    { titulo: "Metodologia", html: `<p class="texto">${esc(textos.metodologia)}</p>` },
  ];
  // As duas seções normativas vêm antes da caracterização: o leitor precisa
  // conhecer os critérios antes de ver o que foi classificado por eles.
  if (contextoNorma)
    secoes.push({ titulo: "Contextualização Técnico-Normativa", html: contextoNorma });
  if (criteriosRisco)
    secoes.push({
      titulo: perfil.escalaRisco === "prioridade" ? "Patamares de Prioridade" : "Classificação de Grau de Risco",
      html: criteriosRisco,
    });
  if (nivelCautelar) secoes.push({ titulo: "Nível de Vistoria", html: nivelCautelar });
  // Locação e entrega de obra tratam de uma unidade, não da edificação (tipos
  // novos da v7: não há documento emitido com o título anterior).
  const tituloCaracterizacao = perfil.tituloCaracterizacao;
  if (caracterizacaoTabela) secoes.push({ titulo: tituloCaracterizacao, html: caracterizacaoTabela });
  if (htmlMedidores) secoes.push({ titulo: "Medidores e Chaves", html: htmlMedidores });
  if (htmlTestes)
    secoes.push({ titulo: versao >= 15 && verificacoes ? "Testes e Verificações" : "Testes de Funcionamento", html: htmlTestes });
  if (htmlAnamnese) secoes.push({ titulo: "Anamnese", html: htmlAnamnese });
  if (htmlDocumentos) secoes.push({ titulo: "Documentos Considerados", html: htmlDocumentos });
  if (htmlDocsIp) secoes.push({ titulo: "Documentos Solicitados e Disponibilizados", html: htmlDocsIp });
  if (htmlEnsaios) secoes.push({ titulo: "Ensaios e Resultados", html: htmlEnsaios });
  if (nivelVistoria) secoes.push({ titulo: "Escopo da Vistoria", html: nivelVistoria });
  if (htmlDocumentais) secoes.push({ titulo: "Constatações Documentais", html: htmlDocumentais });
  if (condicoes) secoes.push({ titulo: "Condições Pré-Existentes", html: condicoes });
  if (htmlClassificacao) secoes.push({ titulo: "Classificação das Ocorrências", html: htmlClassificacao });
  if (criterioGrauResumido)
    secoes.push({ titulo: "Classificação de Grau de Risco", html: criterioGrauResumido });
  if (indiceRegistros) secoes.push({ titulo: "Índice dos Registros", html: indiceRegistros });
  else if (quadroResumo)
    secoes.push({
      titulo: `Quadro-Resumo ${versao >= 12 && !perfil.feminino ? "dos" : "das"} ${perfil.rotuloItemPlural}`,
      html: quadroResumo,
    });
  // Relatório fotográfico: a seção dos itens é o próprio registro.
  const tituloItens = perfil.tituloItens;
  secoes.push({
    titulo: tituloItens,
    html: observacoes.length
      ? observacoes.map((o, i) => obsHtml(o, i, plano, numeroFiguraDe[i], versao, perfil)).join("")
      : `<p class="texto">Nenhuma observação registrada.</p>`,
  });
  // Prioridades imediatamente antes da conclusão, que remete a elas.
  if (tabelaPrioridades)
    secoes.push({ titulo: "Plano de Prioridades de Intervenção", html: tabelaPrioridades });
  if (htmlManutencao) secoes.push({ titulo: "Avaliação da Manutenção", html: htmlManutencao });
  if (htmlUso) secoes.push({ titulo: "Avaliação do Uso", html: htmlUso });
  if (conclusao || htmlPeriodicidade)
    secoes.push({
      titulo: "Conclusão",
      html: `${
        !conclusao
          ? ""
          : versao >= VERSAO_TEXTO_FORMATADO
            ? textoFormatado(conclusao)
            : `<p class="texto">${esc(conclusao).replace(/\n/g, "<br>")}</p>`
      }${htmlPeriodicidade}`,
    });
  // v7: o nome do item na NBR 13752:2024 ("pressupostos, ressalvas e
  // condições limitantes").
  if (htmlLimitacoes)
    secoes.push({
      titulo: versao >= 7 ? "Ressalvas e Condições Limitantes" : "Limitações e Ressalvas",
      html: htmlLimitacoes,
    });
  // v14, cautelar: o termo de autorização de acesso é anexo obrigatório do
  // laudo (IBAPE/SP 2025, item 7-m); a ART acompanha o documento.
  if (laudo.tipo === "VISTORIA_CAUTELAR" && versao >= 14) {
    const anexos = [
      valorResposta(respostas, "autorizacaoAcesso") === "Termo de autorização assinado"
        ? "Termo de autorização de acesso ao imóvel, assinado pelo responsável."
        : "",
      gerado?.artRrt?.trim()
        ? `Anotação ou Registro de Responsabilidade Técnica: ${comSigla(gerado.artRrt, SIGLA_ART, "ART/RRT nº", versao)}.`
        : "",
    ].filter(Boolean);
    if (anexos.length)
      secoes.push({
        titulo: "Anexos",
        html: `<p class="texto">Integram este laudo:</p><ul class="lista-limitacoes">${anexos
          .map((a) => `<li>${esc(a)}</li>`)
          .join("")}</ul>`,
      });
  }

  // Laudo pericial: os capítulos do perito no lugar das seções automáticas.
  const secoesFinais = pericial
    ? secoesPericial({
        respostas,
        observacoes,
        anexosFoto,
        plano,
        versao,
        perfil,
        htmlClassificacao,
        criterioGrau: criterioGrauResumido,
        ressalvasPadrao: htmlLimitacoes,
        artRrt: gerado?.artRrt,
        figurasOcorrencias: figura,
        documentos: new Map(
          documentosDoLaudo(laudo.observacoes, String((laudo as { id?: unknown }).id ?? "")).map((d) => [d.rotulo, d.documento]),
        ),
      })
    : secoes;
  const corpo = secoesFinais.map((s, i) => `<h2>${i + 1}. ${esc(s.titulo)}</h2>${s.html}`).join("\n");

  // Sumário automático (laudos com 5+ observações)
  const constatNum = secoes.findIndex((s) => s.titulo === tituloItens) + 1;
  const sumario = pericial
    ? `<h2>Sumário</h2><table class="tabela-sumario">${secoesFinais
        .map((s, i) => `<tr><td>${i + 1}. ${esc(s.titulo)}</td></tr>`)
        .join("")}</table>`
    : observacoes.length >= 5
      ? // Sem coluna de página: o Puppeteer não resolve a paginação em tempo de
        // render, e afirmar um número (ou prometer que ele existe "na versão
        // impressa") seria falso dentro de um documento técnico assinado.
        `<h2>Sumário</h2><table class="tabela-sumario">${secoes
          .map((s, i) => {
            const linha = `<tr><td>${i + 1}. ${esc(s.titulo)}</td></tr>`;
            if (s.titulo !== tituloItens) return linha;
            const subs = observacoes
              .map((o, j) => {
                // v5: o título da anomalia, como no quadro-resumo e na ficha
                // (antes saía o começo da descrição cortado no meio).
                const resumo =
                  versao >= 5
                    ? cap(resumirAnomalia(o))
                    : (o.textoEnriquecido || o.texto || "").slice(0, 40);
                const rotulo = FLAG_ANOMALIA_NUMERADA ? rotuloDoItem(perfil, j, observacoes[j]?.origem, versao) : `Observação ${j + 1}`;
                return `<tr><td class="sub">${constatNum}.${j + 1} ${rotulo} — ${esc(resumo)}</td></tr>`;
              })
              .join("");
            return linha + subs;
          })
          .join("")}${
          // O anexo só existe no layout anterior (sem FLAG_PDF_V2): no atual as
          // fotos ficam em cada ficha, e o sumário listava uma seção inexistente.
          temFotos && (!FLAG_PDF_V2 || versao < 5) ? `<tr><td>Anexo Fotográfico</td></tr>` : ""
        }</table>`
      : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  ${CSS_TEXTO_FORMATADO}
  * { box-sizing: border-box; }
  body { font-family: Georgia, "Times New Roman", serif; color: #1a202c; font-size: 11pt; line-height: 1.5; margin: 0; }
  /*
   * Marca d'água do plano gratuito: é ATRIBUIÇÃO, não aviso de rascunho.
   * O laudo é válido e o profissional pode usá-lo; o que fica registrado é
   * que foi elaborado no Vistorin.
   *
   * Implementada como BACKGROUND LADRILHADO do body, não como um div
   * posicionado: position:fixed no Puppeteer só pinta na primeira página do
   * PDF, então a marca simplesmente não saía das páginas 2 em diante. Como
   * background ela se repete em todas.
   *
   * (Este comentário vive dentro de um template literal: nada de crase aqui.)
   *
   * A versão anterior estava a 8% de opacidade — 1,12:1 de contraste sobre
   * branco, invisível na tela e ausente em impressão P&B.
   */
  /*
   * Prévia do laudo de teste: a marca é AVISO, não atribuição — o documento
   * não tem validade até o laudo ser desbloqueado. Mais forte que a do plano
   * gratuito, para não ser confundida com um laudo emitido.
   */
  body.com-previa {
    background-image: url("data:image/svg+xml;utf8,\
<svg xmlns='http://www.w3.org/2000/svg' width='460' height='320'>\
<text x='230' y='160' font-family='Helvetica,Arial,sans-serif' font-size='54' font-weight='bold' \
letter-spacing='8' fill='%23b91c1c' fill-opacity='0.16' text-anchor='middle' \
transform='rotate(-32 230 160)'>PR%C3%89VIA</text></svg>");
    background-repeat: repeat;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  body.com-marca {
    background-image: url("data:image/svg+xml;utf8,\
<svg xmlns='http://www.w3.org/2000/svg' width='420' height='300'>\
<text x='210' y='150' font-family='Helvetica,Arial,sans-serif' font-size='40' font-weight='bold' \
letter-spacing='6' fill='%235980a6' fill-opacity='0.13' text-anchor='middle' \
transform='rotate(-32 210 150)'>VISTORIN</text></svg>");
    background-repeat: repeat;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1B2A4A; padding-bottom: 12px; margin-bottom: 18px; }
  .logo { font-size: 18pt; font-weight: bold; color: #1B2A4A; font-family: Helvetica, Arial, sans-serif; }
  .logo small { display:block; font-size: 8pt; color:#2563EB; font-weight: normal; letter-spacing: 1px; }
  .logo-img { max-height: 56px; max-width: 220px; object-fit: contain; }
  .carimbo { max-height: 90px; max-width: 200px; object-fit: contain; display: block; margin: 0 auto 8px; }
  .marca { display: flex; align-items: center; gap: 14px; max-width: 64%; }
  .marca .logo-img { flex: none; }
  .marca-nome { font-family: Helvetica, Arial, sans-serif; font-size: 11pt; font-weight: bold; color: #1B2A4A; line-height: 1.25; }
  .marca-nome.grande { font-size: 15pt; }
  /* v20: timbre do profissional autônomo — formação e registro sob o nome. */
  .marca-credencial { font-family: Helvetica, Arial, sans-serif; font-size: 8.5pt; color: #1B2A4A; margin-top: 1px; line-height: 1.3; }
  .marca-contato { font-family: Helvetica, Arial, sans-serif; font-size: 8pt; color: #4a5568; margin-top: 2px; line-height: 1.35; }
  .doc-id { text-align: right; }
  .doc-id .num { font-size: 13pt; font-weight: bold; color: #1B2A4A; }
  .doc-id .tipo { font-size: 10pt; color: #4a5568; }
  .doc-id .revisao { font-size: 8.5pt; color: #b45309; font-weight: bold; margin-top: 2px; }
  h2 { font-family: Helvetica, Arial, sans-serif; font-size: 12pt; color: #1B2A4A; border-bottom: 1px solid #cbd5e0; padding-bottom: 4px; margin: 22px 0 10px; break-after: avoid; page-break-after: avoid; }
  /* Título de seção nunca fica sozinho no pé da página, separado do conteúdo. */
  h2 + * { break-before: avoid; page-break-before: avoid; }
  table.dados { width: 100%; border-collapse: collapse; font-size: 10pt; }
  table.dados td { padding: 5px 8px; border: 1px solid #e2e8f0; vertical-align: top; }
  table.dados td.k { background: #f7fafc; font-weight: bold; width: 22%; color: #4a5568; }
  table.tabela-caracterizacao { width: 100%; border-collapse: collapse; font-size: 10pt; margin-bottom: 8px; }
  table.tabela-caracterizacao td { padding: 5px 8px; border: 1px solid #e2e8f0; vertical-align: top; }
  table.tabela-caracterizacao tr { break-inside: avoid; }
  table.tabela-caracterizacao tr.grupo { break-after: avoid; }
  table.tabela-caracterizacao tr.grupo td { background: #1e2a44; color: #fff; font-family: Arial, sans-serif; font-size: 9pt; font-weight: bold; letter-spacing: 0.02em; }
  table.tabela-caracterizacao td.label { background: #f7fafc; font-weight: bold; width: 40%; color: #4a5568; }
  .mapa img { width: 100%; max-height: 300px; object-fit: cover; border: 1px solid #cbd5e0; border-radius: 4px; }
  .mapa-compacto { margin-top: 8px; }
  .mapa-compacto img { max-height: 150px; }
  /* Croqui: a imagem inteira — cortada, um dos dois marcadores some. */
  .mapa-croqui img { max-height: none; height: auto; object-fit: contain; }
  .mapa-legenda { text-align: center; font-size: 8.5pt; color: #64748b; font-style: italic; margin: 4px 0 0; }
  .obs { border: 1px solid #e2e8f0; border-radius: 4px; padding: 14px 16px; margin-bottom: 16px; page-break-inside: avoid; }
  .obs-numero { font-family: Helvetica, Arial, sans-serif; font-weight: bold; font-size: 10.5pt; color: #1B2A4A; margin-bottom: 6px; }
  .obs-constatacao p { margin: 0 0 6px; text-align: justify; }
  .obs-item { margin: 6px 0; font-size: 10pt; line-height: 1.5; text-align: justify; }
  .obs-label { font-weight: bold; color: #1B2A4A; }
  .obs-criticidade { display: inline-block; padding: 2px 8px; border-radius: 3px; font-size: 9pt; font-weight: bold; margin: 6px 0; font-family: Helvetica, Arial, sans-serif; }
  /* Escala do IBAPE (2012): Crítico, Médio, Mínimo. */
  .criticidade-minimo { background: #DCFCE7; color: #166534; }
  .criticidade-medio { background: #FEF9C3; color: #854D0E; }
  .criticidade-critico { background: #FEE2E2; color: #991B1B; }
  /* Escala anterior — mantida para laudos gravados antes da correção. */
  .criticidade-baixa { background: #DCFCE7; color: #166534; }
  .criticidade-media { background: #FEF9C3; color: #854D0E; }
  .criticidade-alta { background: #FFEDD5; color: #9A3412; }
  .criticidade-critica { background: #FCE7F3; color: #9D174D; }

  /* Seções de contextualização normativa */
  h3.sub { font-family: Helvetica, Arial, sans-serif; font-size: 11pt; color: #1B2A4A; margin: 12px 0 6px; }
  .norma-item { border-left: 2px solid #cbd5e0; padding: 5px 0 5px 10px; margin-bottom: 7px; page-break-inside: avoid; }
  .norma-item.adotado { border-left-color: #2B6CB0; background: #F3F8FD; }
  .norma-titulo { font-family: Helvetica, Arial, sans-serif; font-size: 9.5pt; font-weight: bold; color: #1B2A4A; margin-bottom: 2px; }
  .norma-texto { font-size: 9.5pt; color: #2d3748; text-align: justify; }
  .patamar { font-weight: normal; font-size: 8.5pt; color: #64748b; }
  .chip-adotado { background: #2B6CB0; color: #fff; border-radius: 10px; padding: 1px 8px; font-size: 8pt; }
  .destaque-nivel { border: 1px solid #2B6CB0; background: #F3F8FD; padding: 8px 11px; margin-top: 8px; }
  .obs-foto { margin-top: 8px; }
  .obs-foto img { width: 65%; max-width: 380px; height: auto; display: block; margin: 10px auto 0; border: 1px solid #e2e8f0; border-radius: 4px; }
  .foto-legenda { text-align: center; font-style: italic; font-size: 9pt; color: #64748b; margin: 4px 0 0; }
  table.tabela-condicoes { width: 100%; border-collapse: collapse; font-size: 10pt; margin-bottom: 8px; }
  table.tabela-condicoes th, table.tabela-condicoes td { padding: 5px 8px; border: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
  table.tabela-condicoes th { background: #1B2A4A; color: #fff; font-family: Helvetica, Arial, sans-serif; font-size: 9.5pt; }
  table.tabela-sumario { width: 100%; border-collapse: collapse; font-size: 10pt; }
  table.tabela-sumario td { padding: 3px 4px; }
  table.tabela-sumario td.sub { padding-left: 20px; color: #4a5568; }
  .anexo-grid { display: block; }
  .anexo-grid figure { margin: 0 0 18px; page-break-inside: avoid; text-align: center; }
  .anexo-grid img { width: 80%; max-width: 460px; height: auto; margin: 0 auto; display: block; border: 1px solid #e2e8f0; border-radius: 4px; }
  .anexo-grid figcaption { text-align: center; font-size: 9pt; color: #64748b; font-style: italic; margin-top: 6px; }
  /* O encerramento é o que o leitor associa à assinatura: fica junto, com
     respiro acima e nada solto pendurado no rodapé da página. */
  .ciencia { margin-top: 34px; page-break-inside: avoid; break-inside: avoid; }
  .ciencia-linhas { display: flex; gap: 36px; margin-top: 30px; }
  .ciencia-linha { flex: 1; text-align: center; }
  .ciencia-linha .linha { border-top: 1px solid #1a202c; margin: 0 8px 6px; }
  .ciencia-linha .nome { font-weight: bold; }
  .ciencia-linha .credencial { font-size: 9pt; color: #4a5568; }
  .assinatura { margin-top: 46px; padding-top: 22px; border-top: 1px solid #e2e8f0; text-align: center; page-break-inside: avoid; break-before: avoid; page-break-before: avoid; }
  /* A assinatura não fica sozinha numa página em branco: leva consigo o fim
     da seção anterior. */
  .lista-limitacoes li:last-child { break-after: avoid; }
  .assinatura .linha { border-top: 1px solid #1a202c; width: 300px; margin: 34px auto 7px; }
  .assinatura .nome { font-weight: bold; font-size: 11.5pt; }
  .assinatura .credencial { font-size: 9.5pt; color: #4a5568; margin-top: 2px; }
  .assinatura .emitente { margin-bottom: 6px; }
  .assinatura .emitente-nome { font-family: Helvetica, Arial, sans-serif; font-weight: bold; font-size: 11pt; color: #1B2A4A; letter-spacing: .02em; }
  .assinatura .emitente-dados { font-size: 9pt; color: #4a5568; margin-top: 1px; }
  .assinatura .local-data { margin-bottom: 4px; font-size: 10.5pt; }
  .atribuicao { margin-top: 26px; padding-top: 10px; border-top: 1px solid #e2e8f0;
                text-align: center; font-family: Helvetica, Arial, sans-serif;
                font-size: 8.5pt; letter-spacing: .06em; color: #7a7a7d; }
  /* Hifenização evita os rios de espaço em branco do texto justificado. */
  p.texto, .ficha-texto, .ficha-constatacao, .obs-item, li {
    hyphens: auto; -webkit-hyphens: auto; overflow-wrap: break-word;
  }
  p.texto { text-align: justify; margin: 0 0 8px; }

  /* --- Ficha de anomalia (4.2) --- */
  .ficha { border: 1px solid #e2e8f0; border-radius: 4px; margin-bottom: 16px; page-break-inside: avoid; overflow: hidden; }
  .ficha-barra { display: flex; justify-content: space-between; align-items: center; gap: 10px; background: #1B2A4A; color: #fff; padding: 6px 12px; }
  .ficha-titulo { font-family: Helvetica, Arial, sans-serif; font-weight: bold; font-size: 10.5pt; }
  .ficha-badge { font-family: Helvetica, Arial, sans-serif; font-size: 8.5pt; font-weight: bold; padding: 2px 10px; border-radius: 10px; white-space: nowrap; }
  .ficha-corpo { padding: 12px 14px; }
  .ficha-constatacao { text-align: justify; margin-bottom: 10px; }
  .ficha-bloco { display: flex; gap: 10px; background: #f8fafc; border-left: 3px solid #cbd5e0; padding: 8px 10px; margin: 6px 0; page-break-inside: avoid; }
  /* 120px: "Causa provável" precisa de 112px e "Recomendação" de 105px neste
     corpo. Com 95px o rótulo transbordava e colava no texto ao lado. */
  .ficha-rotulo { font-family: Helvetica, Arial, sans-serif; font-size: 8.5pt; font-weight: bold; color: #1B2A4A; text-transform: uppercase; letter-spacing: .04em; width: 120px; flex-shrink: 0; padding-top: 1px; }
  .ficha-texto { font-size: 10pt; text-align: justify; flex: 1; }
  .ficha-chips { margin-top: 8px; }
  /* Uma foto ocupa a largura; a partir de duas, lado a lado. */
  .fotos-grid { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
  .fotos-grid.multi { flex-direction: row; flex-wrap: wrap; }
  .fotos-grid.multi figure { flex: 1 1 46%; }
  .fotos-grid figure { margin: 0; page-break-inside: avoid; }
  .fotos-grid img { width: 100%; max-height: 260px; object-fit: contain; border: 1px solid #e2e8f0; }
  .ficha-contexto { display: block; font-weight: normal; font-size: 8.5pt; opacity: .82; margin-top: 1px; }
  .chip { display: inline-block; background: #eef2f7; color: #1B2A4A; border: 1px solid #d6dee8; border-radius: 10px; padding: 1px 9px; font-size: 8.5pt; font-family: Helvetica, Arial, sans-serif; margin-right: 5px; }
  .chip-neutro { background: #fff; color: #64748b; border-style: dashed; font-style: italic; }
  .chip-crit { display: inline-block; padding: 1px 8px; border-radius: 10px; font-size: 8.5pt; font-weight: bold; font-family: Helvetica, Arial, sans-serif; white-space: nowrap; }

  /* --- Quadro-resumo e plano de prioridades (4.3 / 4.4) --- */
  table.tabela-quadro, table.tabela-prioridades { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin-bottom: 8px; }
  table.tabela-quadro th, table.tabela-prioridades th { background: #1B2A4A; color: #fff; font-family: Helvetica, Arial, sans-serif; font-size: 9pt; padding: 5px 7px; text-align: left; }
  table.tabela-quadro td, table.tabela-prioridades td { border: 1px solid #e2e8f0; padding: 5px 7px; vertical-align: top; }
  table.tabela-quadro tr:nth-child(even) td, table.tabela-prioridades tr:nth-child(even) td { background: #f8fafc; }
  td.num { text-align: center; font-family: Helvetica, Arial, sans-serif; font-weight: bold; color: #1B2A4A; white-space: nowrap; }

  /* --- Limitações (4.5) --- */
  ul.lista-limitacoes { margin: 0; padding-left: 18px; }
  ul.lista-limitacoes li { margin-bottom: 6px; text-align: justify; }
</style>
</head>
<body class="${previa ? "com-previa" : marcaDagua ? "com-marca" : ""}">
  ${marcaDagua ? `<div class="wm">VISTORIN</div>` : ""}

  <header>
    ${
      // v15, Profissional+: o cabeçalho é do escritório — logo, nome e
      // contatos. Sem logo, o nome ocupa o lugar da marca do Vistorin.
      identidade
        ? `<div class="marca">${
            laudo.usuario.logoUrl ? `<img class="logo-img" src="${esc(laudo.usuario.logoUrl)}" alt="Logo" />` : ""
          }<div class="marca-texto">${
            identidade.nome
              ? `<div class="marca-nome${laudo.usuario.logoUrl || timbre ? "" : " grande"}">${esc(identidade.nome)}</div>`
              : ""
          }${timbre ? `<div class="marca-credencial">${esc(timbre)}</div>` : ""}${identidade.contatos.length ? `<div class="marca-contato">${identidade.contatos.map(esc).join(" &nbsp;·&nbsp; ")}</div>` : ""}${
            identidade.endereco ? `<div class="marca-contato">${esc(identidade.endereco)}</div>` : ""
          }</div></div>`
        : laudo.usuario.logoUrl
          ? `<img class="logo-img" src="${esc(laudo.usuario.logoUrl)}" alt="Logo" />`
          : `<div class="logo">Vistorin<small>LAUDO TÉCNICO DE ENGENHARIA</small></div>`
    }
    <div class="doc-id">
      <div class="num">${versao >= 14 && perfil.modalidade === "registro" ? "RELATÓRIO" : "LAUDO"} Nº ${esc(numeroExibido(laudo))}</div>
      <div class="tipo">${esc(nome)}</div>
      ${
        revisaoDe(laudo) > 1
          ? `<div class="revisao">Revisão ${revisaoDe(laudo)} — substitui a emissão anterior</div>`
          : ""
      }
    </div>
  </header>

  ${
    versao >= 7
      ? // v7: a NBR 13752:2024 pede identificação do solicitante e do objeto
        // da vistoria como itens distintos — na cautelar e na locação são
        // pessoas e imóveis diferentes —, e do profissional com graduação.
        `<h2>Identificação</h2>
  <table class="dados">
    <tr><td class="k">Solicitante</td><td>${esc(laudo.cliente)}</td><td class="k">CPF/CNPJ</td><td>${esc(laudo.cpfCnpj || "—")}</td></tr>
    <tr><td class="k">${laudo.tipo === "INSPECAO_PREDIAL" ? "Edificação inspecionada" : laudo.tipo === "LAUDO_PERICIAL" ? "Local do objeto" : "Objeto da vistoria"}</td><td colspan="3">${esc(laudo.endereco)}</td></tr>${
      // Complemento (bloco, apto, lote) fica nas respostas — e no registro da
      // emissão. Emissões anteriores não o têm: a linha só aparece se existir.
      valorResposta(respostas, "complemento")
        ? `<tr><td class="k">Complemento</td><td colspan="3">${esc(valorResposta(respostas, "complemento"))}</td></tr>`
        : ""
    }${partesLocacao}
${ip2025Ident(laudo, versao)}${pericialIdent(laudo)}
    <tr><td class="k">Data da vistoria</td><td>${dataBR(laudo.dataVistoria)}</td><td class="k">ART/RRT</td><td>${esc(gerado?.artRrt || "—")}</td></tr>
    <tr><td class="k">Responsável técnico</td><td>${esc(
      [laudo.usuario.nome, laudo.usuario.formacao?.trim()].filter(Boolean).join(", ") || "—",
    )}</td><td class="k">CREA/CAU</td><td>${esc(laudo.usuario.crea || "—")}</td></tr>
  </table>`
      : `<h2>Dados do Solicitante</h2>
  <table class="dados">
    <tr><td class="k">Cliente</td><td>${esc(laudo.cliente)}</td><td class="k">CPF/CNPJ</td><td>${esc(laudo.cpfCnpj || "—")}</td></tr>
    <tr><td class="k">Endereço</td><td colspan="3">${esc(laudo.endereco)}</td></tr>
    <tr><td class="k">Data da vistoria</td><td>${dataBR(laudo.dataVistoria)}</td><td class="k">Responsável</td><td>${esc(laudo.usuario.nome || "—")}</td></tr>
    <tr><td class="k">CREA/CAU</td><td>${esc(laudo.usuario.crea || "—")}</td><td class="k">ART/RRT</td><td>${esc(gerado?.artRrt || "—")}</td></tr>
  </table>`
  }

  ${
    // Mapa junto ao endereço e com metade da altura: ocupava um terço da
    // primeira página com pouco valor informativo.
    mapa
      ? FLAG_PDF_V2
        ? `<div class="mapa mapa-compacto${ehCroqui(laudo) ? " mapa-croqui" : ""}"><img src="${mapa}" /><p class="mapa-legenda">${
          ehCroqui(laudo)
            ? "Croqui de localização — V: imóvel vistoriado · O: obra geradora da vistoria"
            : "Localização do imóvel vistoriado"
        }</p></div>`
        : `<h2>Localização</h2><div class="mapa"><img src="${mapa}" /></div>`
      : ""
  }

  ${sumario}

  ${corpo}

  ${
    // O anexo fotográfico repetia as mesmas imagens já exibidas nas fichas.
    // Mantido só no layout anterior, para quem desligar a flag.
    !FLAG_PDF_V2 && temFotos
      ? `<h2>Anexo Fotográfico</h2><div class="anexo-grid">${observacoes
          .map((o, i) =>
            o.imagemUrl
              ? `<figure><img src="${esc(o.imagemUrl)}" /><figcaption>Figura ${numeroFiguraDe[i]} — ${esc(o.legenda || "Registro fotográfico")}</figcaption></figure>`
              : "",
          )
          .join("")}</div>`
      : ""
  }

  <div class="assinatura">
    ${
      FLAG_PDF_V2
        ? `<div class="local-data">${
            cidadeDoEndereco(laudo.endereco)
              ? `${esc(cidadeDoEndereco(laudo.endereco))}, `
              : ""
          }${dataPorExtenso(dataDaEmissao(laudo.conteudoGerado))}.</div>`
        : ""
    }
    ${
      // Emitente pessoa jurídica, quando configurado. A assinatura logo abaixo
      // continua sendo da pessoa física: a responsabilidade técnica é dela.
      empresa
        ? `<div class="emitente">
             <div class="emitente-nome">${esc(empresa.nome)}</div>
             <div class="emitente-dados">${[
               empresa.cnpj ? `CNPJ ${esc(empresa.cnpj)}` : "",
               empresa.registro ? `CREA/CAU ${esc(empresa.registro)}` : "",
             ]
               .filter(Boolean)
               .join(" &nbsp;·&nbsp; ")}</div>
           </div>`
        : ""
    }
    ${laudo.usuario.carimboUrl ? `<img class="carimbo" src="${esc(laudo.usuario.carimboUrl)}" alt="Carimbo" />` : ""}
    <div class="linha"></div>
    <div class="nome">${esc(laudo.usuario.nome || "Responsável Técnico")}</div>
    ${versao >= 7 && laudo.usuario.formacao?.trim() ? `<div class="credencial">${esc(laudo.usuario.formacao.trim())}</div>` : ""}
    <div class="credencial">${esc(laudo.tipo === "LAUDO_PERICIAL" ? credencialPericial(valorResposta(respostas, "papelPerito")) : NOME_LAUDO[laudo.tipo] === "Inspeção Predial" ? "Responsável Técnico pela Inspeção Predial" : "Responsável Técnico")}</div>
    <div class="credencial">${esc(comSigla(laudo.usuario.crea || "—", SIGLA_CREA, "CREA/CAU nº", versao))}${
      gerado?.artRrt ? ` &nbsp;·&nbsp; ${esc(comSigla(gerado.artRrt, SIGLA_ART, "ART/RRT nº", versao))}` : ""
    }</div>
    ${FLAG_PDF_V2 ? "" : `<div>Emitido em ${dataPorExtenso(dataDaEmissao(laudo.conteudoGerado))}</div>`}
  </div>
  ${cienciaLocacao}

  ${
    // Atribuição ao final do documento, no plano gratuito. Fica depois da
    // assinatura para não se confundir com a responsabilidade técnica.
    previa
      ? `<div class="atribuicao">Prévia sem validade, gerada no Vistorin. Para emitir o laudo, desbloqueie-o em vistorin.com.br.</div>`
      : marcaDagua
        ? `<div class="atribuicao">Documento elaborado com o Vistorin · vistorin.com.br</div>`
        : ""
  }
</body>
</html>`;
}

/**
 * Cabeçalho e rodapé corridos (4.1).
 *
 * Da página 2 em diante o documento era anônimo. Estes templates são
 * renderizados pelo Chrome fora do fluxo da página, então NÃO herdam o CSS do
 * documento — daí os estilos inline. Sem font-size explícito o Chrome usa 0 e
 * nada aparece; é a pegadinha clássica desta API.
 */
function cabecalhoTemplate(laudo: LaudoCompleto): string {
  const doc = versaoDoLayout(laudo) >= 14 && laudo.tipo === "RELATORIO_FOTOGRAFICO" ? "Relatório" : "Laudo";
  const titulo = `${doc} ${esc(numeroExibido(laudo))} — ${esc(NOME_LAUDO[laudo.tipo])}`;
  // box-sizing é obrigatório: sem ele, width:100% + padding estoura a largura
  // da página e o conteúdo à direita é cortado (o template não herda o CSS do
  // documento).
  return `<div style="box-sizing:border-box;width:100%;font-family:Helvetica,Arial,sans-serif;
      font-size:8pt;color:#64748b;padding:0 2cm 4px;margin-top:8px;
      border-bottom:0.5px solid #cbd5e0;-webkit-print-color-adjust:exact;">
      <span>${titulo}</span>
    </div>`;
}

function rodapeTemplate(laudo: LaudoCompleto, marcaDagua: boolean, identidade: Identidade | null = null, previa = false): string {
  // v15, Profissional+: o rodapé leva o nome do escritório e o primeiro
  // contato, em vez do registro (que já está na identificação e na assinatura).
  const doEscritorio =
    identidade && identidade.contatos.length
      ? [identidade.nome, identidade.contatos[0]].filter(Boolean).join(" · ")
      : null;
  const resp = doEscritorio ?? [
    laudo.usuario.nome,
    laudo.usuario.crea ? comSigla(laudo.usuario.crea, SIGLA_CREA, "CREA/CAU", versaoDoLayout(laudo)) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  // No plano gratuito a atribuição acompanha todas as páginas, ao centro,
  // entre o responsável e a paginação.
  const centro = previa
    ? `<span style="white-space:nowrap;color:#b91c1c;font-weight:bold;">PRÉVIA SEM VALIDADE</span>`
    : marcaDagua
    ? `<span style="white-space:nowrap;opacity:.85;">Elaborado com Vistorin · vistorin.com.br</span>`
    : `<span></span>`;
  return `<div style="box-sizing:border-box;width:100%;font-family:Helvetica,Arial,sans-serif;
      font-size:8pt;color:#64748b;padding:4px 2cm 0;margin-bottom:8px;
      border-top:0.5px solid #cbd5e0;display:flex;justify-content:space-between;align-items:center;
      -webkit-print-color-adjust:exact;">
      <span>${esc(resp || "Responsável técnico")}</span>
      ${centro}
      <span style="white-space:nowrap;">Página <span class="pageNumber"></span> de <span class="totalPages"></span></span>
    </div>`;
}

/** Alguma foto do laudo não carregou na renderização (ver gerarPDF). */
export class FotosIndisponiveis extends Error {
  constructor(public quantidade: number) {
    super(
      `${quantidade === 1 ? "Uma foto não carregou" : `${quantidade} fotos não carregaram`}. Tente novamente em alguns minutos.`,
    );
  }
}

export async function gerarPDF(laudo: LaudoCompleto, plano: Plano, opcoes: OpcoesRender = {}): Promise<Buffer> {
  // O croqui da cautelar é item mínimo do laudo (IBAPE/SP 2025, 7-g): sai em
  // todos os planos — o plano limita a assistência, nunca o documento. O mapa
  // simples de localização continua a partir do Profissional.
  // v13: com o croqui marcado pelo perito, ele vale sozinho — não depende das
  // coordenadas do endereço (que o plano Gratuito não localiza).
  const croqui = croquiManual(laudo);
  const obra = enderecoObraDoCroqui(laudo);
  const temCoordenadas = laudo.latitude != null && laudo.longitude != null;
  const mapa = croqui
    ? await mapaBase64(null, null, null, croqui)
    : temCoordenadas && (obra || RANK[plano] >= RANK.PROFISSIONAL)
      ? await mapaBase64(laudo.latitude!, laudo.longitude!, obra)
      : null;

  const html = montarHTML(laudo, plano, mapa, opcoes);
  // Laudo pericial: documentos em PDF dos anexos entram no fim, depois da
  // assinatura (lib/anexosPdf.ts). Dentro da fila: juntar também pesa.
  const documentos =
    laudo.tipo === "LAUDO_PERICIAL" ? documentosDoLaudo(laudo.observacoes, String((laudo as { id?: unknown }).id ?? "")) : [];
  return filaChrome.executar(async () => {
    const pdf = await renderizarPdf(laudo, plano, html, Boolean(opcoes.previa));
    return documentos.length ? juntarDocumentos(pdf, numeroExibido(laudo), documentos, lerPdf) : pdf;
  });
}

/** Um Chrome por vez no servidor (ver lib/filaUnica.ts). */
const filaChrome = criarFilaUnica();

/**
 * Teto de uma renderização. Passou disso, o Chrome é encerrado à força: a fila
 * não pode ficar presa num navegador travado.
 */
const TEMPO_MAX_RENDER_MS = 90_000;

async function renderizarPdf(laudo: LaudoCompleto, plano: Plano, html: string, previa = false): Promise<Buffer> {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      // Memória (o Render tem 512 MB para tudo): um único processo de página
      // e sem isolamento por site — o HTML é nosso, sem script e sem iframe.
      "--renderer-process-limit=1",
      "--disable-site-isolation-trials",
      "--disable-features=site-per-process,BackForwardCache,PaintHolding",
      "--disable-extensions",
      "--mute-audio",
    ],
    // Em produção, defina PUPPETEER_EXECUTABLE_PATH se o Chrome não for
    // resolvido automaticamente; localmente o puppeteer encontra sozinho.
    ...(process.env.PUPPETEER_EXECUTABLE_PATH
      ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH }
      : {}),
  });
  const trava = setTimeout(() => {
    console.error(`[pdf] renderização passou de ${TEMPO_MAX_RENDER_MS / 1000}s — encerrando o Chrome`);
    browser.process()?.kill("SIGKILL");
  }, TEMPO_MAX_RENDER_MS);
  try {
    const page = await browser.newPage();
    // O HTML do laudo não tem script: sem JavaScript na página, e o Chrome só
    // busca as imagens do Cloudinary da conta (nada de rede interna — SSRF).
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", (r) => {
      if (requisicaoPdfPermitida(r.url())) void r.continue();
      else {
        console.warn(`[pdf] requisição bloqueada: ${r.url().slice(0, 120)}`);
        void r.abort("blockedbyclient");
      }
    });
    // Carrega o HTML e espera a rede ficar ociosa (0 conexões por 500 ms) — o
    // antigo waitUntil "networkidle0", que o setContent deixou de aceitar no
    // puppeteer 25.
    const carregar = async () => {
      await page.setContent(html, { waitUntil: "load" });
      await page.waitForNetworkIdle({ idleTime: 500 });
    };
    await carregar();

    // O PDF emitido é guardado como definitivo e, depois do prazo de guarda,
    // é a única cópia das fotos. Se alguma foto não carregou (instabilidade
    // do Cloudinary), tenta de novo uma vez e, se persistir, falha em vez de
    // produzir um documento com a imagem quebrada. Logo e carimbo ficam fora:
    // a falta deles não pode travar a emissão.
    const fotosQuebradas = () =>
      page.evaluate(
        `Array.from(document.querySelectorAll("img:not(.logo-img):not(.carimbo)")).filter((i) => !(i.complete && i.naturalWidth > 0)).length`,
      ) as Promise<number>;
    if ((await fotosQuebradas()) > 0) {
      await carregar();
      const n = await fotosQuebradas();
      if (n > 0) throw new FotosIndisponiveis(n);
    }

    const cabecalhoRodape = FLAG_PDF_V2
      ? {
          displayHeaderFooter: true,
          headerTemplate: cabecalhoTemplate(laudo),
          footerTemplate: rodapeTemplate(laudo, plano === "GRATUITO" && !previa, identidadeDoLaudo(laudo, plano), previa),
        }
      : {};

    const pdf = await page.pdf({
      format: "A4",
      // Margens maiores no topo/base quando há cabeçalho e rodapé corridos.
      margin: FLAG_PDF_V2
        ? { top: "2.6cm", right: "2cm", bottom: "2.2cm", left: "2.5cm" }
        : { top: "2.5cm", right: "2cm", bottom: "2.5cm", left: "2.5cm" },
      printBackground: true,
      ...cabecalhoRodape,
    });
    return Buffer.from(pdf);
  } finally {
    clearTimeout(trava);
    await browser.close().catch(() => undefined);
  }
}
