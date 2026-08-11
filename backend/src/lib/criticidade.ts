/**
 * Domínio da criticidade das anomalias.
 *
 * Tudo aqui é determinístico e testável: nenhuma IA participa da classificação
 * de risco. A criticidade de cada anomalia é decisão do perito; o grau de risco
 * geral é derivado dela por regra.
 */

export const CRITICIDADES = ["baixa", "media", "alta", "critica"] as const;
export type Criticidade = (typeof CRITICIDADES)[number];

/** Ordem de gravidade — usada para achar a máxima e ordenar prioridades. */
const GRAVIDADE: Record<Criticidade, number> = {
  baixa: 1,
  media: 2,
  alta: 3,
  critica: 4,
};

export const ROTULO: Record<Criticidade, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
  critica: "Crítica",
};

/**
 * Prazos de intervenção por criticidade.
 * [VALIDAR COM PERITO] — rascunho aprovado provisoriamente pelo produto.
 * Configurável por env (PRAZO_CRITICA, PRAZO_ALTA, ...) para ajustar sem deploy.
 */
export function prazoRecomendado(c: Criticidade): string {
  const padrao: Record<Criticidade, string> = {
    critica: "Imediato",
    alta: "30 dias",
    media: "90 dias",
    baixa: "Próxima manutenção preventiva",
  };
  return process.env[`PRAZO_${c.toUpperCase()}`] ?? padrao[c];
}

export function ehCriticidade(v: unknown): v is Criticidade {
  return typeof v === "string" && (CRITICIDADES as readonly string[]).includes(v);
}

/** Normaliza variações da IA ("Média", "CRÍTICA", "critica ") para o enum. */
export function normalizarCriticidade(valor: unknown): Criticidade | undefined {
  if (typeof valor !== "string") return undefined;
  const v = valor
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  return ehCriticidade(v) ? v : undefined;
}

interface ComCriticidade {
  criticidade?: unknown;
}

/**
 * Grau de risco geral da edificação = maior criticidade entre as anomalias.
 *
 * Retorna null quando não há anomalias ou nenhuma está classificada — nesse
 * caso o campo não deve ser exibido (em vez de assumir um valor otimista).
 */
export function grauRiscoGeral(observacoes: ComCriticidade[] | null | undefined): Criticidade | null {
  if (!Array.isArray(observacoes) || observacoes.length === 0) return null;

  let maior: Criticidade | null = null;
  for (const o of observacoes) {
    const c = normalizarCriticidade(o?.criticidade);
    if (!c) continue;
    if (!maior || GRAVIDADE[c] > GRAVIDADE[maior]) maior = c;
  }
  return maior;
}

/** Ordena por gravidade decrescente; empate mantém a ordem original (estável). */
export function ordenarPorGravidade<T extends ComCriticidade>(observacoes: T[]): T[] {
  return observacoes
    .map((o, i) => ({ o, i }))
    .sort((a, b) => {
      const ca = normalizarCriticidade(a.o?.criticidade);
      const cb = normalizarCriticidade(b.o?.criticidade);
      const ga = ca ? GRAVIDADE[ca] : 0;
      const gb = cb ? GRAVIDADE[cb] : 0;
      return gb - ga || a.i - b.i;
    })
    .map((x) => x.o);
}
