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

/** Tipos fora do plano Gratuito: o Laudo Pericial é dos planos Profissional e Perito. */
export const ERRO_PERICIAL_PLANO = "O Laudo Pericial está disponível nos planos Profissional e Perito.";
export function tipoNoPlano(tipo: string, plano: string): boolean {
  return tipo !== "LAUDO_PERICIAL" || plano !== "GRATUITO";
}
