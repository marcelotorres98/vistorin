/**
 * Comparativo de planos — fonte única para a landing (pública) e /planos (app).
 *
 * Cada linha precisa bater com backend/src/lib/limites.ts. Duas listas
 * separadas já divergiram antes (a landing prometia o que o plano não tinha).
 *
 * `d` explica o recurso em termos do trabalho do engenheiro, não da
 * tecnologia: "a IA lê a foto" diz pouco; "a ficha vem preenchida a partir
 * da foto" diz o que muda no dia dele.
 */

/** "sim" e "nao" viram ícone; qualquer outro texto é exibido como está. */
export type ValorPlano = "sim" | "nao" | string;

export interface LinhaComparativo {
  feature: string;
  d?: string;
  valores: [ValorPlano, ValorPlano, ValorPlano];
}

export const COMPARATIVO: LinhaComparativo[] = [
  { feature: "Laudos por mês", valores: ["2", "Ilimitados", "Ilimitados"] },
  {
    feature: "Tipos de laudo",
    d: "Inspeção predial, vistoria cautelar, constatação, vistoria de locação, entrega e recebimento de obra, patologias e relatório fotográfico.",
    valores: ["7", "7", "7"],
  },
  {
    feature: "Redação técnica assistida",
    d: "Você anota como falaria em campo; a constatação volta em linguagem técnica.",
    valores: ["3 por laudo", "Ilimitada", "Ilimitada"],
  },
  {
    feature: "Diagnóstico e recomendação redigidos",
    d: "Para cada anomalia, o mecanismo que explica o sintoma e o que fazer para corrigir. Na inspeção predial e no laudo de patologias; a vistoria de constatação não leva diagnóstico (NBR 13752).",
    valores: ["nao", "sim", "sim"],
  },
  {
    feature: "Legenda automática das fotos",
    d: "Cada foto recebe uma legenda técnica numerada, que você pode editar.",
    valores: ["nao", "sim", "sim"],
  },
  {
    feature: "Redação que lê as fotos da anomalia",
    d: "A ficha inteira vem preenchida a partir da foto: título, constatação, diagnóstico, recomendação e sistema.",
    valores: ["nao", "nao", "Até 300/mês"],
  },
  {
    feature: "Causa provável de cada anomalia",
    d: "A origem mais provável da manifestação, redigida para você revisar. Na inspeção predial e no laudo de patologias.",
    valores: ["nao", "nao", "sim"],
  },
  {
    feature: "Reescrever respondendo às perguntas da IA",
    d: "Quando falta informação, a IA pergunta; você responde e o texto é refeito com a resposta.",
    valores: ["nao", "nao", "sim"],
  },
  {
    feature: "Grau de risco e prazo de cada anomalia",
    d: "Classificação sempre sua, em qualquer plano. A IA não classifica risco.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Tudo o que você escreve vai para o laudo",
    d: "O plano limita a ajuda da IA, nunca o documento: diagnóstico, causa e recomendação escritos por você saem no PDF.",
    valores: ["sim", "sim", "sim"],
  },
  { feature: "Fotos nas fichas das anomalias", valores: ["sim", "sim", "sim"] },
  { feature: "Sua logo e carimbo no PDF", valores: ["sim", "sim", "sim"] },
  {
    feature: "PDF sem marca d'água",
    d: "No Gratuito, o PDF leva a marca d'água VISTORIN e a linha \"Documento elaborado com o Vistorin\". O laudo continua válido.",
    valores: ["nao", "sim", "sim"],
  },
  { feature: "Mapa de localização no PDF", valores: ["nao", "sim", "sim"] },
  {
    feature: "Emitir em nome da empresa",
    d: "Razão social e CNPJ do escritório no documento, com o seu registro como responsável técnico.",
    valores: ["nao", "sim", "sim"],
  },
  {
    feature: "Exportação em DOCX",
    d: "O laudo em Word, para ajustes finais fora do Vistorin.",
    valores: ["nao", "nao", "sim"],
  },
];

/** Para quem é cada plano — uma frase, na ordem Gratuito, Profissional, Perito. */
export const PARA_QUEM: [string, string, string] = [
  "Para conhecer a ferramenta ou para quem emite até 2 laudos por mês.",
  "Para quem emite laudos todo mês e quer o texto técnico pronto para revisar.",
  "Para quem fotografa muito em campo e quer a ficha preenchida pela foto, com causa provável.",
];
