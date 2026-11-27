import { z } from "zod";
import type { Plano } from "@prisma/client";
import { chamarIA, type RespostaIA } from "./openrouter.js";
import { semHeic } from "../lib/fotoPdf.js";
import { CRITICIDADES } from "../lib/criticidade.js";
import { cadeiaEnriquecimento, PROMPT_VERSION } from "../lib/modelosIA.js";

/** Sistemas construtivos aceitos no campo estruturado `sistema`. */
export const SISTEMAS = [
  "Estrutura",
  "Cobertura",
  "Forro",
  "Vedações verticais",
  "Impermeabilização",
  "Instalações hidráulicas",
  "Instalações sanitárias",
  "Instalações pluviais",
  "Instalações elétricas",
  "Esquadrias",
  "Fachadas e revestimentos",
  "Piso",
  "Garagem/subsolo",
  "Outro",
] as const;

export const EXTENSOES = ["Pontual", "Localizada", "Generalizada"] as const;

// --- schema da resposta ------------------------------------------------------

/**
 * A IA não classifica grau de risco.
 *
 * `criticidade_sugerida` foi removido do schema, e não apenas do prompt: o
 * structured output impede o modelo de devolver o campo, então a proibição é
 * estrutural e não depende de o modelo obedecer a uma instrução. Classificar o
 * risco é ato do responsável técnico que assina.
 */
export const respostaEnriquecimentoSchema = z.object({
  /** Sugestão de título curto. Só entra na ficha se o perito não escreveu um. */
  titulo: z.string().optional(),
  constatacao: z.string().min(10),
  diagnostico: z.string().min(5),
  causa_provavel: z.string().min(5),
  recomendacao: z.string().min(5),
  normas_aplicaveis: z.array(z.string()),
  informacoes_faltantes: z.array(z.string()),
  /** Uma legenda por foto anexada, na mesma ordem. Vazio quando não há foto. */
  legendas: z.array(z.string()).optional(),
});

export type RespostaEnriquecimento = z.infer<typeof respostaEnriquecimentoSchema>;

/**
 * Constatação (NBR 13752:2024, 6.4.1): diagnóstico, causa e recomendação são
 * descartados — e o prompt diz isso ao modelo. O GPT-6.1 obedece e devolve os
 * três vazios; exigir texto neles recusava TODA redação de cautelar, locação,
 * entrega de obra, constatação e relatório (11/2026).
 */
const respostaConstatacaoSchema = respostaEnriquecimentoSchema.extend({
  diagnostico: z.string(),
  causa_provavel: z.string(),
  recomendacao: z.string(),
});

/** JSON Schema equivalente, para o structured output do provedor. */
const JSON_SCHEMA = {
  name: "enriquecimento_anomalia",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      titulo: { type: "string" },
      constatacao: { type: "string" },
      diagnostico: { type: "string" },
      causa_provavel: { type: "string" },
      recomendacao: { type: "string" },
      normas_aplicaveis: { type: "array", items: { type: "string" } },
      informacoes_faltantes: { type: "array", items: { type: "string" } },
      legendas: { type: "array", items: { type: "string" } },
    },
    required: [
      "legendas",
      "titulo",
      "constatacao",
      "diagnostico",
      "causa_provavel",
      "recomendacao",
      "normas_aplicaveis",
      "informacoes_faltantes",
    ],
  },
};

// --- prompt ------------------------------------------------------------------

/**
 * PREFIXO ESTÁVEL — vai como mensagem de sistema e precisa ser idêntico entre
 * chamadas para o desconto de cache valer. NÃO interpole nada aqui: nem data,
 * nem nome do perito, nem id, nem tipo de laudo. Qualquer variação quebra o
 * cache em silêncio e multiplica o custo.
 */
