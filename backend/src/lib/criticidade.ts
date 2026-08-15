/**
 * Grau de risco das anomalias e falhas.
 *
 * FONTE NORMATIVA (verificada no texto das normas, agosto/2026):
 *
 *  - Norma de Inspeção Predial Nacional do IBAPE (2012), itens 4.4 e 12:
 *    define GRAU DE RISCO como critério de classificação das anomalias e falhas,
 *    em três níveis — CRÍTICO, MÉDIO e MÍNIMO.
 *
 *  - ABNT NBR 16747:2020, item 5.3.7: NÃO usa a expressão "grau de risco".
 *    Organiza as AÇÕES RECOMENDADAS em "patamares de prioridade" 1, 2 e 3.
 *    O conteúdo dos três patamares corresponde, item a item, aos três graus do
 *    IBAPE — mesma substância, objetos diferentes: o IBAPE classifica a
 *    anomalia, a NBR prioriza a ação sobre ela.
 *
 * Por isso guardamos UM valor por anomalia (o grau de risco do IBAPE) e
 * derivamos dele o patamar de prioridade da NBR. O laudo pode então citar as
 * duas normas sem afirmar coisas diferentes em lugares diferentes.
 *
 * Nada aqui é decidido por IA: o grau de risco é ato do responsável técnico.
 * A chave de armazenamento continua sendo `criticidade` (retrocompatibilidade
 * do JSON de observações); o vocabulário exibido é "grau de risco".
 */

export const CRITICIDADES = ["minimo", "medio", "critico"] as const;
export type Criticidade = (typeof CRITICIDADES)[number];

/** Ordem de gravidade — acha o máximo e ordena as prioridades. */
const GRAVIDADE: Record<Criticidade, number> = {
  minimo: 1,
  medio: 2,
  critico: 3,
};

/** Rótulo impresso. Vocabulário do IBAPE 2012, itens 12.1 a 12.3. */
export const ROTULO: Record<Criticidade, string> = {
  minimo: "Mínimo",
  medio: "Médio",
  critico: "Crítico",
};

/**
 * Patamar de prioridade da ABNT NBR 16747:2020, item 5.3.7.
 * A correspondência 1:1 vem da leitura comparada das definições das duas
 * normas — não é convenção nossa.
 */
export const PATAMAR_NBR: Record<Criticidade, 1 | 2 | 3> = {
  critico: 1,
  medio: 2,
  minimo: 3,
};

/**
 * Escala anterior do produto (4 níveis, sem base normativa) → escala do IBAPE.
 *
 * Serve APENAS para leitura de laudos gravados antes desta mudança: sem isso
 * eles deixariam de ordenar e de renderizar. O dado armazenado nunca é
 * reescrito, e laudo já emitido imprime o rótulo congelado na emissão — a
 * conversão não reclassifica documento que já circulou.
 *
 * "alta" sobe para crítico, nunca desce: rebaixar risco automaticamente seria
 * a pior direção possível para errar.
 */
const LEGADO: Record<string, Criticidade> = {
  baixa: "minimo",
  media: "medio",
  alta: "critico",
  critica: "critico",
};

export function ehCriticidade(v: unknown): v is Criticidade {
  return typeof v === "string" && (CRITICIDADES as readonly string[]).includes(v);
}

/**
 * Normaliza para o enum: aceita variações de caixa e acento ("Crítico",
 * "CRITICO") e os valores da escala antiga.
 */
export function normalizarCriticidade(valor: unknown): Criticidade | undefined {
  if (typeof valor !== "string") return undefined;
  const v = valor
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  if (ehCriticidade(v)) return v;
  return LEGADO[v];
}

/** O valor veio da escala antiga? Usado para avisar o perito no rascunho. */
export function ehEscalaLegada(valor: unknown): boolean {
  if (typeof valor !== "string") return false;
  const v = valor.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return !ehCriticidade(v) && v in LEGADO;
}

/**
 * Prazos de intervenção por grau de risco.
 *
 * [VALIDAR COM PERITO] — e agora com uma afirmação verificada: NENHUMA das duas
 * normas estabelece prazos em dias. A NBR 16747 organiza em patamares de
 * urgência sem prazo; o IBAPE define ordem decrescente de grau de risco, também
 * sem prazo. Estes valores são convenção do produto, não requisito normativo, e
 * o perito sobrescreve por anomalia. Ajustáveis por env, sem deploy.
 */
export function prazoRecomendado(c: Criticidade): string {
  const padrao: Record<Criticidade, string> = {
    critico: "Imediato",
    medio: "90 dias",
    minimo: "Próxima manutenção preventiva",
  };
  return process.env[`PRAZO_${c.toUpperCase()}`] ?? padrao[c];
}

interface ComCriticidade {
  criticidade?: unknown;
}

/**
 * Grau de risco geral da edificação = maior grau entre as anomalias.
 *
 * Retorna null quando não há anomalias ou nenhuma está classificada — nesse
 * caso o campo não é exibido, em vez de assumir um valor otimista.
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

/**
 * Ordena por gravidade decrescente; empate mantém a ordem original (estável).
 * IBAPE 2012, item 13: as prioridades devem ser dispostas em ordem decrescente
 * quanto ao grau de risco.
 */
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
