import type { ObservacaoItem } from "@/types/laudo";

/**
 * Laudo Pericial: capítulos, quesitos, importação de texto pronto e a
 * verificação dos itens mínimos da norma.
 *
 * Espelha backend/src/lib/pericial.ts (chaves, títulos e leitura dos dados) —
 * mudar os dois juntos. Base: ABNT NBR 13752:2024 (7.2, 7.3.3.4.7 e
 * 7.3.3.4.8), CPC art. 473 e Norma Básica para Perícias de Engenharia do
 * IBAPE/SP (2002 e 2015).
 */

export type ChaveCapitulo =
  | "objeto"
  | "pressupostos"
  | "diligencias"
  | "documentos"
  | "historico"
  | "metodologia"
  | "ocorrencias"
  | "nexo"
  | "consequencias"
  | "reparos"
  | "quesitos"
  | "conclusao"
  | "livre";

export interface Capitulo {
  id: string;
  chave: ChaveCapitulo;
  titulo: string;
  texto: string;
  /** Número no texto importado: os subtítulos "5.2" são renumerados no PDF. */
  numeroOriginal?: string;
}

export interface Quesito {
  id: string;
  parte: string;
  quesito: string;
  resposta: string;
}

interface Modelo {
  titulo: string;
  /** Orientação curta, com a fonte. Aparece no editor, nunca no PDF. */
  orientacao: string;
  opcional?: boolean;
}

export const MODELO: Record<Exclude<ChaveCapitulo, "livre">, Modelo> = {
  objeto: {
    titulo: "Objeto, Objetivo e Finalidade",
    orientacao:
      "O que foi periciado, o que se quer esclarecer e para que serve o laudo (NBR 13752, 7.3.3.4.8-b e c; CPC, art. 473, I).",
  },
  pressupostos: {
    titulo: "Pressupostos, Ressalvas e Condições Limitantes",
    orientacao:
      "Premissas adotadas e limites do trabalho: o que não pôde ser verificado, informações recebidas de terceiros, elementos já demolidos (7.3.3.4.8-d). Em branco, entram as ressalvas padrão do Vistorin.",
  },
  diligencias: {
    titulo: "Vistorias e Diligências",
    orientacao:
      "Data de cada vistoria, quem esteve presente (partes, assistentes técnicos) e o que foi feito (7.3.3.4.8-e e f). Na perícia judicial, registre a comunicação prévia aos assistentes (CPC, art. 466, § 2º).",
  },
  documentos: {
    titulo: "Documentos Considerados",
    orientacao:
      "Projetos, contratos, notas fiscais, registros, fotos de terceiros, normas e bibliografia consultados (7.3.3.4.8-g; 7.2.1). Cite a fonte de cada um.",
  },
  historico: {
    titulo: "Histórico (Anamnese)",
    orientacao:
      "Cronologia dos fatos, com as datas (7.2.2-a; IBAPE/SP, 7.1.1). Dica: uma linha por evento no formato data [TAB] evento vira tabela no PDF.",
  },
  metodologia: {
    titulo: "Metodologia Investigativa",
    orientacao:
      "O método usado e por que ele é aceito na área (CPC, art. 473, III): inspeção, medições, prospecções, ensaios, análise documental (7.3.3.4.2 e 7.3.3.4.3).",
  },
  ocorrencias: {
    titulo: "Descrição das Ocorrências",
    orientacao:
      "Texto de abertura, opcional. As fichas da etapa 3 entram logo abaixo, com fotos e a classificação por origem e natureza (7.3.3.4.8-h e j).",
  },
  nexo: {
    titulo: "Análise do Nexo Causal",
    orientacao:
      "Os mecanismos que explicam as ocorrências, suas origens e agentes causadores (7.3.3.4.8-i). Havendo mais de uma hipótese, apresente todas, cada uma com a sua fundamentação (5-f).",
  },
  consequencias: {
    titulo: "Consequências e Responsabilidades Técnicas",
    orientacao:
      "A critério do perito: consequências das ocorrências e responsabilidades técnicas pela origem e natureza (7.3.3.4.7-a e b). Sem juízo sobre o direito das partes (5-f).",
    opcional: true,
  },
  reparos: {
    titulo: "Reparos e Estimativa de Custos",
    orientacao:
      "A critério do perito: reparos necessários, quantidades e custos, separados pela natureza das ocorrências, com a fonte dos preços (7.3.3.4.7-c).",
    opcional: true,
  },
  quesitos: {
    titulo: "Respostas aos Quesitos",
    orientacao:
      "Os quesitos ficam na lista própria, logo abaixo; este texto é opcional. Cada quesito precisa de resposta fundamentada (CPC, art. 473, IV; NBR 13752, 5-g).",
  },
  conclusao: {
    titulo: "Conclusão",
    orientacao: "Considerações finais, objetivas, que respondam ao objetivo da perícia (7.3.3.4.8-l).",
  },
};

