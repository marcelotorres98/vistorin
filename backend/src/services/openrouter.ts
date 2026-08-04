import axios from "axios";
import type { Plano } from "@prisma/client";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = process.env.OPENROUTER_MODEL ?? "google/gemini-flash-1.5";

export async function chamarOpenRouter(
  prompt: string,
  temperature = 0.3,
  maxTokens?: number,
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY não configurada");

  const { data } = await axios.post(
    OPENROUTER_URL,
    {
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature,
      ...(maxTokens ? { max_tokens: maxTokens } : {}),
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.FRONTEND_URL ?? "http://localhost:3000",
        "X-Title": "Vistorin",
      },
    },
  );

  return (data.choices?.[0]?.message?.content ?? "").trim();
}

// --- enriquecerObservacao -------------------------------------------------

export async function enriquecerObservacao(
  texto: string,
  plano: Plano,
  tipoLaudo: string,
): Promise<string> {
  const prompts: Record<Plano, string> = {
    GRATUITO: `
Você é um engenheiro civil sênior especialista em inspeções prediais e laudos técnicos no Brasil.
Reescreva a observação abaixo em linguagem técnica precisa, formal e adequada para um laudo de ${tipoLaudo}.
Use terminologia normativa brasileira. Mantenha a informação original, apenas eleve o nível técnico do texto.
Retorne APENAS o texto reescrito, sem explicações adicionais.

Observação original: "${texto}"
`,
    PROFISSIONAL: `
Você é um engenheiro civil sênior especialista em inspeções prediais e laudos técnicos no Brasil.
Analise a observação abaixo e retorne um JSON com exatamente estas chaves:
{
  "textoEnriquecido": "texto técnico formal reescrito",
  "diagnostico": "diagnóstico técnico da manifestação",
  "recomendacao": "recomendação de intervenção ou monitoramento"
}
Use terminologia normativa brasileira. Seja preciso e objetivo.
Retorne APENAS o JSON, sem markdown, sem explicações.

Observação original: "${texto}"
Tipo de laudo: ${tipoLaudo}
`,
    PERITO: `
Você é um engenheiro civil sênior especialista em patologias, inspeções prediais e perícias técnicas no Brasil.
Analise a observação abaixo e retorne um JSON com exatamente estas chaves:
{
  "textoEnriquecido": "texto técnico formal reescrito com precisão pericial",
  "diagnostico": "diagnóstico técnico detalhado da manifestação observada",
  "causa": "causa provável ou hipótese de origem do problema",
  "criticidade": "baixa" | "media" | "alta" | "critica",
  "recomendacao": "prescrição técnica detalhada de intervenção ou monitoramento",
  "referenciaNBR": "norma técnica brasileira aplicável (ex: NBR 6118, NBR 9575) ou null se não aplicável"
}
Critérios de criticidade: baixa = estética; media = funcional sem risco; alta = funcional com risco potencial; critica = risco iminente à segurança.
Use terminologia normativa. Retorne APENAS o JSON, sem markdown, sem explicações.

Observação original: "${texto}"
Tipo de laudo: ${tipoLaudo}
`,
  };

  return chamarOpenRouter(prompts[plano]);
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

// Disponível apenas nos planos PROFISSIONAL e PERITO.
export async function gerarConclusaoLaudo(
  dadosLaudo: DadosConclusao,
  observacoes: ObservacaoResumo[],
  plano: Plano,
): Promise<string> {
  const prompt = `
Você é um engenheiro civil sênior especialista em laudos técnicos brasileiros.
Com base nas informações abaixo, gere uma conclusão técnica profissional para o laudo.

Tipo de laudo: ${dadosLaudo.tipo}
Endereço: ${dadosLaudo.endereco}
Data: ${dadosLaudo.dataVistoria}

Observações e constatações:
${observacoes
  .map(
    (o, i) =>
      `${i + 1}. ${o.textoEnriquecido || o.texto} ${
        o.criticidade ? `[Criticidade: ${o.criticidade}]` : ""
      }`,
  )
  .join("\n")}

Escreva uma conclusão técnica formal com:
- Síntese geral do estado da edificação
- Destaque para as manifestações mais relevantes
- Orientação geral ao solicitante
${plano === "PERITO" ? "- Referência às normas técnicas pertinentes" : ""}

Retorne APENAS o texto da conclusão, em linguagem técnica formal, sem títulos ou marcadores.
`;

  return chamarOpenRouter(prompt, 0.5);
}
