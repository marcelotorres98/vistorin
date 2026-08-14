import type { TipoLaudo } from "@prisma/client";

export interface TextosLaudo {
  introducao: string;
  objetivo: string;
  metodologia: string;
}

export const NOME_LAUDO: Record<TipoLaudo, string> = {
  LAUDO_CONSTATACAO: "Laudo de Constatação",
  VISTORIA_CAUTELAR: "Vistoria Cautelar",
  INSPECAO_PREDIAL: "Inspeção Predial",
  ENTREGA_IMOVEL: "Entrega de Imóvel",
  RELATORIO_FOTOGRAFICO: "Relatório Fotográfico",
  LAUDO_PATOLOGIAS: "Laudo de Patologias",
};

export const textosFixos: Record<TipoLaudo, TextosLaudo> = {
  VISTORIA_CAUTELAR: {
    introducao: `O presente laudo de Vistoria Cautelar foi elaborado a pedido do solicitante identificado no preâmbulo deste documento, com o objetivo de registrar as condições físicas e o estado de conservação do imóvel vistoriado previamente ao início das obras indicadas. A vistoria foi realizada pelo profissional habilitado abaixo identificado, devidamente registrado no CREA, em conformidade com as normas técnicas brasileiras aplicáveis.`,
    objetivo: `Este documento tem por objetivo registrar, de forma técnica e imparcial, as condições preexistentes do imóvel, documentando eventuais manifestações patológicas, danos ou irregularidades já existentes antes do início das obras vizinhas, de modo a resguardar os direitos de todas as partes envolvidas e servir como instrumento legal em caso de eventual litígio.`,
    metodologia: `A vistoria foi conduzida mediante inspeção visual sistemática das partes acessíveis da edificação, com registro fotográfico de todas as ocorrências identificadas. As observações foram realizadas à luz do dia, em condições normais de visibilidade, sem a utilização de equipamentos destrutivos ou invasivos.`,
  },

  LAUDO_CONSTATACAO: {
    introducao: `O presente Laudo de Constatação foi elaborado pelo profissional habilitado identificado neste documento, a pedido do solicitante, com a finalidade de registrar tecnicamente as condições observadas no imóvel ou elemento construtivo em referência, na data indicada.`,
    objetivo: `Este laudo tem por objetivo constatar e documentar, de forma técnica e objetiva, as condições físicas, as manifestações patológicas e o estado de conservação geral do imóvel vistoriado, fornecendo subsídios técnicos para a tomada de decisões pelo solicitante.`,
    metodologia: `Os trabalhos de campo foram realizados mediante inspeção visual das partes acessíveis da edificação, com registro fotográfico sistemático das ocorrências identificadas. A metodologia adotada está em conformidade com as normas técnicas aplicáveis, especialmente a NBR 16747.`,
  },

  INSPECAO_PREDIAL: {
    introducao: `O presente Relatório de Inspeção Predial foi elaborado em conformidade com a NBR 16747:2020 — Inspeção Predial: diretrizes, conceitos, terminologia e procedimento. A inspeção foi conduzida por profissional habilitado, com o objetivo de avaliar as condições técnicas, de uso, operação e manutenção da edificação.`,
    objetivo: `Esta inspeção predial tem por escopo a avaliação técnica sistemática da edificação, identificando anomalias e falhas de uso, operação e manutenção, classificando-as segundo seu grau de risco, e organizando as ações recomendadas em patamares de prioridade, de modo a preservar a vida útil da edificação e a segurança de seus usuários.`,
    // As etapas abaixo espelham a ABNT NBR 16747:2020, item 5.2. A classificação
    // das anomalias segue o grau de risco da Norma de Inspeção Predial Nacional
    // do IBAPE (2012), itens 4.4 e 12 — a NBR não define grau de risco, e o
    // texto anterior prometia "Grau 1, 2 ou 3", escala que este laudo não usa.
    metodologia: `A inspeção foi realizada de forma sistêmica e predominantemente sensorial, conforme a metodologia da ABNT NBR 16747:2020, mediante: (a) levantamento e análise da documentação disponibilizada; (b) anamnese junto aos responsáveis pela edificação; (c) vistoria dos sistemas construtivos acessíveis, com registro fotográfico; (d) classificação das irregularidades constatadas em anomalias e falhas; (e) classificação de cada item quanto ao grau de risco, conforme a Norma de Inspeção Predial Nacional do IBAPE (2012); (f) recomendação das ações necessárias e sua organização em patamares de prioridade.`,
  },

  ENTREGA_IMOVEL: {
    introducao: `O presente Laudo de Vistoria de Entrega de Imóvel foi elaborado pelo profissional habilitado identificado neste documento, com o objetivo de registrar as condições físicas do imóvel na data indicada, documentando o estado de conservação de todos os seus elementos e sistemas.`,
    objetivo: `Este documento tem por finalidade registrar, de forma técnica e imparcial, as condições do imóvel no momento da vistoria, constituindo instrumento de referência para as partes envolvidas na locação, compra e venda ou entrega de obra.`,
    metodologia: `A vistoria foi realizada mediante inspeção visual sistemática de todos os ambientes e elementos acessíveis do imóvel, com registro fotográfico e avaliação qualitativa do estado de conservação de cada componente.`,
  },

  RELATORIO_FOTOGRAFICO: {
    introducao: `O presente Relatório Fotográfico foi elaborado pelo profissional habilitado identificado neste documento, com o objetivo de registrar visualmente as condições do objeto de estudo na data indicada.`,
    objetivo: `Este relatório tem por finalidade documentar fotograficamente e de forma técnica as condições observadas, fornecendo registro visual sistematizado para fins de controle, acompanhamento ou comprovação técnica.`,
    metodologia: `O registro foi realizado mediante inspeção visual e fotográfica sistemática, com identificação e legendagem técnica de cada imagem obtida.`,
  },

  LAUDO_PATOLOGIAS: {
    introducao: `O presente Laudo de Patologias foi elaborado pelo profissional habilitado identificado neste documento, com o objetivo de diagnosticar as manifestações patológicas identificadas na edificação ou elemento construtivo em referência, investigar suas causas e prescrever as medidas de recuperação adequadas.`,
    objetivo: `Este laudo tem por objetivo identificar, caracterizar e diagnosticar as manifestações patológicas presentes, determinar suas prováveis origens e causas, avaliar o grau de comprometimento estrutural e funcional, e prescrever as intervenções técnicas necessárias para a recuperação e preservação da edificação.`,
    metodologia: `O diagnóstico foi conduzido por meio de inspeção visual detalhada, ensaios não destrutivos aplicáveis e análise técnica das manifestações identificadas, em conformidade com as normas técnicas brasileiras pertinentes.`,
  },
};
