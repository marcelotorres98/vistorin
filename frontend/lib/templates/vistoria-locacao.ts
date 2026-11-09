import type { Template } from "@/types/laudo";

/**
 * Vistoria de locação — constatação do estado do imóvel na entrada ou na
 * saída da locação (Lei 8.245/1991, arts. 22, V, e 23, III; ABNT NBR
 * 13752:2024, 6.4.1). Sem causa e sem responsabilidade: o laudo descreve, e a
 * comparação entre entrada e saída é feita pelas partes.
 *
 * Os itens da etapa 3 são registrados ambiente por ambiente.
 */
export const vistoriaLocacao: Template = {
  tipo: "vistoria-locacao",
  nome: "Vistoria de Locação",
  descricao:
    "Registro do estado do imóvel, ambiente por ambiente, na entrada ou na saída da locação, com medidores, chaves e ciência das partes.",
  icone: "🔑",
  campos: [
    {
      id: "finalidadeLocacao",
      label: "Finalidade da vistoria",
      tipo: "radio",
      opcoes: ["Entrada (início da locação)", "Saída (fim da locação)"],
      obrigatorio: true,
    },
    {
      id: "locador",
      label: "Locador",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Nome do locador",
      ajuda: "Sai na identificação do laudo e na linha de ciência ao final.",
    },
    {
      id: "locatario",
      label: "Locatário",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Nome do locatário",
      ajuda: "Sai na identificação do laudo e na linha de ciência ao final.",
    },
    {
      id: "administradora",
      label: "Imobiliária / administradora",
      tipo: "texto",
      obrigatorio: false,
    },
    {
      id: "vistoriaReferencia",
      label: "Vistoria de entrada de referência",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: Laudo VL-2026-004, de 10/02/2026",
      ajuda: "Na saída: o laudo de entrada com que este será comparado.",
    },
    {
      id: "tipoImovel",
      label: "Tipo de imóvel",
      tipo: "select",
      opcoes: ["Apartamento", "Casa", "Sala comercial", "Loja", "Galpão", "Outro"],
      obrigatorio: true,
    },
    {
      id: "areaPrivativa",
      label: "Área privativa (m²)",
      tipo: "numero",
      obrigatorio: false,
      min: 1,
      max: 1000000,
    },
    {
      id: "mobiliado",
      label: "Mobília",
      tipo: "radio",
      opcoes: ["Não mobiliado", "Semimobiliado", "Mobiliado"],
      obrigatorio: false,
    },
    {
      id: "chavesEntregues",
      label: "Chaves e controles",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Ex.: 2 cópias da chave da porta principal, 1 controle do portão",
    },
    {
      id: "leituraAgua",
      label: "Leitura do hidrômetro",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: 00123 m³",
    },
    {
      id: "leituraEnergia",
      label: "Leitura do medidor de energia",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: 04521 kWh",
    },
    {
      id: "leituraGas",
      label: "Leitura do medidor de gás",
      tipo: "texto",
      obrigatorio: false,
    },
    {
      id: "presentes",
      label: "Pessoas presentes durante a vistoria",
      tipo: "textarea",
      obrigatorio: false,
    },
    {
      id: "areasNaoAcessadas",
      label: "Áreas não acessadas durante a vistoria",
      tipo: "textarea",
      obrigatorio: false,
      ajuda: "Entra nas ressalvas do laudo — o que não foi visto não pode ser comparado depois.",
    },
    {
      id: "documentosConsiderados",
      label: "Documentos considerados",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Um por linha. Ex.: Contrato de locação",
      ajuda: "Contrato, vistoria anterior ou outros documentos usados. Saem numa seção própria do laudo.",
    },
  ],
  estruturaPDF: [],
};