export const PREFIXO_SISTEMA = `Você é um engenheiro civil sênior brasileiro, especialista em patologias das construções, inspeção predial e perícias de engenharia. Você redige trechos de laudos técnicos que serão assinados por um profissional habilitado e podem ser usados como prova em juízo.

REGRAS DE REDAÇÃO (obrigatórias):
1. Escreva em português do Brasil, em linguagem técnica, formal e impessoal.
2. É PROIBIDO usar alternativas não resolvidas sobre o objeto inspecionado. Não escreva "muro de divisa ou de arrimo", "de forma pontual ou contínua", "conforme o caso", "se disponível", "se aplicável", "eventualmente", "possivelmente" — nem qualquer construção em que a alternativa mude a conclusão técnica.
3. É PROIBIDO pedir ao leitor que determine um fato que deveria ser dado de entrada. Nunca escreva "é fundamental determinar se...", "deve-se verificar qual...".
4. Quando faltar informação essencial: NÃO escreva a alternativa no texto. Redija apenas o que é possível afirmar com segurança e registre a lacuna como pergunta objetiva no campo informacoes_faltantes.
5. Hipótese diagnóstica é permitida e esperada em causa_provavel — incerteza diagnóstica honesta não é hedge. A proibição é sobre ambiguidade factual a respeito do objeto inspecionado.
6. Não invente medições, datas, percentuais ou resultados de ensaio que não estejam na entrada.
7. Cite normas brasileiras em normas_aplicaveis apenas quando tiver certeza do número. Formato "NBR 9575". Prefira lista vazia a norma incerta.
8. Todo dado informado na entrada (ambiente, sistema construtivo, extensão) é FATO verificado em campo pelo perito. Use-o como afirmação e NUNCA ofereça alternativa sobre ele. Se a extensão informada é "Generalizada", escreva "generalizada" — jamais "localizada ou generalizada". O mesmo vale para ambiente e sistema.
9. NÃO ACRESCENTE FATOS. A constatacao contém SOMENTE o que está na entrada, com redação técnica — nada de elementos, materiais, localização, quantidade, dimensão, idade, histórico, uso ou consequências que o perito não informou. Se o perito escreveu "fissura na parede da sala", não acrescente "com eflorescência", "em alvenaria de bloco cerâmico" nem "próxima à janela". Detalhe que tornaria o texto melhor, mas não foi informado, vira pergunta em informacoes_faltantes.
10. O laudo é assinado por profissional legalmente habilitado. É PROIBIDO recomendar "contratar", "consultar" ou "avaliação por profissional habilitado", "inspeção por profissional habilitado" ou equivalentes — isso desautoriza quem assina. Prescreva a ação técnica em si. Quando a intervenção exigir projeto ou especialidade, nomeie o serviço: "elaborar projeto de recuperação estrutural", "executar sondagem do solo", "realizar ensaio de estanqueidade".
11. FOTOS. Quando houver fotos anexadas, elas também são entrada: descreva SOMENTE o que é visível nelas, sem inventar ambiente, material, medida, idade ou histórico que a imagem não mostre. A observação escrita pelo perito é FATO e prevalece: a foto complementa, nunca desmente. Se a foto parecer não corresponder ao texto, mantenha o texto do perito e pergunte sobre a divergência em informacoes_faltantes. Sem texto do perito, a constatação parte só do que as fotos mostram.
12. CARACTERIZAÇÃO DO LAUDO (quando informada) é contexto da edificação — tipo, idade, obra vizinha, sistemas. Use-a para orientar diagnóstico, causa e recomendação. NÃO a transcreva para a constatação desta anomalia: a constatação só contém o que foi observado nela.
13. O diagnóstico NÃO repete a constatação com outras palavras ("infiltração, caracterizada pela entrada de água"; "manifestação fissurativa caracterizada por trinca"). Nomeie a manifestação e explique o MECANISMO — o que está acontecendo no material ou no sistema para produzir o que foi observado.
14. VISTORIA CAUTELAR. A obra descrita na caracterização é o MOTIVO da vistoria e, em regra, ainda não começou: o laudo registra o estado PRÉ-EXISTENTE do imóvel, para comparação futura. É PROIBIDO atribuir a causa da anomalia à obra vizinha, afirmar ou insinuar que a obra já foi executada, ou relacionar a manifestação a escavação, fundação ou vibração da obra. A causa provável trata da manifestação em si, independentemente da obra. Use a obra apenas na recomendação, para indicar monitoramento durante a sua execução.

GRAU DE RISCO: NÃO classifique. O campo criticidade_sugerida foi removido.
A classificação do grau de risco de cada anomalia é ato privativo do responsável
técnico que assina o laudo, feita item a item no formulário. Não escreva, não
sugira e não insinue grau de risco, gravidade, urgência ou prioridade em nenhum
campo da sua resposta. Descreva a manifestação, o mecanismo, a causa provável e
a intervenção recomendada — a classificação é do perito.

FORMATO:
- titulo: identificação curta da anomalia, no máximo 6 palavras, sem ponto final e sem grau de risco. Ex.: "Trinca diagonal em alvenaria", "Armadura exposta em pilar". Use apenas o que está na entrada.
- constatacao: o que foi observado, reescrito com precisão técnica. Não repita o diagnóstico.
- diagnostico: a manifestação patológica identificada e seu mecanismo.
- causa_provavel: origem provável, admitindo hipótese quando for o caso.
- recomendacao: prescrição objetiva de intervenção ou monitoramento. SEJA DIRETO: no máximo 2 frases. Diga O QUE fazer, na ordem de execução, sem justificar, sem repetir o diagnóstico e sem explicar o mecanismo da patologia. Nada de "recomenda-se avaliar a possibilidade de"; escreva o verbo da ação.
- informacoes_faltantes: perguntas curtas e objetivas ao perito. Lista vazia se nada faltar. Este campo NUNCA aparece no laudo — é uso interno.
- legendas: uma frase curta por foto anexada, na mesma ordem das fotos, descrevendo o que a figura registra, sem diagnosticar. Não comece com "Figura", "Foto" ou numeração. Lista vazia se não houver foto.`;

