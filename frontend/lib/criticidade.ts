import type { Criticidade, ObservacaoItem } from "@/types/laudo";

/**
 * Grau de risco — escala da Norma de Inspeção Predial Nacional do IBAPE (2012),
 * itens 4.4 e 12. Espelha backend/src/lib/criticidade.ts.
 * A ABNT NBR 16747:2020 não define grau de risco; ela organiza as ações em
 * patamares de prioridade 1/2/3, que correspondem a estes três graus.
 */
export const CRITICIDADES: Criticidade[] = ["critico", "medio", "minimo"];

/** Sistemas construtivos — espelha SISTEMAS do backend (services/enriquecimento). */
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
];

export const EXTENSOES = ["Pontual", "Localizada", "Generalizada"];

/**
 * Inspeção predial (IBAPE 2025, 5.6; NBR 16747, 5.3.7): o mesmo valor é
 * apresentado como patamar de prioridade da recomendação. Espelha
 * backend/src/lib/inspecao2025.ts.
 */
export const PRIORIDADE_CRITERIO: Record<1 | 2 | 3, string> = {
  1: "Perda de desempenho que compromete saúde, segurança, funcionalidade com risco de paralisação, vida útil ou durabilidade, aumenta muito o custo de manutenção ou pode gerar risco ambiental.",
  2: "Perda de desempenho que compromete parcialmente a funcionalidade, sem prejuízo à operação e sem comprometer saúde e segurança.",
  3: "Ações que podem ser planejadas e programadas, sem comprometer a vida útil ou a durabilidade.",
};

export const CRIT_INFO: Record<
  Criticidade,
  { label: string; classe: string; patamar: 1 | 2 | 3; criterio: string }
> = {
  critico: {
    label: "Crítico",
    classe: "bg-red-100 text-red-800",
    patamar: 1,
    criterio:
      "Risco à saúde e segurança das pessoas e do meio ambiente; perda excessiva de desempenho, com possíveis paralisações; comprometimento sensível da vida útil.",
  },
  medio: {
    label: "Médio",
    classe: "bg-amber-100 text-amber-800",
    patamar: 2,
    criterio:
      "Perda parcial de desempenho e funcionalidade, sem prejuízo à operação direta de sistemas, e deterioração precoce.",
  },
  minimo: {
    label: "Mínimo",
    classe: "bg-emerald-100 text-emerald-800",
    patamar: 3,
    criterio:
      "Pequenos prejuízos à estética ou atividade programável e planejada, com baixo ou nenhum comprometimento do valor imobiliário.",
  },
};

/** Rótulos da escala anterior, para exibir laudos gravados antes da correção. */
export const CRIT_LEGADO: Record<string, { label: string; classe: string }> = {
  baixa: { label: "Baixa (escala anterior)", classe: "bg-slate-100 text-slate-700" },
  media: { label: "Média (escala anterior)", classe: "bg-slate-100 text-slate-700" },
  alta: { label: "Alta (escala anterior)", classe: "bg-slate-100 text-slate-700" },
  critica: { label: "Crítica (escala anterior)", classe: "bg-slate-100 text-slate-700" },
};

/** Info de exibição tolerante à escala antiga. */
export function infoCriticidade(v: string | undefined | null) {
  if (!v) return null;
  return CRIT_INFO[v as Criticidade] ?? CRIT_LEGADO[v] ?? null;
}

/**
 * Prazos padrão por criticidade. Espelha os defaults de lib/criticidade.ts no
 * backend — aqui só para exibir de onde vem o valor que o perito sobrescreve.
 * Quem decide o prazo que vai ao laudo continua sendo o backend.
 */
export const PRAZO_PADRAO: Record<Criticidade, string> = {
  critico: 'Imediato',
  medio: '90 dias',
  minimo: 'Próxima manutenção preventiva',
};

/** Anomalia preenchida (ignora cards vazios que o perito não usou). */
export function ehPreenchida(o: ObservacaoItem): boolean {
  return Boolean(o.texto?.trim() || o.textoEnriquecido?.trim());
}

/** Anomalias sem classificação de risco — bloqueiam o export. */
export function semCriticidade(obs: ObservacaoItem[]): ObservacaoItem[] {
  return obs.filter((o) => ehPreenchida(o) && !o.criticidade);
}

/** Classificações sugeridas pela IA que o perito ainda não confirmou. */
export function pendentesDeConfirmacao(obs: ObservacaoItem[]): ObservacaoItem[] {
  return obs.filter((o) => ehPreenchida(o) && o.criticidade && o.criticidadeOrigem === "ia");
}

/** Extrai a lista de problemas de um erro 422 do backend. */
export function problemasDoErro(err: unknown): { mensagem: string }[] {
  if (!(err instanceof Error)) return [];
  const i = err.message.indexOf("{");
  if (i === -1) return [];
  try {
    const corpo = JSON.parse(err.message.slice(i));
    return Array.isArray(corpo?.problemas) ? corpo.problemas : [];
  } catch {
    return [];
  }
}
