import type { Criticidade, ObservacaoItem } from "@/types/laudo";

export const CRITICIDADES: Criticidade[] = ["baixa", "media", "alta", "critica"];

/** Sistemas construtivos — espelha SISTEMAS do backend (services/enriquecimento). */
export const SISTEMAS = [
  "Estrutura",
  "Cobertura",
  "Vedações verticais",
  "Impermeabilização",
  "Instalações hidráulicas",
  "Instalações elétricas",
  "Esquadrias",
  "Fachadas e revestimentos",
  "Piso",
  "Garagem/subsolo",
  "Outro",
];

export const EXTENSOES = ["Pontual", "Localizada", "Generalizada"];

export const CRIT_INFO: Record<Criticidade, { label: string; classe: string }> = {
  baixa: { label: "Baixa", classe: "bg-emerald-100 text-emerald-800" },
  media: { label: "Média", classe: "bg-amber-100 text-amber-800" },
  alta: { label: "Alta", classe: "bg-orange-100 text-orange-800" },
  critica: { label: "Crítica", classe: "bg-red-100 text-red-800" },
};

/**
 * Prazos padrão por criticidade. Espelha os defaults de lib/criticidade.ts no
 * backend — aqui só para exibir de onde vem o valor que o perito sobrescreve.
 * Quem decide o prazo que vai ao laudo continua sendo o backend.
 */
export const PRAZO_PADRAO: Record<Criticidade, string> = {
  baixa: "Próxima manutenção preventiva",
  media: "90 dias",
  alta: "30 dias",
  critica: "Imediato",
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