export const ORDEM_PADRAO = Object.keys(MODELO) as Exclude<ChaveCapitulo, "livre">[];

export function novoId(prefixo = "cap"): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${prefixo}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function capitulosPadrao(): Capitulo[] {
  return ORDEM_PADRAO.map((chave) => ({ id: novoId(), chave, titulo: MODELO[chave].titulo, texto: "" }));
}

export function lerCapitulos(respostas: Record<string, unknown> | null | undefined): Capitulo[] {
  const bruto = respostas?.capitulos;
  if (!Array.isArray(bruto) || !bruto.length) return capitulosPadrao();
  return bruto
    .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === "object")
    .map((c) => ({
      id: typeof c.id === "string" ? c.id : novoId(),
      chave: (typeof c.chave === "string" && (c.chave in MODELO || c.chave === "livre") ? c.chave : "livre") as ChaveCapitulo,
      titulo: typeof c.titulo === "string" ? c.titulo : "",
      texto: typeof c.texto === "string" ? c.texto : "",
      ...(typeof c.numeroOriginal === "string" && c.numeroOriginal ? { numeroOriginal: c.numeroOriginal } : {}),
    }));
}

export function lerQuesitos(respostas: Record<string, unknown> | null | undefined): Quesito[] {
  const bruto = respostas?.quesitos;
  if (!Array.isArray(bruto)) return [];
  return bruto
    .filter((q): q is Record<string, unknown> => Boolean(q) && typeof q === "object")
    .map((q) => ({
      id: typeof q.id === "string" ? q.id : novoId("q"),
      parte: typeof q.parte === "string" ? q.parte : "",
      quesito: typeof q.quesito === "string" ? q.quesito : "",
      resposta: typeof q.resposta === "string" ? q.resposta : "",
    }));
}

export const ehAnexo = (o: Pick<ObservacaoItem, "papel">) => o.papel === "anexo";

const ROMANOS: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];
export function romano(n: number): string {
  let r = "";
  let x = Math.max(1, Math.floor(n));
  for (const [v, s] of ROMANOS) {
    while (x >= v) {
      r += s;
      x -= v;
    }
  }
  return r;
}

// --- Importação de texto pronto ----------------------------------------------

export type DestinoImportado = ChaveCapitulo | "ignorar";

export interface CapituloImportado {
  numeroOriginal: string;
  tituloOriginal: string;
  texto: string;
  destino: DestinoImportado;
  /** Por que o Vistorin sugere ignorar (é ele que monta essa parte). */
  motivo?: string;
}

export interface Importacao {
  /** Texto antes do primeiro capítulo (título, quadro de identificação...). */
  preambulo: string;
  capitulos: CapituloImportado[];
}

/** "17. CONCLUSÃO TÉCNICA", "4 - Metodologia", "5) Histórico" — capítulo, não subitem. */
const TITULO_CAPITULO = /^\s*(\d{1,2})\s*(?:[.)]|\s[-–—])?\s+(\S.{1,138})$/;

function pareceTitulo(resto: string): boolean {
  const t = resto.trim();
  if (/[.;:,]$/.test(t) || /^\d/.test(t)) return false;
  return t.length <= 140;
}

const REGRAS: [RegExp, DestinoImportado, string?][] = [
  [/rela[cç][aã]o de anexos|^anexos?\b/i, "ignorar", "A relação de anexos é montada pelo Vistorin a partir dos anexos fotográficos e da ART."],
  [/encerramento/i, "ignorar", "O encerramento, o local, a data e a assinatura são do Vistorin."],
  [/quesito/i, "quesitos"],
  [/conclus|parecer (t[eé]cnico )?conclusivo/i, "conclusao"],
  [/nexo|causalidade/i, "nexo"],
  [/repar|custo|preju[ií]zo|or[cç]amento|quantifica/i, "reparos"],
  [/consequ[eê]ncia|responsabilidade/i, "consequencias"],
  [/metodolog|procedimento|m[eé]todo/i, "metodologia"],
  [/hist[oó]ric|anamnese|cronolog|descri[cç][aã]o dos fatos/i, "historico"],
  [/documento/i, "documentos"],
  [/vistoria|dilig[eê]ncia/i, "diligencias"],
  [/pressupost|ressalva|limita|premissa/i, "pressupostos"],
  [/ocorr[eê]ncia|caracteriza|constata|danos|anomalia|manifesta[cç]/i, "ocorrencias"],
  [/objeto|objetivo|finalidade/i, "objeto"],
];

