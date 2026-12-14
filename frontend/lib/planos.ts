/**
 * Oferta e comparativo — fonte única para a landing (pública), /planos (app)
 * e as telas de compra. Oferta de 12/2026 (docs/nova-oferta.md): teste
 * gratuito, laudo avulso por crédito e assinatura do Perito.
 *
 * Cada linha precisa bater com backend/src/lib/limites.ts, lib/oferta.ts e
 * lib/acesso.ts. Duas listas separadas já divergiram antes (a landing
 * prometia o que o plano não tinha).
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

/** Leituras de foto — espelham backend/src/lib/limites.ts e lib/oferta.ts. */
export const LIMITE_ANALISES_FOTO = 300;
export const FOTOS_TESTE = 10;
export const FOTOS_AVULSO = 100;
/** Revisões do laudo avulso após a primeira emissão (meses). */
export const REVISAO_AVULSO_MESES = 6;
/** Validade do crédito não usado (meses). */
export const VALIDADE_CREDITO_MESES = 12;

/** Preços exibidos — espelham backend/src/lib/oferta.ts (PRECO_CENTAVOS). */
export const PRECOS = {
  avulso: 89,
  pacote3: 199,
  peritoMensal: 129,
  peritoAnual: 1188,
  /** Preço dos fundadores (assinantes do lançamento), para sempre. */
  peritoFundador: 99,
} as const;

export const brl = (v: number) =>
  "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });

/** Os três cartões, na ordem Teste, Avulso, Perito. */
export const CARTOES = [
  { id: "TESTE", nome: "Teste grátis", preco: "R$ 0", periodo: "", nota: "1 laudo por conta, sem cartão" },
  {
    id: "AVULSO",
    nome: "Laudo avulso",
    preco: brl(PRECOS.avulso),
    periodo: "/laudo",
    nota: `ou 3 laudos por ${brl(PRECOS.pacote3)} · cartão ou Pix`,
  },
  {
    id: "PERITO",
    nome: "Perito",
    preco: brl(PRECOS.peritoMensal),
    periodo: "/mês",
    nota: `ou ${brl(PRECOS.peritoAnual)}/ano (${brl(PRECOS.peritoAnual / 12)}/mês)`,
  },
] as const;

export type CartaoId = (typeof CARTOES)[number]["id"];

