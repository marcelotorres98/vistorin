import axios from "axios";
import type { Plano } from "@prisma/client";
import { cadeiaConclusao, custoUSD, TIMEOUT_IA_MS } from "../lib/modelosIA.js";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = process.env.OPENROUTER_MODEL ?? "google/gemini-flash-1.5";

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
  /** Parte variável: os dados da observação. */
  usuario: string;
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

  const modelo = opts.modelo ?? MODEL;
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
    custoUSD: custoUSD(modelo, tokensEntrada, tokensSaida),
    duracaoMs: Date.now() - inicio,
  };
}

/** Compatibilidade: chamada simples de texto (legenda, blog). */
export async function chamarOpenRouter(
  prompt: string,
  temperature = 0.3,
  maxTokens?: number,
): Promise<string> {
  const r = await chamarIA({ usuario: prompt, temperatura: temperature, maxTokens });
  return r.conteudo;
}


// --- gerarLegendaFoto -----------------------------------------------------

export async function gerarLegendaFoto(
  descricaoContexto: string,
  plano: Plano,
): Promise<string> {
  const prompts: Record<Plano, string> = {
    GRATUITO: `
Gere uma legenda técnica curta (máximo 15 palavras) para uma foto de vistoria de imóvel.
Contexto: "${descricaoContexto}"
Retorne APENAS a legenda, sem numeração.
`,
    PROFISSIONAL: `
Gere uma legenda técnica formal para uma foto de laudo de engenharia.
Contexto: "${descricaoContexto}"
A legenda deve ter entre 10-20 palavras, em linguagem técnica.
Retorne APENAS a legenda.
`,
    PERITO: `
Gere uma legenda técnica pericial para uma foto de laudo de engenharia.
Contexto: "${descricaoContexto}"
A legenda deve ser precisa, técnica, com referência ao elemento construtivo fotografado.
Retorne APENAS a legenda.
`,
  };

  return chamarOpenRouter(prompts[plano], 0.4);
}

// --- gerarConclusaoLaudo --------------------------------------------------

interface DadosConclusao {
  tipo: string;
  endereco: string;
  dataVistoria: string;
}

interface ObservacaoResumo {
  texto: string;
  textoEnriquecido?: string;
  criticidade?: string;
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
3. A classificação de risco consta nas fichas de cada anomalia e na tabela de prioridades do laudo. A conclusão apenas remete a elas.
4. Referencie as anomalias pelo número, no formato "Anomalia 01", "Anomalia 02".

O QUE ESCREVER:
- Síntese do estado geral da edificação, sem adjetivar o nível de risco.
- Menção às anomalias que demandam atenção prioritária, citando o número e o encaminhamento técnico — sem repetir diagnóstico e recomendação, que já estão detalhados nas fichas.
- Remissão à tabela de prioridades de intervenção do laudo.
- Orientação objetiva de encaminhamento ao solicitante.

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
    constatacao: o.textoEnriquecido || o.texto,
    prioridade_relativa: o.criticidade ?? "nao_classificada",
  }));

  const usuario = `DADOS DO LAUDO:
Tipo: ${dadosLaudo.tipo}
Endereço: ${dadosLaudo.endereco}
Data da vistoria: ${dadosLaudo.dataVistoria}
${plano === "PERITO" ? "Inclua referência às normas técnicas pertinentes.\n" : ""}
ANOMALIAS (JSON):
${JSON.stringify(anomalias, null, 2)}`;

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