function destinoDoTitulo(titulo: string): { destino: DestinoImportado; motivo?: string } {
  for (const [re, destino, motivo] of REGRAS) if (re.test(titulo)) return { destino, motivo };
  return { destino: "livre" };
}

interface CapituloBruto {
  numeroOriginal: string;
  tituloOriginal: string;
  texto: string;
}

/**
 * Destino sugerido para cada capítulo, na ordem. Um destino já usado vira
 * capítulo livre, com o título original — nada se perde nem se funde em
 * silêncio. Usado na colagem e na importação do Word.
 */
export function sugerirDestinos(capitulos: CapituloBruto[]): CapituloImportado[] {
  const usados = new Set<DestinoImportado>();
  return capitulos.map((c) => {
    const sugerido = destinoDoTitulo(c.tituloOriginal);
    const destino =
      sugerido.destino !== "ignorar" && sugerido.destino !== "livre" && usados.has(sugerido.destino)
        ? "livre"
        : sugerido.destino;
    if (destino !== "ignorar" && destino !== "livre") usados.add(destino);
    return { ...c, texto: c.texto.trim(), destino, motivo: destino === "ignorar" ? sugerido.motivo : undefined };
  });
}

/**
 * Separa um laudo colado em capítulos pelos títulos numerados de primeiro
 * nível (1, 2, 3...) e sugere onde cada um entra. Subitens ("5.2") ficam
 * dentro do capítulo.
 */
export function importarTexto(texto: string): Importacao {
  const linhas = texto.replace(/\r\n?/g, "\n").split("\n");
  const capitulos: CapituloBruto[] = [];
  const preambulo: string[] = [];
  let atual: CapituloBruto | null = null;
  let ultimoNumero = 0;

  for (const linha of linhas) {
    const m = linha.match(TITULO_CAPITULO);
    const numero = m ? Number(m[1]) : NaN;
    // Capítulo: título curto, numeração crescente (sem saltos grandes) —
    // evita tomar "1. Verificar o muro." de uma lista como capítulo.
    if (m && pareceTitulo(m[2]) && numero > ultimoNumero && numero <= ultimoNumero + 3) {
      atual = { numeroOriginal: String(numero), tituloOriginal: m[2].replace(/\t+/g, " ").trim(), texto: "" };
      capitulos.push(atual);
      ultimoNumero = numero;
      continue;
    }
    if (atual) atual.texto += `${linha}\n`;
    else preambulo.push(linha);
  }
  return { preambulo: preambulo.join("\n").trim(), capitulos: sugerirDestinos(capitulos) };
}

