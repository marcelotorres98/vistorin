import type { Template } from "@/types/laudo";

/**
 * Laudo Pericial — perícia de engenharia com capítulos próprios (ABNT NBR
 * 13752:2024, 7.3.3.4; CPC, art. 473). Os capítulos e os quesitos ficam no
 * editor da etapa 2 (components/laudo/EditorCapitulos.tsx); estes campos são
 * os dados da identificação.
 */
export const laudoPericial: Template = {
  tipo: "laudo-pericial",
  nome: "Laudo Pericial",
  descricao:
    "Perícia de engenharia com capítulos próprios, nexo causal, quesitos e anexos — judicial, extrajudicial ou arbitral (NBR 13752).",
  icone: "⚖️",
  campos: [
    {
      id: "papelPerito",
      label: "Sua atuação",
      tipo: "radio",
      opcoes: ["Perito contratado (extrajudicial)", "Perito do juízo", "Perito em arbitragem"],
      obrigatorio: true,
      ajuda: "Sai na identificação e sob a assinatura. O parecer de assistente técnico chega numa próxima versão.",
    },
    {
      id: "finalidade",
      label: "Finalidade",
      tipo: "select",
      opcoes: ["Extrajudicial", "Judicial", "Arbitral", "Administrativa"],
      obrigatorio: true,
    },
    {
      id: "processo",
      label: "Número do processo",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: 1000000-00.2026.8.26.0000",
    },
    {
      id: "juizo",
      label: "Juízo / Tribunal / Câmara arbitral",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: 2ª Vara Cível da Comarca de Amparo/SP",
    },
    {
      id: "partes",
      label: "Partes",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Ex.: Autor: Fulano de Tal\nRéu: Condomínio X",
    },
    {
      id: "objetoPericia",
      label: "Descrição do objeto da perícia",
      tipo: "textarea",
      obrigatorio: true,
      placeholder: "Ex.: Residência unifamiliar térrea, muro de fechamento frontal, talude e áreas externas.",
      ajuda: "O que foi periciado. O endereço vem da etapa 1.",
    },
    {
      id: "datasEventos",
      label: "Data(s) dos eventos",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: 24 e 25/10/2026; 16/11/2026",
      ajuda: "Requisito essencial da perícia (NBR 13752:2024, 7.2.1-a), quando houver evento.",
    },
  ],
  estruturaPDF: [
    { id: "identificacao", titulo: "Identificação", conteudo: "fixo" },
    { id: "capitulos", titulo: "Capítulos", conteudo: "template" },
    { id: "ocorrencias", titulo: "Ocorrências", conteudo: "observacoes" },
    { id: "anexos", titulo: "Anexos fotográficos", conteudo: "fotos" },
    { id: "assinatura", titulo: "Assinatura", conteudo: "assinatura" },
  ],
};
