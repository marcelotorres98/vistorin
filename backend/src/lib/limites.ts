import type { Plano } from "@prisma/client";

export interface LimitePlano {
  laudosPorMes: number;
  /** Marca d'água de atribuição ao Vistorin. Não invalida o laudo. */
  pdfComMarcaDagua: boolean;
  iaEnriquecimento: boolean;
  /** Teto de enriquecimentos por laudo. `Infinity` = sem teto. */
  enriquecimentosPorLaudo: number;
  iaDiagnostico: boolean;
  iaConclusao: boolean;
  /** Legenda automática de foto. */
  iaLegenda: boolean;
  /** Reenriquecer respondendo às pendências levantadas pela assistência. */
  iaEsclarecimentos: boolean;
  /** Leitura da foto para preencher a anomalia inteira. */
  iaAnaliseImagem: boolean;
  /**
   * Teto mensal de análises de imagem. É a chamada mais cara do produto
   * (multimodal), e "ilimitado" no Perito deixaria o custo sem piso.
   */
  analisesImagemPorMes: number;
  googleMaps: boolean;
  exportacaoDOCX: boolean;
  /** Emitir o laudo em nome de pessoa jurídica. */
  emissaoEmpresa: boolean;
}

/**
 * O plano limita a ASSISTÊNCIA, nunca o documento.
 *
 * Todo campo do laudo é editável em qualquer plano — o que varia é se a
 * redação vem pronta. Bloquear o campo impediria o profissional de escrever o
 * laudo dele, e é o oposto do que a ferramenta se propõe a ser.
 *
 * `iaCriticidade` foi removido: a assistência não classifica grau de risco em
 * plano nenhum desde a Fase 5 — é ato do responsável técnico.
 */
export const LIMITES: Record<Plano, LimitePlano> = {
  GRATUITO: {
    laudosPorMes: 2,
    pdfComMarcaDagua: true,
    iaEnriquecimento: true,
    enriquecimentosPorLaudo: 3,
    iaDiagnostico: false,
    iaConclusao: false,
    iaLegenda: false,
    iaEsclarecimentos: false,
    iaAnaliseImagem: false,
    analisesImagemPorMes: 0,
    googleMaps: false,
    exportacaoDOCX: false,
    emissaoEmpresa: false,
  },
  PROFISSIONAL: {
    laudosPorMes: Infinity,
    pdfComMarcaDagua: false,
    iaEnriquecimento: true,
    enriquecimentosPorLaudo: Infinity,
    iaDiagnostico: true,
    iaConclusao: true,
    iaLegenda: true,
    iaEsclarecimentos: false,
    iaAnaliseImagem: false,
    analisesImagemPorMes: 0,
    googleMaps: true,
    exportacaoDOCX: false,
    emissaoEmpresa: true,
  },
  PERITO: {
    laudosPorMes: Infinity,
    pdfComMarcaDagua: false,
    iaEnriquecimento: true,
    enriquecimentosPorLaudo: Infinity,
    iaDiagnostico: true,
    iaConclusao: true,
    iaLegenda: true,
    iaEsclarecimentos: true,
    iaAnaliseImagem: true,
    // 300 (11/2026): custo medido de US$ 0,003 a 0,012 por anomalia com foto;
    // no pior caso ~US$ 3,60/mês por assinante. 50 travava o principal atrativo.
    analisesImagemPorMes: 300,
    googleMaps: true,
    exportacaoDOCX: true,
    emissaoEmpresa: true,
  },
};
