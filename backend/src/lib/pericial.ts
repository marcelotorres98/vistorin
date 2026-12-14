/**
 * Laudo Pericial (layout v19) — perícia de engenharia com capítulos próprios.
 *
 * Base normativa:
 *  - ABNT NBR 13752:2024, 7.3.3.4.8: conteúdo mínimo do laudo de análise de
 *    causalidade (solicitante, objeto, objetivo e finalidade, pressupostos e
 *    ressalvas, datas e procedimentos, documentos, descrição das ocorrências,
 *    nexo causal, classificação, relatório fotográfico, conclusão, local e
 *    data, assinatura e relação de anexos); 5-g: quesitos transcritos e
 *    respondidos; 7.3.3.4.7: consequências, responsabilidades e reparos com
 *    custos, a critério do perito.
 *  - CPC (Lei 13.105/2015), art. 473: objeto, análise técnica, método e
 *    resposta conclusiva a cada quesito; § 3º: planilhas, plantas, fotos.
 *  - Norma Básica para Perícias de Engenharia do IBAPE/SP (2015), item 9:
 *    solicitante, objetivo, objeto, histórico, constatações, análises,
 *    respostas aos quesitos, conclusões e encerramento; (2002), 8.6–8.8:
 *    resposta fundamentada a cada quesito, encerramento com o número de
 *    fotografias e anexos, anexos citados no laudo.
 *
 * Os dados ficam em `respostasTemplate` (capítulos e quesitos), e não em
 * colunas novas: entram no registro da emissão sem mudar o banco.
 * Espelhado em frontend/lib/pericial.ts — mudar os dois juntos.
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
  /**
   * Número do capítulo no texto importado ("5"): os subtítulos "5.2" são
   * renumerados para o número que o capítulo recebe no laudo.
   */
  numeroOriginal?: string;
}

export interface Quesito {
  id: string;
  /** Quem formulou: "Juízo", "Autor", "Réu", "Solicitante"... */
  parte: string;
  quesito: string;
  resposta: string;
}

export const TITULO_PADRAO: Record<Exclude<ChaveCapitulo, "livre">, string> = {
  objeto: "Objeto, Objetivo e Finalidade",
  pressupostos: "Pressupostos, Ressalvas e Condições Limitantes",
  diligencias: "Vistorias e Diligências",
  documentos: "Documentos Considerados",
  historico: "Histórico (Anamnese)",
  metodologia: "Metodologia Investigativa",
  ocorrencias: "Descrição das Ocorrências",
  nexo: "Análise do Nexo Causal",
  consequencias: "Consequências e Responsabilidades Técnicas",
  reparos: "Reparos e Estimativa de Custos",
  quesitos: "Respostas aos Quesitos",
  conclusao: "Conclusão",
};

/** Capítulos na ordem da norma; usados quando o laudo ainda não tem os seus. */
export const ORDEM_PADRAO: Exclude<ChaveCapitulo, "livre">[] = [
  "objeto",
  "pressupostos",
  "diligencias",
  "documentos",
  "historico",
  "metodologia",
  "ocorrencias",
  "nexo",
  "consequencias",
  "reparos",
  "quesitos",
  "conclusao",
];

function ehTexto(v: unknown): v is string {
  return typeof v === "string";
}

/** Capítulos gravados (tolerante a dado malformado: nada derruba o PDF). */
export function lerCapitulos(respostas: Record<string, unknown> | null | undefined): Capitulo[] {
  const bruto = respostas?.capitulos;
  if (!Array.isArray(bruto) || !bruto.length) {
    return ORDEM_PADRAO.map((chave) => ({ id: chave, chave, titulo: TITULO_PADRAO[chave], texto: "" }));
  }
  return bruto
    .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === "object")
    .map((c, i) => {
      const chave = (ehTexto(c.chave) && (c.chave in TITULO_PADRAO || c.chave === "livre") ? c.chave : "livre") as ChaveCapitulo;
      return {
        id: ehTexto(c.id) ? c.id : `cap-${i}`,
        chave,
        titulo: ehTexto(c.titulo) && c.titulo.trim() ? c.titulo.trim() : chave === "livre" ? "Capítulo" : TITULO_PADRAO[chave],
        texto: ehTexto(c.texto) ? c.texto : "",
        ...(ehTexto(c.numeroOriginal) && c.numeroOriginal ? { numeroOriginal: c.numeroOriginal } : {}),
      };
    });
}