interface EntradaEnriquecimento {
  texto: string;
  tipoLaudo: string;
  ambiente?: string;
  sistema?: string;
  extensao?: string;
  /** Respostas do perito a perguntas anteriores de informacoes_faltantes. */
  esclarecimentos?: string;
  /**
   * Contexto do laudo (tipo de edificação, idade, obra vizinha…). Antes cada
   * anomalia era redigida isolada: a IA não sabia que o prédio tinha 30 anos
   * nem que, na cautelar, havia escavação a 3 m.
   */
  caracterizacao?: { label: string; valor: string }[];
  /** URLs das fotos da anomalia (plano Perito). No máximo MAX_FOTOS. */
  imagens?: string[];
  /**
   * Vistoria de constatação (lib/modalidade.ts): o laudo não apura causa nem
   * indica solução. Vai na mensagem do usuário, não no prefixo — o prefixo é
   * cacheado e não pode variar por tipo.
   */
  somenteConstatacao?: boolean;
}

/**
 * Na vistoria de constatação só a constatação entra no laudo. As perguntas
 * também mudam: perguntar a causa seria pedir ao perito o que a modalidade
 * não apura.
 */
export const AVISO_CONSTATACAO =
  "MODALIDADE: vistoria de constatação (ABNT NBR 13752:2024, 6.4.1). Este laudo descreve o estado constatado, sem determinar causas, responsabilidades ou soluções. Somente titulo, constatacao, informacoes_faltantes e legendas serão usados; diagnostico, causa_provavel e recomendacao serão descartados. A constatacao não pode conter causa, origem, mecanismo, responsabilidade, recomendação ou reparo. Em informacoes_faltantes, pergunte apenas sobre o que caracteriza o fato observado (localização, dimensões, extensão, aspecto), nunca sobre causa ou histórico.";

/** Fotos por anomalia enviadas à IA: custo e latência crescem com cada uma. */
export const MAX_FOTOS = 3;

/** Parte variável do prompt. Campos ausentes (laudo antigo) são omitidos. */
export function montarMensagemUsuario(e: EntradaEnriquecimento): string {
  const carac = (e.caracterizacao ?? [])
    .map((c) => `- ${c.label}: ${c.valor.replace(/\s+/g, " ").trim()}`)
    .join("\n");
  const fotos = Math.min(e.imagens?.length ?? 0, MAX_FOTOS);
  const linhas = [
    `Tipo de laudo: ${e.tipoLaudo}`,
    carac ? `\nCARACTERIZAÇÃO DO LAUDO (contexto da edificação, não desta anomalia):\n${carac}\n` : null,
    e.ambiente ? `Ambiente/local: ${e.ambiente}` : null,
    e.sistema ? `Sistema construtivo: ${e.sistema}` : null,
    e.extensao ? `Extensão: ${e.extensao}` : null,
    "",
    e.texto.trim()
      ? `Observação registrada em campo pelo perito:\n"""${e.texto}"""`
      : `O perito não escreveu observação: a constatação parte apenas das fotos anexadas.`,
    fotos ? `\nFotos anexadas: ${fotos}. Devolva ${fotos} legenda(s), na ordem.` : null,
    e.esclarecimentos ? `\nEsclarecimentos do perito: ${e.esclarecimentos}` : null,
    e.somenteConstatacao ? `\n${AVISO_CONSTATACAO}` : null,
  ].filter((l) => l !== null);

  return linhas.join("\n");
}

