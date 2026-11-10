import type { Template } from "@/types/laudo";

/**
 * Vistoria cautelar de vizinhança — modalidade da vistoria de constatação
 * (ABNT NBR 13752:2024, 7.3.3.2) e Norma de Vistoria Cautelar de Vizinhança
 * do IBAPE/SP (2025): nível de vistoria, croqui em relação ao canteiro,
 * padrão construtivo, estado de conservação, uso e ocupação e autorização de
 * acesso entram no laudo (itens 6.4.1 e 7 da norma).
 */
export const vistoriaCautelar: Template = {
  tipo: "vistoria-cautelar",
  nome: "Vistoria Cautelar",
  descricao:
    "Registro técnico do estado de conservação de imóvel vizinho antes do início de obras, protegendo todas as partes (NBR 13752 e IBAPE/SP 2025).",
  icone: "⚠️",
  campos: [
    {
      id: "nivelVistoria",
      label: "Nível de vistoria",
      tipo: "radio",
      opcoes: [
        "Nível 1 — externa",
        "Nível 2 — externa e interna",
        "Nível 3 — externa e interna, com cobertura e entorno",
      ],
      obrigatorio: true,
      descricoes: {
        "Nível 1 — externa":
          "Só caracterizações externas. Para acesso limitado ou obras extensas de baixo impacto.",
        "Nível 2 — externa e interna":
          "Tipologia, padrão construtivo (pisos, paredes, forros, esquadrias, fachadas), estado de conservação e anomalias.",
        "Nível 3 — externa e interna, com cobertura e entorno":
          "O nível 2 mais fachadas, coberturas, telhados, águas pluviais, pisos externos, vegetação e cursos d'água.",
      },
      ajuda:
        "Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025), item 5. Registre ao menos uma foto de cada ambiente, mesmo sem anomalias.",
    },
    {
      id: "imovelVistoriado",
      label: "Relação do imóvel com a obra",
      tipo: "select",
      opcoes: [
        "Imóvel vizinho (lindeiro)",
        "Imóvel do cliente (a ser protegido)",
        "Via pública",
      ],
      obrigatorio: true,
    },
    {
      id: "tipoEdificacao",
      label: "Tipo de edificação",
      tipo: "select",
      opcoes: [
        "Residencial unifamiliar",
        "Residencial multifamiliar",
        "Comercial",
        "Industrial",
        "Misto",
        "Público",
        "Muro/Divisa",
      ],
      obrigatorio: true,
    },
    {
      id: "numeroPavimentos",
      label: "Número de pavimentos",
      tipo: "numero",
      obrigatorio: true,
      min: 1,
      max: 200,
    },
    {
      id: "idadeAproximada",
      label: "Idade aproximada (anos)",
      tipo: "numero",
      obrigatorio: false,
      min: 0,
      max: 200,
    },
    {
      id: "obraOrigem",
      label: "Descrição da obra que motivou a vistoria",
      tipo: "textarea",
      obrigatorio: true,
      placeholder: "Ex: Construção de edifício residencial de 8 pavimentos no lote adjacente",
      ajuda: "Descreva o tipo e porte da obra que gerou a necessidade desta vistoria cautelar",
    },
    {
      id: "enderecoObra",
      label: "Endereço da obra",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: Rua das Flores, 120 - Brasília, DF",
      ajuda:
        "Fica na caracterização do laudo. Logo abaixo, monte o croqui que a norma exige: o imóvel vistoriado (V) e a obra (O) posicionados por você no mesmo mapa.",
    },
    {
      id: "distanciaObra",
      label: "Distância estimada até a obra (metros)",
      tipo: "numero",
      obrigatorio: false,
      min: 0,
      max: 10000,
    },
    // "Estado geral de conservação" (Ótimo a Péssimo) saiu: a norma pede a
    // escala do estudo de Valores de Edificações do IBAPE/SP (6.4.1-c).
    {
      id: "caracteristicasConstrutivas",
      label: "Características construtivas",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Ex.: estrutura em concreto armado, vedação em blocos cerâmicos, cobertura em telha cerâmica",
      ajuda: "Estrutura, cobertura, contenção e vedações (NBR 13752:2024, 7.3.3.2.4-b).",
    },
    {
      id: "padraoConstrutivo",
      label: "Padrão construtivo",
      tipo: "select",
      opcoes: ["Rústico", "Proletário", "Econômico", "Simples", "Médio", "Superior", "Fino", "Luxo"],
      obrigatorio: false,
      ajuda: "Conforme o estudo Valores de Edificações de Imóveis Urbanos do IBAPE/SP.",
    },
    {
      id: "estadoConservacao",
      label: "Estado de conservação",
      tipo: "select",
      opcoes: [
        "Novo",
        "Entre novo e regular",
        "Regular",
        "Entre regular e necessitando de reparos simples",
        "Necessitando de reparos simples",
        "Necessitando de reparos simples a importantes",
        "Necessitando de reparos importantes",
        "Necessitando de reparos importantes a sem valor",
        "Sem valor",
      ],
      obrigatorio: true,
      ajuda:
        "Escala do estudo Valores de Edificações de Imóveis Urbanos do IBAPE/SP, adotada pela norma de vistoria cautelar (6.4.1-c).",
    },
    {
      id: "usoOcupacao",
      label: "Uso e ocupação",
      tipo: "select",
      opcoes: [
        "Ocupado — uso residencial",
        "Ocupado — uso comercial ou de serviços",
        "Ocupado — uso misto",
        "Desocupado",
        "Em obras ou reforma",
      ],
      obrigatorio: false,
    },
    {
      id: "autorizacaoAcesso",
      label: "Autorização de acesso ao imóvel",
      tipo: "radio",
      opcoes: [
        "Termo de autorização assinado",
        "Autorização verbal do responsável",
        "Acesso recusado",
        "Responsável ausente",
      ],
      obrigatorio: false,
      ajuda:
        "O termo de autorização é anexo obrigatório do laudo (IBAPE/SP 2025, item 7-m). Recusa ou ausência entram nas ressalvas; a norma recomenda ao contratante notificar o ocupante.",
    },
    {
      id: "existeFissuras",
      label: "Existência de fissuras/trincas pré-existentes",
      tipo: "radio",
      opcoes: ["Não observado", "Sim — sem expressão", "Sim — com atenção", "Sim — crítico"],
      obrigatorio: true,
    },
    {
      id: "existeInfiltracoes",
      label: "Existência de infiltrações/umidade",
      tipo: "radio",
      opcoes: ["Não observado", "Sim — sem expressão", "Sim — com atenção", "Sim — crítico"],
      obrigatorio: true,
    },
    {
      id: "existeRecalques",
      label: "Indícios de recalques/movimentações",
      tipo: "radio",
      opcoes: ["Não observado", "Sim — sem expressão", "Sim — com atenção", "Sim — crítico"],
      obrigatorio: true,
    },
    {
      id: "existeOxidacao",
      label: "Oxidação/corrosão em elementos metálicos",
      tipo: "radio",
      opcoes: ["Não observado", "Sim — sem expressão", "Sim — com atenção", "Sim — crítico"],
      obrigatorio: false,
    },
    {
      id: "existeEflorescencia",
      label: "Eflorescências/manchas",
      tipo: "radio",
      opcoes: ["Não observado", "Sim — sem expressão", "Sim — com atenção", "Sim — crítico"],
      obrigatorio: false,
    },
    {
      id: "areasNaoAcessadas",
      label: "Áreas não acessadas durante a vistoria",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Ex: Cobertura e fundo do lote não foram acessados por ausência do proprietário",
      ajuda: "Registre quaisquer limitações de acesso — isso protege o profissional",
    },
    {
      id: "presentes",
      label: "Pessoas presentes durante a vistoria",
      tipo: "textarea",
      obrigatorio: false,
      // Sem CPF no exemplo: o laudo circula, e a norma pede atenção à LGPD (6.5).
      placeholder: "Ex.: Proprietário e responsável pela obra",
    },
    {
      id: "documentosConsiderados",
      label: "Documentos considerados",
      tipo: "lista",
      obrigatorio: false,
      placeholder: "Ex.: Projeto arquitetônico",
      ajuda: "Projeto da obra, plantas do imóvel, laudos anteriores ou outros documentos usados na vistoria. Saem numa seção própria do laudo.",
    },
  ],
  estruturaPDF: [
    { id: "capa", titulo: "Capa", conteudo: "fixo" },
    { id: "introducao", titulo: "1. Introdução", conteudo: "fixo" },
    { id: "objetivo", titulo: "2. Objetivo", conteudo: "fixo" },
    { id: "caracterizacao", titulo: "3. Caracterização dos Imóveis", conteudo: "template" },
    { id: "metodologia", titulo: "4. Metodologia", conteudo: "template" },
    { id: "condicoes", titulo: "5. Condições Pré-Existentes", conteudo: "template" },
    { id: "constatacoes", titulo: "6. Constatações Detalhadas", conteudo: "observacoes" },
    { id: "conclusao", titulo: "7. Conclusão", conteudo: "observacoes" },
    { id: "anexo", titulo: "Anexo Fotográfico", conteudo: "fotos" },
    { id: "assinatura", titulo: "Assinatura", conteudo: "assinatura" },
  ],
};
