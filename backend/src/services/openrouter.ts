import axios from "axios";
import type { Plano } from "@prisma/client";
import type { PerfilLaudo } from "../lib/modalidade.js";
import {
  cadeiaConclusao,
  cadeiaEnriquecimento,
  custoUSD,
  TIMEOUT_IA_MS,
} from "../lib/modelosIA.js";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

/**
 * Modelo de texto simples — usado APENAS quando quem chama não escolhe modelo.
 *
 * Hoje isso é só o gerador de artigos do blog. Todo caminho do laudo
 * (enriquecimento, conclusão, legenda) passa um modelo explícito vindo da
 * cadeia por plano em lib/modelosIA.ts, e NÃO é afetado por esta variável.
 *
 * O nome da env (OPENROUTER_MODEL) sugere que ela define "o modelo do
 * produto", o que não é verdade desde a Fase 2. Mantido o nome para não
 * quebrar o que já está configurado no Render.
 */
const MODELO_TEXTO_SIMPLES = process.env.OPENROUTER_MODEL ?? "google/gemini-2.5-flash";

/** Bloco de conteúdo no formato multimodal do provedor. */
export type ConteudoMultimodal =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface RespostaIA {
  conteudo: string;
  modelo: string;
  tokensEntrada: number;
  tokensSaida: number;
  tokensCache: number;
  custoUSD: number | null;
  duracaoMs: number;
}

export interface OpcoesIA {
  /**
   * Prefixo ESTÁVEL do prompt (regras, enums, formato). Vai como mensagem de
   * sistema e deve ser byte a byte idêntico entre chamadas — é o que habilita
   * o desconto de cache. Nunca interpole data, nome ou id aqui.
   */
  sistema?: string;
  /**
   * Parte variável: os dados da observação.
   *
   * Aceita array no formato de conteúdo multimodal do provedor, para as
   * chamadas que enviam imagem junto do texto (análise de fotografia).
   */
  usuario: string | ConteudoMultimodal[];
  modelo?: string;
  temperatura?: number;
  maxTokens?: number;
  /** JSON Schema para structured output do provedor. */
  schemaJson?: { name: string; schema: Record<string, unknown> };
  timeoutMs?: number;
}

/** Chamada de IA com timeout, registro de custo e structured output opcional. */
export async function chamarIA(opts: OpcoesIA): Promise<RespostaIA> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY não configurada");

  const modelo = opts.modelo ?? MODELO_TEXTO_SIMPLES;
  const timeout = opts.timeoutMs ?? TIMEOUT_IA_MS;
  const inicio = Date.now();

  const mensagens = [
    ...(opts.sistema ? [{ role: "system", content: opts.sistema }] : []),
    { role: "user", content: opts.usuario },
  ];

  const { data } = await axios.post(
    OPENROUTER_URL,
    {
      model: modelo,
      messages: mensagens,
      temperature: opts.temperatura ?? 0.3,
      ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
      ...(opts.schemaJson
        ? {
            response_format: {
              type: "json_schema",
              json_schema: { ...opts.schemaJson, strict: true },
            },
          }
        : {}),
    },
    {
      timeout, // nenhuma chamada de IA sem timeout definido
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.FRONTEND_URL ?? "http://localhost:3000",
        "X-Title": "Vistorin",
      },
    },
  );

  const uso = data.usage ?? {};
  const tokensEntrada = uso.prompt_tokens ?? 0;
  const tokensSaida = uso.completion_tokens ?? 0;
  const tokensCache = uso.prompt_tokens_details?.cached_tokens ?? 0;

  return {
    conteudo: (data.choices?.[0]?.message?.content ?? "").trim(),
    modelo,
    tokensEntrada,
    tokensSaida,
    tokensCache,
    // Custo REAL cobrado pelo OpenRouter quando vem na resposta. A tabela de
    // preços ficava até ~40% abaixo (medido em 11/2026: tokens de raciocínio
    // e imagem); ela fica só como reserva.
    custoUSD:
      typeof uso.cost === "number" ? uso.cost : custoUSD(modelo, tokensEntrada, tokensSaida),
    duracaoMs: Date.now() - inicio,
  };
}

/**
 * Chamada simples de texto, sem modelo explícito — cai em MODELO_TEXTO_SIMPLES.
 * Só o gerador de blog usa. Nenhum caminho do laudo deve chamar isto.
 */
export async function chamarOpenRouter(
  prompt: string,
  temperature = 0.3,
  maxTokens?: number,
): Promise<string> {
  const r = await chamarIA({ usuario: prompt, temperatura: temperature, maxTokens });
  return r.conteudo;
}


// --- gerarLegendaFoto -----------------------------------------------------

/**
 * Legenda da foto.
 *
 * Rodava pelo caminho antigo (`chamarOpenRouter`, modelo `OPENROUTER_MODEL`)
 * enquanto enriquecimento e conclusão já usavam a cadeia por plano. Resultado:
 * legenda de qualidade diferente do resto do laudo, gerada por outro modelo.
 * Agora usa a mesma cadeia, com a mesma disciplina anti-hedge.
 */