/** Título com a primeira letra maiúscula e o resto como veio, sem CAIXA ALTA. */
export function tituloLegivel(t: string): string {
  const s = t.trim();
  if (s !== s.toUpperCase()) return s;
  const minusculas = new Set(["a", "o", "e", "de", "da", "do", "das", "dos", "em", "na", "no", "nas", "nos", "por", "para", "com", "à", "ao", "aos", "às"]);
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((p, i) => (i > 0 && minusculas.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");
}

/**
 * Capítulos a partir da importação: na ordem do texto, e os capítulos-padrão
 * que o texto não tinha entram vazios antes da conclusão (para o perito ver o
 * que falta).
 */
export function capitulosDaImportacao(imp: Importacao): Capitulo[] {
  const importados: Capitulo[] = imp.capitulos
    .filter((c) => c.destino !== "ignorar")
    .map((c) => ({
      id: novoId(),
      chave: c.destino as ChaveCapitulo,
      titulo: tituloLegivel(c.tituloOriginal),
      texto: c.texto,
      numeroOriginal: c.numeroOriginal,
    }));
  const presentes = new Set(importados.map((c) => c.chave));
  const faltantes: Capitulo[] = ORDEM_PADRAO.filter((k) => !presentes.has(k)).map((chave) => ({
    id: novoId(),
    chave,
    titulo: MODELO[chave].titulo,
    texto: "",
  }));
  const iConclusao = importados.findIndex((c) => c.chave === "conclusao");
  const semConclusao = faltantes.filter((c) => c.chave !== "conclusao");
  const conclusaoFaltante = faltantes.filter((c) => c.chave === "conclusao");
  return iConclusao >= 0
    ? [...importados.slice(0, iConclusao), ...semConclusao, ...importados.slice(iConclusao)]
    : [...importados, ...semConclusao, ...conclusaoFaltante];
}

// --- Verificação dos itens mínimos ---------------------------------------------

export interface ItemVerificacao {
  rotulo: string;
  fonte: string;
  ok: boolean;
  /** Preenchido automaticamente pelo Vistorin. */
  automatico?: boolean;
  dica?: string;
}

const temTexto = (caps: Capitulo[], chave: ChaveCapitulo) => caps.some((c) => c.chave === chave && c.texto.trim());

/**
 * Itens mínimos do laudo de causalidade (NBR 13752:2024, 7.3.3.4.8) e do art.
 * 473 do CPC. Não bloqueia a emissão (o bloqueio é só para quesito sem
 * resposta e marcações para completar); mostra o que falta.
 */
export function verificarNorma(entrada: {
  respostas: Record<string, unknown> | null | undefined;
  observacoes: ObservacaoItem[];
  conclusao?: string;
}): ItemVerificacao[] {
  const r = entrada.respostas ?? {};
  const caps = lerCapitulos(r);
  const quesitos = lerQuesitos(r).filter((q) => q.quesito.trim());
  const ocorrencias = entrada.observacoes.filter((o) => !ehAnexo(o) && (o.texto?.trim() || o.textoEnriquecido?.trim() || o.titulo?.trim()));
  const fotos = entrada.observacoes.reduce((n, o) => n + (o.imagemUrl ? 1 : 0) + (o.imagens?.length ?? 0), 0);
  const preenchido = (id: string) => typeof r[id] === "string" && (r[id] as string).trim() !== "";

  return [
    { rotulo: "Identificação do solicitante", fonte: "7.3.3.4.8-a", ok: true, automatico: true },
    { rotulo: "Identificação do objeto", fonte: "7.3.3.4.8-b; CPC 473, I", ok: preenchido("objetoPericia") || temTexto(caps, "objeto") },
    { rotulo: "Objetivo e finalidade", fonte: "7.3.3.4.8-c", ok: preenchido("finalidade") && temTexto(caps, "objeto"), dica: "Escreva o objetivo no capítulo de objeto." },
    {
      rotulo: "Pressupostos, ressalvas e condições limitantes",
      fonte: "7.3.3.4.8-d",
      ok: true,
      automatico: !temTexto(caps, "pressupostos"),
      dica: temTexto(caps, "pressupostos") ? undefined : "Em branco: entram as ressalvas padrão do Vistorin.",
    },
    { rotulo: "Data(s) da(s) vistoria(s)", fonte: "7.3.3.4.8-e", ok: true, automatico: true },
    { rotulo: "Procedimentos adotados na vistoria", fonte: "7.3.3.4.8-f", ok: temTexto(caps, "diligencias") || temTexto(caps, "metodologia") },
    { rotulo: "Documentos considerados", fonte: "7.3.3.4.8-g", ok: temTexto(caps, "documentos") },
    { rotulo: "Descrição detalhada das ocorrências", fonte: "7.3.3.4.8-h", ok: ocorrencias.length > 0 || temTexto(caps, "ocorrencias") },
    { rotulo: "Análise do nexo causal", fonte: "7.3.3.4.8-i", ok: temTexto(caps, "nexo") },
    {
      rotulo: "Classificação das ocorrências (origem e natureza)",
      fonte: "7.3.3.4.8-j",
      ok: ocorrencias.length === 0 || ocorrencias.every((o) => o.origem && o.natureza),
      dica: ocorrencias.length === 0 ? "Sem fichas de ocorrência: a classificação fica no texto." : undefined,
    },
    { rotulo: "Relatório fotográfico", fonte: "7.3.3.4.8-k; CPC 473, § 3º", ok: fotos > 0 },
    { rotulo: "Conclusão", fonte: "7.3.3.4.8-l", ok: temTexto(caps, "conclusao") || Boolean(entrada.conclusao?.trim()) },
    { rotulo: "Método e sua aceitação na área", fonte: "CPC 473, III", ok: temTexto(caps, "metodologia") },
    {
      rotulo: "Resposta a cada quesito",
      fonte: "CPC 473, IV; NBR 13752, 5-g",
      ok: quesitos.every((q) => q.resposta.trim()),
      dica: quesitos.length ? undefined : "Sem quesitos: não se aplica.",
    },
    { rotulo: "Local, data, assinatura e relação de anexos", fonte: "7.3.3.4.8-m a o", ok: true, automatico: true },
  ];
}
