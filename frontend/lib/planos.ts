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
  /** Linha em destaque na tabela (o recurso que mais economiza tempo). */
  destaque?: boolean;
}

/** Fotos lidas por mês no plano Perito — espelha backend/src/lib/limites.ts. */
export const LIMITE_ANALISES_FOTO = 300;

export const COMPARATIVO: LinhaComparativo[] = [
  {
    feature: "Preencher a ficha pela foto",
    d: "A IA lê a foto da vistoria e devolve a ficha preenchida: título, local, sistema, extensão, legenda e constatação — e, na inspeção predial e no laudo de patologias, diagnóstico, hipótese de causa e recomendação. É o recurso que mais economiza tempo.",
    valores: ["nao", "nao", `Até ${LIMITE_ANALISES_FOTO}/mês`],
    destaque: true,
  },
  { feature: "Laudos por mês", valores: ["2", "Ilimitados", "Ilimitados"] },
  {
    feature: "Tipos de laudo",
    d: "Inspeção predial, vistoria cautelar, constatação, vistoria de locação, entrega e recebimento de obra, patologias e relatório fotográfico — e, nos planos Profissional e Perito, o laudo pericial.",
    valores: ["7", "8", "8"],
  },
  {
    feature: "Laudo Pericial",
    d: "Perícia judicial, arbitral ou extrajudicial conforme a NBR 13752 e o art. 473 do CPC: capítulos na ordem da norma, quesitos respondidos, anexos fotográficos e documentos em PDF juntados ao laudo. Já tem o laudo no Word? Importe o arquivo.",
    valores: ["nao", "sim", "sim"],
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
    feature: "Hipótese de causa (inspeção) e causa provável (patologias)",
    d: "A causa mais provável da manifestação, redigida para você revisar. Só na inspeção predial e no laudo de patologias.",
    valores: ["nao", "nao", "sim"],
  },
  {
    feature: "Reescrever respondendo às perguntas da IA",
    d: "Quando falta informação, a IA pergunta; você responde e o texto é refeito com a resposta.",
    valores: ["nao", "nao", "sim"],
  },
  {
    feature: "Classificação de cada item",
    d: "Prioridade 1, 2 ou 3 na inspeção predial e grau de risco no laudo de patologias, com prazo de intervenção; opcional nas vistorias de constatação. Sempre sua, em qualquer plano.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Tudo o que você escreve vai para o laudo",
    d: "O plano limita a ajuda da IA, nunca o documento: diagnóstico, causa e recomendação escritos por você saem no PDF.",
    valores: ["sim", "sim", "sim"],
  },
  { feature: "Fotos com legenda e data em cada ficha", valores: ["sim", "sim", "sim"] },
  { feature: "Sua logo e carimbo no PDF", valores: ["sim", "sim", "sim"] },
  {
    feature: "PDF com a identidade do seu escritório",
    d: "A cor da sua marca nos títulos e tabelas, e o seu nome ou o da empresa, com telefone, e-mail, site e endereço, no cabeçalho e no rodapé de todas as páginas.",
    valores: ["nao", "sim", "sim"],
  },
  {
    feature: "PDF sem marca d'água",
    d: "No Gratuito, o PDF leva a marca d'água VISTORIN e a linha \"Documento elaborado com o Vistorin\". O laudo continua válido.",
    valores: ["nao", "sim", "sim"],
  },
  {
    feature: "Mapa de localização no PDF",
    d: "O croqui da vistoria cautelar sai em todos os planos.",
    valores: ["nao", "sim", "sim"],
  },
  {
    feature: "Emitir em nome da empresa",
    d: "Razão social e CNPJ do escritório no documento, com o seu registro como responsável técnico.",
    valores: ["nao", "sim", "sim"],
  },
  {
    feature: "Exportação em DOCX",
    d: "Os dados e o texto das fichas em Word, para ajustes finais fora do Vistorin. O documento completo é o PDF.",
    valores: ["nao", "nao", "sim"],
  },
];

/**
 * Recursos dos cards de plano, na ordem Gratuito, Profissional, Perito — os
 * mesmos na landing e em /planos. Diagnóstico, causa e recomendação só existem
 * na inspeção predial e no laudo de patologias (a constatação não leva análise
 * causal, NBR 13752); a classificação de risco/prioridade é do engenheiro.
 */
export const RECURSOS_PLANO: [string[], string[], string[]] = [
  [
    "2 laudos por mês",
    "3 redações assistidas por laudo",
    "Classificação de risco ou prioridade, sempre sua",
    "Sua logo e carimbo no PDF",
    "PDF completo com a marca Vistorin",
  ],
  [
    "Laudos ilimitados",
    "Laudo Pericial: capítulos, quesitos e anexos em PDF",
    "PDF com a identidade do escritório: cor, logo e contatos",
    "Redação assistida sem limite",
    "Diagnóstico e recomendação assistidos (inspeção predial e patologias)",
    "Legenda automática das fotos",
    "Emitir em nome da sua empresa",
    "Mapa de localização no documento",
    "PDF sem marca d'água",
  ],
  [
    `Preencher a ficha pela foto (até ${LIMITE_ANALISES_FOTO} por mês)`,
    "Tudo do Profissional",
    "Hipótese de causa (inspeção) e causa provável (patologias)",
    "Exportação em DOCX",
  ],
];

/** Recurso de destaque de cada plano — aparece em evidência no card. */
export const DESTAQUE_PLANO: [string | null, string | null, string | null] = [
  null,
  "O PDF sai com a cara do seu escritório: a cor da sua marca, a logo, o carimbo e os seus contatos em todas as páginas.",
  "Fotografe a anomalia e a ficha vem preenchida. O que mais economiza tempo no laudo.",
];

/** Para quem é cada plano — uma frase, na ordem Gratuito, Profissional, Perito. */
export const PARA_QUEM: [string, string, string] = [
  "Para conhecer a ferramenta ou para quem emite até 2 laudos por mês.",
  "Para quem emite laudos todo mês e quer o texto técnico pronto para revisar.",
  "Para quem quer fotografar a anomalia e receber a ficha preenchida — o jeito mais rápido de fazer o laudo.",
];
