import type { Template } from "@/types/laudo";

export const relatorioFotografico: Template = {
  tipo: "relatorio-fotografico",
  nome: "Relatório Fotográfico",
  descricao:
    "Registro fotográfico técnico e comentado de uma edificação, obra ou situação de interesse.",
  icone: "📷",
  campos: [
    {
      id: "finalidade",
      label: "Finalidade do relatório",
      tipo: "textarea",
      obrigatorio: true,
      placeholder: "Ex: Registro do estado atual da obra para relatório mensal ao cliente",
    },
    {
      id: "etapaObra",
      label: "Etapa / fase (se for obra)",
      tipo: "select",
      opcoes: [
        "Não se aplica",
        "Fundação",
        "Estrutura",
        "Alvenaria",
        "Cobertura",
        "Acabamento",
        "Entrega",
        "Pós-obra",
      ],
      obrigatorio: false,
    },
    {
      id: "abrangencia",
      label: "Abrangência do relatório",
      tipo: "multiselect",
      opcoes: [
        "Área interna",
        "Área externa",
        "Fachada",
        "Cobertura",
        "Infraestrutura",
        "Detalhes construtivos",
        "Patologias",
        "Contexto urbano",
      ],
      obrigatorio: true,
    },
  ],
  estruturaPDF: [
    { id: "capa", titulo: "Capa", conteudo: "fixo" },
    { id: "objetivo", titulo: "1. Objetivo", conteudo: "template" },
    { id: "registro", titulo: "2. Registro Fotográfico", conteudo: "fotos" },
    { id: "consideracoes", titulo: "3. Considerações Técnicas", conteudo: "observacoes" },
    { id: "assinatura", titulo: "Assinatura", conteudo: "assinatura" },
  ],
};