// --- execução ----------------------------------------------------------------

export class EnriquecimentoInvalidoError extends Error {
  constructor(public readonly motivo: string) {
    super(`Resposta de enriquecimento inválida: ${motivo}`);
  }
}

export interface ResultadoEnriquecimento {
  dados: RespostaEnriquecimento;
  modelo: string;
  promptVersion: string;
  degradado: boolean;
  custoUSD: number | null;
  tokensEntrada: number;
  tokensSaida: number;
  tokensCache: number;
}

export function parseResposta(r: Pick<RespostaIA, "conteudo">, somenteConstatacao = false): RespostaEnriquecimento {
  let bruto: unknown;
  try {
    // Structured output já devolve JSON puro; o replace cobre modelos que
    // ainda embrulham em cerca de código.
    const limpo = r.conteudo.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
    bruto = JSON.parse(limpo);
  } catch {
    throw new EnriquecimentoInvalidoError("não é JSON válido");
  }

  const parsed = (somenteConstatacao ? respostaConstatacaoSchema : respostaEnriquecimentoSchema).safeParse(bruto);
  if (!parsed.success) {
    throw new EnriquecimentoInvalidoError(
      parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    );
  }
  return parsed.data;
}

/**
 * Enriquece uma observação percorrendo a cadeia de modelos do plano.
 *
 * Falha (timeout, erro de rede ou resposta fora do schema) avança para o
 * próximo modelo da cadeia — sempre igual ou melhor, exceto o último recurso
 * do plano PERITO, que vem marcado como degradado.
 */
export async function enriquecerAnomalia(
  entrada: EntradaEnriquecimento,
  plano: Plano,
): Promise<ResultadoEnriquecimento> {
  const texto = montarMensagemUsuario(entrada);
  const fotos = (entrada.imagens ?? []).slice(0, MAX_FOTOS).map(semHeic);
  // Com foto, a mensagem é multimodal: o texto e as imagens na mesma chamada.
  const usuario = fotos.length
    ? [
        { type: "text" as const, text: texto },
        ...fotos.map((url) => ({ type: "image_url" as const, image_url: { url } })),
      ]
    : texto;
  let ultimoErro: unknown;

  for (const { modelo, degradado } of cadeiaEnriquecimento(plano)) {
    try {
      const r = await chamarIA({
        sistema: PREFIXO_SISTEMA,
        usuario,
        modelo,
        temperatura: 0.3,
        maxTokens: fotos.length ? 2000 : 1500,
        schemaJson: JSON_SCHEMA,
      });
      const dados = parseResposta(r, entrada.somenteConstatacao);

      console.log(
        `[ia] enriquecimento modelo=${modelo} plano=${plano} in=${r.tokensEntrada} out=${r.tokensSaida} cache=${r.tokensCache} custo=${r.custoUSD?.toFixed(6) ?? "?"} ${r.duracaoMs}ms${degradado ? " DEGRADADO" : ""}`,
      );

      return {
        dados,
        modelo,
        promptVersion: PROMPT_VERSION,
        degradado,
        custoUSD: r.custoUSD,
        tokensEntrada: r.tokensEntrada,
        tokensSaida: r.tokensSaida,
        tokensCache: r.tokensCache,
      };
    } catch (err) {
      ultimoErro = err;
      console.error(
        `[ia] falha no enriquecimento com ${modelo}:`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  throw ultimoErro instanceof Error
    ? ultimoErro
    : new EnriquecimentoInvalidoError("todas as tentativas falharam");
}