export function lerQuesitos(respostas: Record<string, unknown> | null | undefined): Quesito[] {
  const bruto = respostas?.quesitos;
  if (!Array.isArray(bruto)) return [];
  return bruto
    .filter((q): q is Record<string, unknown> => Boolean(q) && typeof q === "object")
    .map((q, i) => ({
      id: ehTexto(q.id) ? q.id : `q-${i}`,
      parte: ehTexto(q.parte) ? q.parte.trim() : "",
      quesito: ehTexto(q.quesito) ? q.quesito.trim() : "",
      resposta: ehTexto(q.resposta) ? q.resposta.trim() : "",
    }))
    .filter((q) => q.quesito);
}

/** Item da etapa 3 que é anexo fotográfico (não ocorrência). */
export function ehAnexo(o: unknown): boolean {
  return Boolean(o) && typeof o === "object" && (o as { papel?: unknown }).papel === "anexo";
}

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

/** Credencial sob a assinatura, conforme a atuação. */
export function credencialPericial(papel: unknown): string {
  return typeof papel === "string" && /juízo|juizo/i.test(papel) ? "Perito do Juízo" : "Perito";
}

/**
 * O Laudo Pericial exige recursos do Perito: assinatura, laudo avulso ou o
 * teste. Fica de fora só o laudo do antigo plano Gratuito.
 */
export const ERRO_PERICIAL_PLANO = "O Laudo Pericial está disponível no Perito, no laudo avulso e no teste grátis.";
export function tipoNoPlano(tipo: string, plano: string): boolean {
  return tipo !== "LAUDO_PERICIAL" || plano !== "GRATUITO";
}

/*
 * Estrutura compartilhada pelo PDF e pelo DOCX: os dois precisam dar os mesmos
 * capítulos, na mesma numeração, com a mesma relação de anexos e o mesmo
 * encerramento — o DOCX não pode divergir do documento emitido.
 */

/**
 * Capítulos na ordem em que saem no laudo. Os que não podem faltar, mesmo que
 * o perito os tenha apagado, entram aqui: as ressalvas (item mínimo,
 * 7.3.3.4.8-d) logo depois do objeto; as fichas e os quesitos antes da
 * conclusão. Entram ANTES da numeração, para a renumeração dos subtítulos
 * importados continuar certa.
 */
export function capitulosDoLaudo(
  respostas: Record<string, unknown> | null | undefined,
  { temOcorrencias, temQuesitos }: { temOcorrencias: boolean; temQuesitos: boolean },
): Capitulo[] {
  const lista = lerCapitulos(respostas);
  const chaves = new Set(lista.map((c) => c.chave));
  const virtual = (chave: Exclude<ChaveCapitulo, "livre">): Capitulo => ({ id: `auto-${chave}`, chave, titulo: TITULO_PADRAO[chave], texto: "" });
  const antesDaConclusao = (c: Capitulo) => {
    const i = lista.findIndex((x) => x.chave === "conclusao");
    lista.splice(i >= 0 ? i : lista.length, 0, c);
  };
  if (!chaves.has("pressupostos")) {
    const i = lista.findIndex((x) => x.chave === "objeto");
    lista.splice(i >= 0 ? i + 1 : 0, 0, virtual("pressupostos"));
  }
  if (temOcorrencias && !chaves.has("ocorrencias")) antesDaConclusao(virtual("ocorrencias"));
  if (temQuesitos && !chaves.has("quesitos")) antesDaConclusao(virtual("quesitos"));
  return lista;
}