const PREFIXO_LEGENDA = `Você é um engenheiro civil sênior redigindo legendas de figuras para um laudo técnico brasileiro.

REGRAS:
1. Uma frase, no máximo 25 palavras, em português do Brasil, técnica e impessoal.
2. Descreva o que a figura REGISTRA. Não diagnostique, não classifique risco, não recomende intervenção — isso está no corpo da ficha.
3. É PROIBIDO usar alternativa não resolvida ("localizada ou generalizada", "possivelmente", "aparentemente", "conforme o caso").
4. Não invente medições, materiais ou ambientes que não estejam no contexto recebido.
5. Se o contexto for insuficiente, descreva apenas o elemento construtivo de forma genérica e correta. Nunca preencha lacuna com suposição.
6. Não comece com "Figura", "Foto" ou numeração — isso é acrescentado pelo documento.

Retorne APENAS o texto da legenda, sem aspas e sem ponto final duplicado.`;

export async function gerarLegendaFoto(
  descricaoContexto: string,
  plano: Plano,
): Promise<string> {
  const usuario = `CONTEXTO DA ANOMALIA:
${descricaoContexto}`;

  let ultimoErro: unknown;
  for (const { modelo } of cadeiaEnriquecimento(plano)) {
    try {
      const r = await chamarIA({
        sistema: PREFIXO_LEGENDA,
        usuario,
        modelo,
        temperatura: 0.3,
        maxTokens: 160,
      });
      const t = r.conteudo.trim().replace(/^["“']|["”']$/g, "");
      if (t) return t;
      throw new Error("legenda vazia");
    } catch (err) {
      ultimoErro = err;
    }
  }
  throw ultimoErro instanceof Error ? ultimoErro : new Error("Falha ao gerar legenda");
}

// --- gerarConclusaoLaudo --------------------------------------------------

interface DadosConclusao {
  tipo: string;
  endereco: string;
  dataVistoria: string;
  /** Respostas do template (rótulo + valor), já formatadas. */
  caracterizacao?: { label: string; valor: string }[];
  /** Modalidade do laudo: decide o que a conclusão pode dizer. */
  perfil: PerfilLaudo;
  cautelar?: boolean;
  locacao?: boolean;
}

/**
 * O que a conclusão escreve, por modalidade. Fica na mensagem do usuário: o
 * prefixo é igual para todos os tipos, para o cache do provedor valer.
 */
export function instrucaoConclusao(perfil: PerfilLaudo, cautelar = false, locacao = false): string {
  const item = perfil.rotuloItem;
  const ref = `Referencie os itens pelo número, no formato "${item} 01", "${item} 02".`;
  if (perfil.analiseCausal) {
    return `O QUE ESCREVER:
- Síntese do estado geral da edificação, sem adjetivar o nível de risco.
- Menção aos itens que demandam atenção prioritária, citando o número e o encaminhamento técnico — sem repetir diagnóstico e recomendação, que já estão detalhados nas fichas.
- Remissão à tabela de prioridades de intervenção do laudo.
- Orientação objetiva de encaminhamento ao solicitante.
${ref}`;
  }
  return `MODALIDADE: vistoria de constatação (ABNT NBR 13752:2024, 6.4.1). O laudo descreve o estado constatado e não determina causas, responsabilidades nem soluções. É PROIBIDO atribuir causa ou origem, apontar responsável, recomendar reparo, intervenção, monitoramento ou prazo, e mencionar tabela de prioridades — este laudo não tem.

O QUE ESCREVER:
- Síntese objetiva do estado constatado na data da vistoria, agrupando por sistema ou ambiente quando houver, e citando os itens pelo número.
- Registro de que o documento retrata as condições existentes na data da vistoria.${
    cautelar
      ? `
- Vistoria cautelar: registre que o laudo documenta o estado pré-existente do imóvel, servindo de referência para comparação posterior. É PROIBIDO atribuir os itens à obra vizinha ou afirmar que ela já foi executada: são condições pré-existentes registradas.`
      : ""
  }${
    locacao
      ? `
- Vistoria de locação: registre que o laudo descreve o estado do imóvel na data da vistoria, para comparação entre a entrada e a saída. É PROIBIDO qualificar qualquer item como desgaste natural, uso normal, mau uso ou dano imputável a locador ou locatário: essa distinção envolve causa e responsabilidade, que este laudo não determina.`
      : ""
  }
${ref}`;
}

interface ObservacaoResumo {
  titulo?: string;
  texto: string;
  textoEnriquecido?: string;
  criticidade?: string;
  ambiente?: string;
  sistema?: string;
  recomendacao?: string;
}

/**
 * Conclusão do laudo.
 *
 * A conclusão NÃO classifica risco. Essa capacidade foi removida em vez de
 * proibida por instrução: no laudo IP-2026-002 a IA recebeu "[Criticidade:
 * baixa]" nas três anomalias e mesmo assim escreveu "criticidade alta". A
 * classificação vive apenas nas fichas de anomalia e na tabela de prioridades,
 * geradas por regra determinística. Aqui a criticidade entra só como critério
 * de ordenação/priorização.
 *
 * Disponível nos planos PROFISSIONAL e PERITO.
 */
const PREFIXO_CONCLUSAO = `Você é um engenheiro civil sênior especialista em laudos técnicos brasileiros. Escreva a conclusão técnica de um laudo, em português do Brasil.

REGRAS INVIOLÁVEIS SOBRE CLASSIFICAÇÃO DE RISCO:
1. É PROIBIDO nomear, qualificar, sugerir ou inferir o grau de risco, o nível de inspeção, a gravidade ou a prioridade de qualquer anomalia. Não escreva "grau de risco crítico", "risco crítico", "grau médio", "criticidade alta", "risco elevado", "patamar de prioridade 1", "prioridade 1", "de maior gravidade", "quadro preocupante" nem equivalentes.
2. O campo "prioridade_relativa" recebido é dado de entrada IMUTÁVEL, fornecido apenas para você ordenar a exposição — do mais prioritário ao menos. NUNCA reproduza esse valor no texto, nem em sinônimos.
3. A classificação de risco, quando houver, consta nas fichas de cada item. A conclusão apenas remete a elas.
4. Siga as instruções de O QUE ESCREVER e de MODALIDADE recebidas na mensagem, inclusive o formato de referência aos itens.

OUTRAS REGRAS:
5. Não cite número de norma técnica. A citação de norma é decisão do perito, e norma errada num laudo assinado é falha grave.
6. O laudo é assinado por profissional legalmente habilitado. É PROIBIDO recomendar "contratar", "consultar" ou "avaliação por profissional habilitado" — isso desautoriza quem assina. Indique o encaminhamento técnico em si.
7. Use somente os dados recebidos. Não presuma condomínio, administração, síndico, uso, ocupação ou qualquer característica que não esteja em DADOS DO LAUDO ou CARACTERIZAÇÃO.

Retorne APENAS o texto da conclusão, em linguagem técnica formal, sem títulos e sem marcadores.`;

export async function gerarConclusaoLaudo(
  dadosLaudo: DadosConclusao,
  observacoes: ObservacaoResumo[],
  plano: Plano,
): Promise<string> {
  // As anomalias entram como JSON, com número explícito para a conclusão
  // poder referenciá-las sem reproduzir o conteúdo das fichas.
  const anomalias = observacoes.map((o, i) => ({
    numero: i + 1,
    ...(o.titulo?.trim() ? { titulo: o.titulo.trim() } : {}),
    ...(o.ambiente?.trim() ? { ambiente: o.ambiente.trim() } : {}),
    ...(o.sistema?.trim() ? { sistema: o.sistema.trim() } : {}),
    constatacao: o.textoEnriquecido || o.texto,
    ...(o.recomendacao?.trim() ? { recomendacao_da_ficha: o.recomendacao.trim() } : {}),
    prioridade_relativa: o.criticidade ?? "nao_classificada",
  }));

  // A instrução "Inclua referência às normas técnicas pertinentes" (Perito)
  // saiu: a conclusão listava NBR 16747, 15575, 6118 e 9575 numa cautelar.
  void plano;
  const caracterizacao = (dadosLaudo.caracterizacao ?? [])
    .map((c) => `- ${c.label}: ${c.valor.replace(/\s+/g, " ")}`)
    .join("\n");

  const usuario = `DADOS DO LAUDO:
Tipo: ${dadosLaudo.tipo}
Endereço: ${dadosLaudo.endereco}
Data da vistoria: ${dadosLaudo.dataVistoria}
${caracterizacao ? `\nCARACTERIZAÇÃO (informada pelo perito):\n${caracterizacao}\n` : ""}
${dadosLaudo.perfil.rotuloItemPlural.toUpperCase()} (JSON):
${JSON.stringify(anomalias, null, 2)}

${instrucaoConclusao(dadosLaudo.perfil, dadosLaudo.cautelar, dadosLaudo.locacao)}`;

  let ultimoErro: unknown;
  for (const { modelo, degradado } of cadeiaConclusao()) {
    try {
      const r = await chamarIA({
        sistema: PREFIXO_CONCLUSAO,
        usuario,
        modelo,
        temperatura: 0.4,
        maxTokens: 1200,
      });
      if (!r.conteudo.trim()) throw new Error("conclusão vazia");
      console.log(
        `[ia] conclusao modelo=${modelo} in=${r.tokensEntrada} out=${r.tokensSaida} cache=${r.tokensCache} custo=${r.custoUSD?.toFixed(6) ?? "?"} ${r.duracaoMs}ms${degradado ? " DEGRADADO" : ""}`,
      );
      return r.conteudo;
    } catch (err) {
      ultimoErro = err;
      console.error(`[ia] falha na conclusão com ${modelo}:`, err instanceof Error ? err.message : err);
    }
  }
  throw ultimoErro instanceof Error ? ultimoErro : new Error("falha ao gerar conclusão");
}
