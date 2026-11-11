import type { Plano } from "@prisma/client";

/**
 * Configuração e roteamento de modelos de IA.
 *
 * Nenhum modelo é hardcoded em regra de negócio: tudo vem de variável de
 * ambiente com default, e o mapa plano → modelo vive só aqui — não espalhado
 * em condicionais.
 */

// 11/2026: GPT-6.1 Terra e GPT-6 Luna no lugar dos GPT-5.6 — mesma família,
// mesma saída estruturada, e cerca de metade do preço (o GPT-5.6 Terra subiu
// para US$ 2 / US$ 12 por 1M de tokens no OpenRouter).
export const MODELO_ENRICH_DEFAULT =
  process.env.AI_MODEL_ENRICH_DEFAULT ?? "openai/gpt-6-luna";
export const MODELO_ENRICH_PREMIUM =
  process.env.AI_MODEL_ENRICH_PREMIUM ?? "openai/gpt-6.1-terra";
export const MODELO_CONCLUSAO =
  process.env.AI_MODEL_CONCLUSION ?? "openai/gpt-6.1-terra";

/** Versão do prompt — gravada junto do enriquecimento para diagnóstico. */
// v5: aviso de modalidade de constatação na mensagem (lib/modalidade.ts).
export const PROMPT_VERSION = "enriquecimento-v5";

export const TIMEOUT_IA_MS = Number(process.env.AI_TIMEOUT_MS ?? 60_000);

/**
 * Preço por 1M de tokens (USD), conferido na API do OpenRouter em 2026-11.
 * Serve para registrar o custo real por chamada — se o desconto do OpenRouter
 * for promocional e cair, o custo medido diverge e nós percebemos antes do
 * cliente.
 */
const PRECOS: Record<string, { entrada: number; saida: number }> = {
  "openai/gpt-6-luna": { entrada: 0.1, saida: 0.5 },
  "openai/gpt-6.1-terra": { entrada: 1.0, saida: 5.0 },
  // Anteriores, para o custo de chamadas registradas com eles.
  "openai/gpt-5.6-luna": { entrada: 0.2, saida: 1.2 },
  "openai/gpt-5.6-terra": { entrada: 2.0, saida: 12.0 },
  "google/gemini-2.5-flash": { entrada: 0.3, saida: 2.5 },
};

export function custoUSD(modelo: string, tokensEntrada: number, tokensSaida: number): number | null {
  const p = PRECOS[modelo];
  if (!p) return null; // modelo desconhecido: não inventamos custo
  return (tokensEntrada * p.entrada + tokensSaida * p.saida) / 1_000_000;
}

/**
 * Cadeia de modelos para o enriquecimento, em ordem de tentativa.
 *
 * Fallback é sempre PARA CIMA: um laudo com texto pior é recuperável, um laudo
 * sem texto trava o trabalho do perito. Só o plano PERITO pode cair para o
 * modelo menor — e nesse caso o resultado vem marcado como degradado, para a
 * UI sinalizar que o trecho merece revisão extra.
 */
export function cadeiaEnriquecimento(plano: Plano): { modelo: string; degradado: boolean }[] {
  // Profissional também usa o modelo premium (decisão de 11/2026): nos testes
  // o menor foi mais lento e mais genérico, e a diferença é ~US$ 0,002 por
  // anomalia. O que separa o Perito é causa, fotos, pendências e DOCX.
  if (plano === "PERITO" || plano === "PROFISSIONAL") {
    return [
      { modelo: MODELO_ENRICH_PREMIUM, degradado: false },
      { modelo: MODELO_ENRICH_PREMIUM, degradado: false }, // uma retentativa no mesmo
      { modelo: MODELO_ENRICH_DEFAULT, degradado: true }, // último recurso
    ];
  }
  // Demais planos sobem para o modelo melhor se o baseline falhar.
  return [
    { modelo: MODELO_ENRICH_DEFAULT, degradado: false },
    { modelo: MODELO_ENRICH_PREMIUM, degradado: false },
  ];
}

/** Conclusão usa o modelo bom em todos os planos: 1 chamada por laudo. */
export function cadeiaConclusao(): { modelo: string; degradado: boolean }[] {
  return [
    { modelo: MODELO_CONCLUSAO, degradado: false },
    { modelo: MODELO_CONCLUSAO, degradado: false },
    { modelo: MODELO_ENRICH_DEFAULT, degradado: true },
  ];
}
