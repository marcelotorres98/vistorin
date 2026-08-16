import { z } from "zod";
import { chamarIA } from "./openrouter.js";
import { cadeiaEnriquecimento } from "../lib/modelosIA.js";
import { SISTEMAS, EXTENSOES } from "./enriquecimento.js";

/**
 * Análise da fotografia da vistoria — exclusiva do plano Perito.
 *
 * Lê a imagem e devolve a ficha da anomalia inteira: título, legenda,
 * constatação, diagnóstico, causa provável, recomendação e o contexto
 * estruturado (ambiente, sistema, extensão).
 *
 * O QUE ELA NÃO FAZ: classificar grau de risco. Vale aqui a mesma regra do
 * resto do produto — a classificação é ato do responsável técnico, e o campo
 * nem existe no schema de saída, então não é questão de o modelo obedecer.
 *
 * Tudo o que volta é RASCUNHO editável. O perito confere contra o que viu em
 * campo antes de aceitar: a foto mostra o sintoma, não a história do edifício.
 */

export const respostaAnaliseSchema = z.object({
  titulo: z.string().min(3).max(80),
  legenda: z.string().min(5).max(180),
  constatacao: z.string().min(10),
  diagnostico: z.string().min(5),
  causa_provavel: z.string().min(5),
  recomendacao: z.string().min(5),
  ambiente: z.string(),
  sistema: z.string(),
  extensao: z.string(),
  /** O que a foto não permite afirmar e o perito precisa completar. */
  informacoes_faltantes: z.array(z.string()),
});

export type RespostaAnalise = z.infer<typeof respostaAnaliseSchema>;

const JSON_SCHEMA = {
  name: "analise_imagem_anomalia",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      titulo: { type: "string" },
      legenda: { type: "string" },
      constatacao: { type: "string" },
      diagnostico: { type: "string" },
      causa_provavel: { type: "string" },
      recomendacao: { type: "string" },
      ambiente: { type: "string" },
      sistema: { type: "string", enum: [...SISTEMAS] },
      extensao: { type: "string", enum: [...EXTENSOES] },
      informacoes_faltantes: { type: "array", items: { type: "string" } },
    },
    required: [
      "titulo",
      "legenda",
      "constatacao",
      "diagnostico",
      "causa_provavel",
      "recomendacao",
      "ambiente",
      "sistema",
      "extensao",
      "informacoes_faltantes",
    ],
  },
};

const PREFIXO = `Você é um engenheiro civil sênior especialista em patologia das construções, analisando uma fotografia de vistoria para compor a ficha de uma anomalia em laudo técnico brasileiro.

REGRAS INVIOLÁVEIS:
1. Descreva SOMENTE o que é visível na imagem. Não invente ambiente, material, medida, idade da edificação ou histórico que a foto não mostre.
2. É PROIBIDO classificar grau de risco, criticidade, gravidade ou prioridade. Essa classificação é ato privativo do responsável técnico que assina.
3. É PROIBIDO usar alternativa não resolvida ("localizada ou generalizada", "possivelmente", "aparentemente", "pode ser"). Se a foto não permite decidir, não afirme — registre a dúvida em informacoes_faltantes.
4. Não invente medições, percentuais ou resultados de ensaio.
5. Não cite número de norma. A citação de norma é decisão do perito.
6. Português do Brasil, técnico, formal e impessoal.

CAMPOS:
- titulo: curto, no máximo 6 palavras, identifica a anomalia. Ex.: "Fissura vertical em alvenaria".
- legenda: uma frase curta descrevendo o que a figura registra. Não diagnostique.
- constatacao: o que se observa, com precisão técnica. Não repita o diagnóstico.
- diagnostico: a manifestação patológica identificada e seu mecanismo.
- causa_provavel: origem provável. Hipótese diagnóstica honesta é esperada aqui.
- recomendacao: no máximo 2 frases, na ordem de execução, começando pelo verbo da ação. Sem justificar.
- ambiente: onde a foto foi tirada, conforme visível. Se não for possível deduzir, use "Não identificado pela imagem".
- sistema: escolha um da lista permitida.
- extensao: escolha um da lista permitida, conforme o que a imagem mostra.
- informacoes_faltantes: perguntas curtas ao perito sobre o que a foto não responde. Este campo NUNCA aparece no laudo.`;

export interface ResultadoAnalise {
  dados: RespostaAnalise;
  modelo: string;
  degradado: boolean;
}

export class AnaliseInvalidaError extends Error {}

/**
 * Analisa a imagem e devolve a ficha. Usa a cadeia de modelos do plano — a
 * mesma disciplina de retentativa do enriquecimento.
 */
export async function analisarImagem(
  imagemUrl: string,
  tipoLaudo: string,
): Promise<ResultadoAnalise> {
  let ultimoErro: unknown;

  for (const { modelo, degradado } of cadeiaEnriquecimento("PERITO")) {
    try {
      const r = await chamarIA({
        sistema: PREFIXO,
        // Conteúdo multimodal: a imagem entra junto do texto.
        usuario: [
          {
            type: "text",
            text: `Tipo de laudo: ${tipoLaudo}\nAnalise a fotografia e componha a ficha da anomalia.`,
          },
          { type: "image_url", image_url: { url: imagemUrl } },
        ],
        modelo,
        temperatura: 0.3,
        maxTokens: 1100,
        schemaJson: JSON_SCHEMA,
      });

      const bruto: unknown = JSON.parse(r.conteudo);
      const dados = respostaAnaliseSchema.parse(bruto);
      return { dados, modelo: r.modelo, degradado };
    } catch (err) {
      ultimoErro = err;
    }
  }

  throw ultimoErro instanceof Error
    ? new AnaliseInvalidaError(ultimoErro.message)
    : new AnaliseInvalidaError("Falha ao analisar a imagem");
}
