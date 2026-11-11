import type { Template } from "@/types/laudo";

/**
 * Vistoria de entrega e recebimento de obra — ABNT NBR 13752:2024, 7.3.3.6:
 * constatação de fatos para verificar o atendimento a requisitos e padrões,
 * com inspeção sensorial dos sistemas aparentes e acessíveis, testes de
 * simples funcionamento e análise de documentos. Indicar solução de reparo
 * não é atribuição do perito (7.3.3.6.4).
 */
export const entregaObra: Template = {
  tipo: "entrega-obra",
  // Igual ao NOME_LAUDO do backend: as rotas de IA identificam o tipo pelo nome.
  nome: "Vistoria de Entrega e Recebimento de Obra",
  descricao:
    "Constatação de anomalias e não conformidades na entrega de uma unidade ou obra, com testes de funcionamento e análise documental (NBR 13752).",
  icone: "🏗️",
  campos: [
    {
      id: "finalidadeObra",
      label: "Objeto da entrega",
      tipo: "radio",
      opcoes: ["Unidade autônoma", "Áreas comuns do condomínio", "Edificação ou obra contratada"],
      obrigatorio: true,
    },
    {
      id: "construtora",
      label: "Construtora / responsável pela obra",
      tipo: "texto",
      obrigatorio: false,
    },
    {
      id: "unidade",
      label: "Unidade",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: Apto 302, Bloco B",
    },
    {
      id: "tipoImovel",
      label: "Tipo de imóvel",
      tipo: "select",
      opcoes: ["Apartamento", "Casa", "Sala comercial", "Loja", "Galpão", "Edifício", "Outro"],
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
      id: "testesRealizados",
      label: "Testes de simples funcionamento realizados",
      tipo: "multiselect",
      opcoes: [
        "Tomadas e interruptores",
        "Quadro de disjuntores",
        "Torneiras e registros",
        "Descargas",
        "Ralos e escoamento",
        "Chuveiro e aquecimento",
        "Portas e janelas (abertura e fechamento)",
        "Interfone",
        "Instalação de gás",
      ],
      obrigatorio: false,
      ajuda: "Não equivalem a ensaio de desempenho nem a comissionamento — a ressalva entra no laudo (NBR 13752, 7.3.3.6.5).",
    },
    {
      id: "verificacoesComplementares",
      label: "Verificações complementares realizadas",
      tipo: "multiselect",
      opcoes: [
        "Percussão em revestimentos (detecção de som cavo)",
        "Caimento de pisos para os ralos (teste com água)",
      ],
      obrigatorio: false,
      ajuda: "Verificações não destrutivas além dos testes de funcionamento. O que for constatado nelas vira uma ocorrência na etapa 3.",
    },
    {
      id: "itensNaoTestados",
      label: "Instalações e equipamentos não testados",
      tipo: "lista",
      obrigatorio: false,
      placeholder: "Ex.: Aquecedor a gás (sem fornecimento)",
      ajuda: "Entra nas ressalvas: \"não testado\" é diferente de \"funcionando\".",
    },
    {
      id: "manualUsoRecebido",
      label: "Manual de uso, operação e manutenção entregue (NBR 14037)",
      tipo: "radio",
      opcoes: ["Sim", "Não", "Não informado"],
      obrigatorio: false,
      ajuda: "\"Não\" vira constatação no laudo; \"Não informado\" registra que não foi possível apurar.",
    },
    {
      id: "chavesEntregues",
      label: "Chaves e controles",
      tipo: "textarea",
      obrigatorio: false,
    },
    {
      id: "leituraAgua",
      label: "Leitura do hidrômetro",
      tipo: "texto",
      obrigatorio: false,
    },
    {
      id: "leituraEnergia",
      label: "Leitura do medidor de energia",
      tipo: "texto",
      obrigatorio: false,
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
    },
    {
      id: "documentosConsiderados",
      label: "Documentos considerados",
      tipo: "lista",
      obrigatorio: false,
      placeholder: "Ex.: Memorial descritivo",
      ajuda: "Projetos, memorial descritivo, contrato e manual de uso, operação e manutenção. Saem numa seção própria do laudo (NBR 13752).",
    },
  ],
  estruturaPDF: [],
};