/** Quesitos agrupados por quem os formulou, na ordem em que aparecem. */
export function quesitosPorParte(quesitos: Quesito[]): { titulo: string; quesitos: Quesito[] }[] {
  const grupos = new Map<string, Quesito[]>();
  for (const q of quesitos) grupos.set(q.parte, [...(grupos.get(q.parte) ?? []), q]);
  return [...grupos.entries()].map(([parte, qs]) => ({ titulo: parte ? `Quesitos — ${parte}` : "Quesitos", quesitos: qs }));
}

interface AnexoResumo {
  titulo?: string | null;
  imagemUrl?: string | null;
  imagens?: unknown[] | null;
}

/** Título do capítulo dos anexos: "Anexos" quando algum é documento em PDF. */
export function tituloAnexos(temDocumento: boolean): string {
  return temDocumento ? "Anexos" : "Anexos Fotográficos";
}

/** Linha da relação de anexos (7.3.3.4.8-o). */
export function linhaRelacaoAnexo(a: AnexoResumo, indice: number, paginasDocumento?: number): string {
  const n = (a.imagemUrl ? 1 : 0) + (Array.isArray(a.imagens) ? a.imagens.length : 0);
  const partes = [
    n ? `${n} ${n === 1 ? "foto" : "fotos"}` : "",
    paginasDocumento ? `documento em PDF, ${paginasDocumento} ${paginasDocumento === 1 ? "página" : "páginas"}` : "",
  ].filter(Boolean);
  return `Anexo ${romano(indice + 1)} — ${a.titulo?.trim() || (paginasDocumento ? "Documento" : "Registro fotográfico")}${
    partes.length ? ` (${partes.join("; ")})` : ""
  }.`;
}

/**
 * Encerramento com o número de capítulos, figuras e anexos (IBAPE/SP 2002,
 * 8.7). "Anexo fotográfico" só quando nenhum anexo é documento em PDF.
 */
export function textoEncerramento({
  capitulos,
  figuras,
  anexos,
  temDocumento,
}: {
  capitulos: number;
  figuras: number;
  anexos: number;
  temDocumento: boolean;
}): string {
  const nomeAnexo = temDocumento ? ["anexo", "anexos"] : ["anexo fotográfico", "anexos fotográficos"];
  const partes = [
    `${capitulos} capítulos`,
    figuras ? `${figuras} ${figuras === 1 ? "figura" : "figuras"}` : "",
    anexos ? `${anexos} ${anexos === 1 ? nomeAnexo[0] : nomeAnexo[1]}` : "",
  ].filter(Boolean);
  const lista = partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}` : partes[0];
  return `Nada mais havendo a esclarecer, encerra-se o presente laudo, composto de ${lista}, assinado pelo profissional responsável.`;
}

/** Linhas próprias da identificação do laudo pericial (rótulo, valor). */
export function identificacaoPericial(valor: (id: string) => string): [string, string][] {
  const linhas: [string, string][] = [
    ["Descrição do objeto", valor("objetoPericia")],
    ["Atuação", valor("papelPerito")],
    ["Finalidade", valor("finalidade")],
    ["Processo", valor("processo")],
    ["Juízo / Tribunal", valor("juizo")],
    ["Partes", valor("partes")],
    ["Data(s) dos eventos", valor("datasEventos")],
  ];
  return linhas.filter(([, v]) => v);
}

/** Número de cada quesito dentro da sua parte, como no PDF ("Réu: Quesito 1, 2…"). */
export function numerosNaParte(quesitos: Quesito[]): number[] {
  const porParte = new Map<string, number>();
  return quesitos.map((q) => {
    const n = (porParte.get(q.parte) ?? 0) + 1;
    porParte.set(q.parte, n);
    return n;
  });
}

/** "Quesito 2 (Réu)" — para mensagens que apontam um quesito. */
export function rotuloQuesito(q: Quesito, n: number): string {
  return `Quesito ${n}${q.parte ? ` (${q.parte})` : ""}`;
}