export const COMPARATIVO: LinhaComparativo[] = [
  {
    feature: "Preencher a ficha pela foto",
    d: "A IA lê a foto da vistoria e devolve a ficha preenchida: título, local, sistema, extensão, legenda e constatação — e, na inspeção predial e no laudo de patologias, diagnóstico, hipótese de causa e recomendação. É o recurso que mais economiza tempo.",
    valores: [`${FOTOS_TESTE} fotos`, `${FOTOS_AVULSO} fotos por laudo`, `Até ${LIMITE_ANALISES_FOTO}/mês`],
    destaque: true,
  },
  { feature: "Laudos", valores: ["1, só com prévia", "1 por crédito", "Ilimitados"] },
  {
    feature: "Todos os tipos de laudo",
    d: "Inspeção predial, vistoria cautelar, constatação, vistoria de locação, entrega e recebimento de obra, patologias, relatório fotográfico e laudo pericial.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Laudo Pericial",
    d: "Perícia judicial, arbitral ou extrajudicial conforme a NBR 13752 e o art. 473 do CPC: capítulos na ordem da norma, quesitos respondidos, anexos fotográficos e documentos em PDF juntados ao laudo. Já tem o laudo no Word? Importe o arquivo.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Redação técnica assistida",
    d: "Você anota como falaria em campo; a constatação volta em linguagem técnica.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Diagnóstico, hipótese de causa e recomendação redigidos",
    d: "Para cada anomalia, o mecanismo que explica o sintoma, a causa mais provável e o que fazer para corrigir. Na inspeção predial e no laudo de patologias; a vistoria de constatação não leva diagnóstico (NBR 13752).",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Legenda automática das fotos",
    d: "Cada foto recebe uma legenda técnica numerada, que você pode editar.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Reescrever respondendo às perguntas da IA",
    d: "Quando falta informação, a IA pergunta; você responde e o texto é refeito com a resposta.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Classificação de cada item",
    d: "Prioridade 1, 2 ou 3 na inspeção predial e grau de risco no laudo de patologias, com prazo de intervenção; opcional nas vistorias de constatação. Sempre sua.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "PDF com a identidade do seu escritório",
    d: "Sua logo e carimbo, a cor da sua marca nos títulos e tabelas, e o seu nome ou o da empresa, com telefone, e-mail, site e endereço, no cabeçalho e no rodapé de todas as páginas.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Mapa de localização no PDF",
    d: "O croqui da vistoria cautelar também sai no documento.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Emitir em nome da empresa",
    d: "Razão social e CNPJ do escritório no documento, com o seu registro como responsável técnico.",
    valores: ["sim", "sim", "sim"],
  },
  {
    feature: "Emitir o laudo",
    d: "No teste, você baixa uma prévia completa com a marca PRÉVIA. Para emitir o mesmo laudo, sem refazer nada, use um crédito avulso ou assine o Perito.",
    valores: ["Prévia", "sim", "sim"],
  },
  {
    feature: "Revisões depois de emitir",
    d: "Corrigir e emitir uma nova revisão do mesmo laudo. No avulso, o endereço do imóvel fica fixo depois da primeira emissão.",
    valores: ["nao", `Por ${REVISAO_AVULSO_MESES} meses`, "Sem prazo"],
  },
  {
    feature: "Exportação em DOCX",
    d: "Os dados e o texto das fichas em Word, para ajustes finais fora do Vistorin. O documento completo é o PDF.",
    valores: ["nao", "sim", "sim"],
  },
];

/** Recursos dos cartões, na ordem Teste, Avulso, Perito — os mesmos na landing e em /planos. */
export const RECURSOS_PLANO: [string[], string[], string[]] = [
  [
    "1 laudo completo, de qualquer tipo, com todos os recursos do Perito",
    `Preencher a ficha pela foto (até ${FOTOS_TESTE} fotos)`,
    "Prévia do PDF com a marca PRÉVIA",
    "Gostou? Desbloqueie o mesmo laudo e emita, sem refazer nada",
  ],
  [
    "1 laudo completo, com todos os recursos do Perito",
    `Preencher a ficha pela foto (até ${FOTOS_AVULSO} fotos no laudo)`,
    "PDF sem marca d'água e exportação em DOCX",
    `Revisões por ${REVISAO_AVULSO_MESES} meses depois da emissão`,
    `Sem assinatura; o crédito vale ${VALIDADE_CREDITO_MESES} meses`,
  ],
  [
    "Laudos ilimitados, de todos os tipos",
    `Preencher a ficha pela foto (até ${LIMITE_ANALISES_FOTO} por mês)`,
    "Laudo Pericial: capítulos, quesitos e anexos em PDF",
    "Diagnóstico, hipótese de causa e recomendação redigidos",
    "PDF com a identidade do escritório, em nome da empresa",
    "Exportação em DOCX e revisões sem prazo",
    "Cancele quando quiser",
  ],
];

/** Recurso de destaque de cada cartão. */
export const DESTAQUE_PLANO: [string | null, string | null, string | null] = [
  "Faça um laudo de verdade, do começo ao fim, e veja o PDF antes de pagar.",
  "Pague só quando tiver laudo para emitir.",
  "Fotografe a anomalia e a ficha vem preenchida. O que mais economiza tempo no laudo.",
];

/** Para quem é cada opção — uma frase, na ordem Teste, Avulso, Perito. */
export const PARA_QUEM: [string, string, string] = [
  "Para conhecer a ferramenta com um laudo real.",
  "Para quem emite poucos laudos por ano.",
  "Para quem emite laudos todo mês: a partir de 2 laudos no mês, sai mais em conta que o avulso.",
];
