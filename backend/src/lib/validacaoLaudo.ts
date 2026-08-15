import { conclusaoEstaStale } from "./conclusao.js";
import { normalizarCriticidade } from "./criticidade.js";

/**
 * Guard de consistência do export.
 *
 * Impede que saia um PDF assinado internamente contraditório. Cada problema
 * aponta a anomalia ou o trecho exato — mensagem acionável, não erro genérico.
 */

export type CodigoProblema =
  | "CONCLUSAO_DESATUALIZADA"
  | "CRITICIDADE_AUSENTE"
  | "CRITICIDADE_NAO_CONFIRMADA"
  | "CONCLUSAO_CLASSIFICA_RISCO";

export interface ProblemaValidacao {
  codigo: CodigoProblema;
  mensagem: string;
  /** Índice (1-based) da anomalia, quando o problema é de uma delas. */
  anomalia?: number;
}

export interface ObservacaoValidavel {
  id?: unknown;
  texto?: unknown;
  textoEnriquecido?: unknown;
  criticidade?: unknown;
  criticidadeOrigem?: unknown;
}

export interface LaudoValidavel {
  status: string;
  observacoes: ObservacaoValidavel[] | null | undefined;
  conteudoGerado?: { conclusao?: string } | null;
  conclusaoSourceHash?: string | null;
}

/**
 * Documento já emitido é histórico: não se reclassifica retroativamente, então
 * o guard não roda nele. Vale para laudos que já foram gerados/finalizados
 * antes desta regra existir.
 */
const STATUS_ISENTOS = new Set(["GERADO", "FINALIZADO"]);

/**
 * O plano GRATUITO baixa um PDF real (completo, com bloco de assinatura e
 * CREA), apenas com marca d'água "RASCUNHO". Como o documento circula, o guard
 * vale para ele também. Trocar para false transforma em aviso apenas no
 * gratuito, sem tocar no resto.
 */
export const GUARD_ATIVO_NO_GRATUITO = true;

/**
 * Rede secundária: a defesa principal é o prompt não poder classificar risco.
 *
 * Cobre o vocabulário do IBAPE (crítico/médio/mínimo), os patamares de
 * prioridade da NBR 16747 e — deliberadamente — a escala anterior do produto
 * (baixa/alta/crítica). Laudos e conclusões gravados antes da correção ainda
 * contêm os termos antigos, e parar de detectá-los abriria o buraco de volta.
 */
const PADRAO_CLASSIFICACAO =
  /(?:criticidade|grau\s+de\s+risco)\s+(?:baix[ao]|m[ée]di[ao]|alt[ao]|cr[íi]tic[ao]|m[íi]nim[ao])|risco\s+(?:cr[íi]tico|m[ée]dio|m[íi]nimo|elevado)|patamar\s+de\s+prioridade\s+[123]|prioridade\s+[123]\b/gi;

export function validarParaExport(
  laudo: LaudoValidavel,
  opts: { plano?: string } = {},
): ProblemaValidacao[] {
  // Carve-out: laudo já emitido não é revalidado.
  if (STATUS_ISENTOS.has(laudo.status)) return [];
  if (opts.plano === "GRATUITO" && !GUARD_ATIVO_NO_GRATUITO) return [];

  const problemas: ProblemaValidacao[] = [];
  const observacoes = Array.isArray(laudo.observacoes) ? laudo.observacoes : [];
  const conclusao = laudo.conteudoGerado?.conclusao ?? "";

  // 1) Conclusão desatualizada em relação às anomalias
  if (
    conclusaoEstaStale({
      conclusao,
      hashArmazenado: laudo.conclusaoSourceHash,
      observacoes,
    })
  ) {
    problemas.push({
      codigo: "CONCLUSAO_DESATUALIZADA",
      mensagem:
        "As anomalias mudaram depois que a conclusão foi gerada. Gere a conclusão novamente antes de exportar.",
    });
  }

  observacoes.forEach((o, i) => {
    const numero = i + 1;
    const temTexto = Boolean(
      (typeof o?.texto === "string" && o.texto.trim()) ||
        (typeof o?.textoEnriquecido === "string" && o.textoEnriquecido.trim()),
    );
    if (!temTexto) return; // anomalia vazia não conta

    // 2) Anomalia sem classificação de risco
    if (!normalizarCriticidade(o?.criticidade)) {
      problemas.push({
        codigo: "CRITICIDADE_AUSENTE",
        anomalia: numero,
        mensagem: `Anomalia ${numero}: defina a criticidade antes de exportar.`,
      });
      return;
    }

    // 3) Classificação sugerida pela IA que o perito nunca confirmou
    if (o?.criticidadeOrigem === "ia") {
      problemas.push({
        codigo: "CRITICIDADE_NAO_CONFIRMADA",
        anomalia: numero,
        mensagem: `Anomalia ${numero}: a criticidade foi sugerida pela IA e ainda não foi confirmada por você.`,
      });
    }
  });

  // 4) Rede secundária — a conclusão não pode classificar risco em texto
  if (conclusao) {
    const achados = [...new Set(conclusao.match(PADRAO_CLASSIFICACAO) ?? [])];
    if (achados.length) {
      problemas.push({
        codigo: "CONCLUSAO_CLASSIFICA_RISCO",
        mensagem: `A conclusão classifica risco no texto (${achados
          .slice(0, 3)
          .join(", ")}). A classificação deve constar apenas nas fichas de anomalia. Gere a conclusão novamente.`,
      });
    }
  }

  return problemas;
}
