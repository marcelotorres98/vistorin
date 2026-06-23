import type { Plano } from "@prisma/client";

export interface LimitePlano {
  laudosPorMes: number;
  pdfComMarcaDagua: boolean;
  iaEnriquecimento: boolean;
  iaDiagnostico: boolean;
  iaCriticidade: boolean;
  iaConclusao: boolean;
  googleMaps: boolean;
  exportacaoDOCX: boolean;
}

export const LIMITES: Record<Plano, LimitePlano> = {
  GRATUITO: {
    laudosPorMes: 2,
    pdfComMarcaDagua: true,
    iaEnriquecimento: true,
    iaDiagnostico: false,
    iaCriticidade: false,
    iaConclusao: false,
    googleMaps: false,
    exportacaoDOCX: false,
  },
  PROFISSIONAL: {
    laudosPorMes: Infinity,
    pdfComMarcaDagua: false,
    iaEnriquecimento: true,
    iaDiagnostico: true,
    iaCriticidade: false,
    iaConclusao: true,
    googleMaps: true,
    exportacaoDOCX: false,
  },
  PERITO: {
    laudosPorMes: Infinity,
    pdfComMarcaDagua: false,
    iaEnriquecimento: true,
    iaDiagnostico: true,
    iaCriticidade: true,
    iaConclusao: true,
    googleMaps: true,
    exportacaoDOCX: true,
  },
};
