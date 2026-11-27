import type { Template, TipoLaudo } from "@/types/laudo";
import { laudoConstatacao } from "./laudo-constatacao";
import { vistoriaCautelar } from "./vistoria-cautelar";
import { inspecaoPredial } from "./inspecao-predial";
import { entregaImovel } from "./entrega-imovel";
import { relatorioFotografico } from "./relatorio-fotografico";
import { laudoPatologias } from "./laudo-patologias";
import { vistoriaLocacao } from "./vistoria-locacao";
import { entregaObra } from "./entrega-obra";
import { laudoPericial } from "./laudo-pericial";

/** Todos os tipos, inclusive os ocultos — é daqui que os laudos existentes abrem. */
export const todosTemplates: Template[] = [
  laudoConstatacao,
  vistoriaCautelar,
  inspecaoPredial,
  vistoriaLocacao,
  entregaObra,
  entregaImovel,
  relatorioFotografico,
  laudoPatologias,
  laudoPericial,
];

/** Tipos oferecidos para novos laudos. */
export const templates: Template[] = todosTemplates.filter((t) => !t.oculto);

export const templatesPorTipo: Record<TipoLaudo, Template> = todosTemplates.reduce(
  (acc, t) => {
    acc[t.tipo] = t;
    return acc;
  },
  {} as Record<TipoLaudo, Template>,
);

export function getTemplate(tipo: TipoLaudo): Template | undefined {
  return templatesPorTipo[tipo];
}

// Mapeia o slug do frontend (kebab-case) para o enum do Prisma/banco
export const TIPO_PARA_ENUM: Record<TipoLaudo, string> = {
  "laudo-constatacao": "LAUDO_CONSTATACAO",
  "vistoria-cautelar": "VISTORIA_CAUTELAR",
  "inspecao-predial": "INSPECAO_PREDIAL",
  "entrega-imovel": "ENTREGA_IMOVEL",
  "relatorio-fotografico": "RELATORIO_FOTOGRAFICO",
  "laudo-patologias": "LAUDO_PATOLOGIAS",
  "vistoria-locacao": "VISTORIA_LOCACAO",
  "entrega-obra": "ENTREGA_OBRA",
  "laudo-pericial": "LAUDO_PERICIAL",
};

export const ENUM_PARA_TIPO: Record<string, TipoLaudo> = Object.fromEntries(
  Object.entries(TIPO_PARA_ENUM).map(([slug, en]) => [en, slug as TipoLaudo]),
) as Record<string, TipoLaudo>;
