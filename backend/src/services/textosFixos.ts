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
  VISTORIA_LOCACAO: "Vistoria de Locação",
  ENTREGA_OBRA: "Vistoria de Entrega e Recebimento de Obra",
  RELATORIO_FOTOGRAFICO: "Relatório Fotográfico",
  LAUDO_PATOLOGIAS: "Laudo de Patologias",
  LAUDO_PERICIAL: "Laudo Pericial",
};

/**
 * Textos fixos VERSÃO 1 — congelados. Valem para laudos emitidos com
 * layoutVersion < 4, para que um novo download de documento já assinado não
 * mude de texto. Não editar: corrija em `textosV2`.
 */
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

  // Tipos criados com o layout v7: nunca são renderizados com estes textos
  // (versão < 4). Existem porque o mapa cobre todos os tipos.
  VISTORIA_LOCACAO: {
    introducao: `O presente Laudo de Vistoria de Locação foi elaborado pelo profissional habilitado identificado neste documento, a pedido do solicitante, com o objetivo de registrar o estado do imóvel na data indicada.`,
    objetivo: "Este documento tem por objetivo registrar, de forma técnica e imparcial, o estado de conservação do imóvel e de seus elementos na data da vistoria, constituindo a descrição do estado do imóvel de que tratam os arts. 22, inciso V, e 23, inciso III, da Lei nº 8.245/1991, e servindo de referência para a comparação entre a entrada e a saída da locação. O laudo registra o estado constatado e não determina causas nem responsabilidades.",
    metodologia: `A vistoria foi realizada mediante inspeção visual dos ambientes e elementos acessíveis do imóvel, com descrição do estado de conservação de cada ambiente.`,
  },

  ENTREGA_OBRA: {
    introducao: `O presente Laudo de Vistoria de Entrega e Recebimento de Obra foi elaborado pelo profissional habilitado identificado neste documento, a pedido do solicitante, com o objetivo de constatar as condições da obra na data indicada.`,
    objetivo: "Esta vistoria tem por objetivo a constatação de fatos, com o propósito de verificar o atendimento a requisitos e padrões estabelecidos e de identificar e caracterizar anomalias, falhas, manifestações patológicas e não conformidades na data da vistoria, conforme a ABNT NBR 13752:2024, item 7.3.3.6. A indicação de soluções técnicas de reparação não integra o escopo deste trabalho.",
    metodologia: `A vistoria foi desenvolvida por meio de inspeção sensorial dos elementos, componentes e sistemas aparentes e acessíveis, com análise dos documentos disponibilizados.`,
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

  // Laudo pericial (v19): estes textos não vão para o documento — os
  // capítulos são do perito. Ficam para a IA e para o DOCX.
  LAUDO_PERICIAL: {
    introducao: `O presente Laudo Pericial foi elaborado pelo profissional habilitado identificado neste documento, a pedido do solicitante, para o esclarecimento técnico do objeto da perícia.`,
    objetivo: `Este laudo tem por objetivo constatar, caracterizar e analisar as ocorrências relacionadas ao objeto da perícia, com a apuração do nexo causal, conforme a ABNT NBR 13752:2024.`,
    metodologia: `A perícia foi desenvolvida conforme a metodologia descrita no capítulo próprio deste laudo.`,
  },
};

// --- Versão 2 (layoutVersion >= 4) --------------------------------------------
//
// A versão 1 afirmava, em todo laudo, coisas que podiam não ter acontecido:
// "registro fotográfico de todas as ocorrências" em laudo sem foto, "à luz do
// dia", "registrado no CREA" (exclui quem tem CAU), "ensaios não destrutivos"
// no laudo de patologias — contradizendo a ressalva padrão "não foram
// realizados ensaios" do mesmo documento — e a NBR 16747 (inspeção predial)
// como base do laudo de constatação. Texto fixo de documento assinado só pode
// afirmar o que vale para TODO laudo daquele tipo; o resto depende de dado.

export interface ContextoTextos {
  /** Há ao menos uma foto nas anomalias. */
  temFotos: boolean;
  /** Ensaios ou métodos além da inspeção visual declarados (patologias). */
  ensaios?: boolean;
  /** Anamnese registrada no laudo. */
  anamnese?: boolean;
  /** Métodos marcados no formulário (constatação, v14). */
  metodos?: string[];
}

/** "a, b e c" — lista em português, em minúsculas (exceto siglas). */
function listaPtBr(itens: string[]): string {
  const m = itens.map((x) => (/^[A-Z]{2,}/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1)));
  return m.length <= 1 ? m.join("") : `${m.slice(0, -1).join(", ")} e ${m[m.length - 1]}`;
}

const fotografico = (c: ContextoTextos, frase: string) => (c.temFotos ? frase : "");

const HABILITADO =
  "profissional legalmente habilitado identificado neste documento, com registro no respectivo conselho profissional";

function textosV2(tipo: TipoLaudo, c: ContextoTextos): TextosLaudo {
  switch (tipo) {
    case "VISTORIA_CAUTELAR":
      return {
        introducao: `O presente laudo de Vistoria Cautelar foi elaborado a pedido do solicitante identificado no preâmbulo deste documento, com o objetivo de registrar as condições físicas e o estado de conservação do imóvel vistoriado previamente ao início das obras indicadas. A vistoria foi realizada pelo ${HABILITADO}.`,
        objetivo: textosFixos.VISTORIA_CAUTELAR.objetivo,
        metodologia: `A vistoria foi conduzida mediante inspeção visual das partes acessíveis da edificação, sem a utilização de métodos destrutivos ou invasivos${fotografico(c, ", com registro fotográfico das ocorrências identificadas")}. As condições observadas estão descritas nas seções seguintes deste laudo.`,
      };
    case "LAUDO_CONSTATACAO":
      return {
        introducao: `O presente Laudo de Constatação foi elaborado pelo ${HABILITADO}, a pedido do solicitante, com a finalidade de registrar tecnicamente as condições observadas no imóvel ou elemento construtivo em referência, na data indicada.`,
        objetivo: textosFixos.LAUDO_CONSTATACAO.objetivo,
        metodologia: `Os trabalhos de campo foram realizados mediante inspeção visual das partes acessíveis da edificação${fotografico(c, ", com registro fotográfico das ocorrências identificadas")}, observadas as normas técnicas aplicáveis.`,
      };
    case "INSPECAO_PREDIAL":
      return {
        introducao: textosFixos.INSPECAO_PREDIAL.introducao,
        objetivo: textosFixos.INSPECAO_PREDIAL.objetivo,
        metodologia: `A inspeção foi realizada de forma sistêmica e predominantemente sensorial, conforme a metodologia da ABNT NBR 16747:2020, mediante: (a) levantamento e análise da documentação disponibilizada; (b) anamnese junto aos responsáveis pela edificação; (c) vistoria dos sistemas construtivos acessíveis${fotografico(c, ", com registro fotográfico")}; (d) classificação das irregularidades constatadas em anomalias e falhas; (e) classificação de cada item quanto ao grau de risco, conforme a Norma de Inspeção Predial Nacional do IBAPE (2012); (f) recomendação das ações necessárias e sua organização em patamares de prioridade.`,
      };
    case "ENTREGA_IMOVEL":
      return {
        introducao: `O presente Laudo de Vistoria de Entrega de Imóvel foi elaborado pelo ${HABILITADO}, com o objetivo de registrar as condições físicas do imóvel na data indicada, documentando o estado de conservação dos elementos e sistemas vistoriados.`,
        objetivo: textosFixos.ENTREGA_IMOVEL.objetivo,
        metodologia: `A vistoria foi realizada mediante inspeção visual dos ambientes e elementos acessíveis do imóvel${fotografico(c, ", com registro fotográfico")}, com avaliação qualitativa do estado de conservação dos componentes vistoriados.`,
      };
    case "VISTORIA_LOCACAO":
      return {
        introducao: `O presente Laudo de Vistoria de Locação foi elaborado pelo ${HABILITADO}, a pedido do solicitante, com o objetivo de registrar o estado do imóvel na data indicada, no início ou no término da locação.`,
        objetivo: textosFixos.VISTORIA_LOCACAO.objetivo,
        metodologia: `A vistoria foi realizada mediante inspeção visual dos ambientes e elementos acessíveis do imóvel${fotografico(c, ", com registro fotográfico")}, com descrição do estado de conservação de cada ambiente e, quando indicado, verificação de simples funcionamento de instalações e equipamentos.`,
      };
    case "ENTREGA_OBRA":
      return {
        introducao: `O presente Laudo de Vistoria de Entrega e Recebimento de Obra foi elaborado pelo ${HABILITADO}, a pedido do solicitante, com o objetivo de constatar as condições da obra na data indicada.`,
        objetivo: textosFixos.ENTREGA_OBRA.objetivo,
        // NBR 13752:2024, 7.3.3.6.2, 7.3.3.6.3 e 7.3.3.6.5.
        metodologia: `A vistoria foi desenvolvida por meio de inspeção sensorial dos elementos, componentes e sistemas aparentes e acessíveis${fotografico(c, ", com registro fotográfico")}, com análise dos documentos disponibilizados e, conforme o escopo acordado, testes de simples funcionamento das instalações e equipamentos. As ocorrências foram caracterizadas quanto à localização e à extensão.`,
      };
    case "RELATORIO_FOTOGRAFICO":
      return {
        introducao: `O presente Relatório Fotográfico foi elaborado pelo ${HABILITADO}, com o objetivo de registrar visualmente as condições do objeto de estudo na data indicada.`,
        objetivo: textosFixos.RELATORIO_FOTOGRAFICO.objetivo,
        metodologia: textosFixos.RELATORIO_FOTOGRAFICO.metodologia,
      };
    case "LAUDO_PATOLOGIAS":
      return {
        introducao: `O presente Laudo de Patologias foi elaborado pelo ${HABILITADO}, com o objetivo de diagnosticar as manifestações patológicas identificadas na edificação ou elemento construtivo em referência, investigar suas causas prováveis e prescrever as medidas de recuperação adequadas.`,
        objetivo: textosFixos.LAUDO_PATOLOGIAS.objetivo,
        metodologia: `O diagnóstico foi conduzido por meio de inspeção visual detalhada das manifestações identificadas${fotografico(c, ", com registro fotográfico")}, e de sua análise técnica, observadas as normas técnicas brasileiras pertinentes.`,
      };
    case "LAUDO_PERICIAL":
      return textosFixos.LAUDO_PERICIAL;
  }
}

/**
 * Textos do laudo conforme a versão de layout com que ele foi (ou será)
 * emitido. Laudo emitido antes da v4 mantém o texto com que foi assinado.
 */
export function textosDoLaudo(tipo: TipoLaudo, versao: number, c: ContextoTextos): TextosLaudo {
  if (versao < 4) return textosFixos[tipo];
  const t = textosV2(tipo, c);
  // v8: a metodologia das patologias descreve o que de fato foi feito —
  // anamnese e ensaios quando declarados — e a classificação das ocorrências
  // que o laudo passou a trazer (NBR 13752:2024, 7.3.3.4.4 e 7.3.3.4.5).
  // v11: a inspeção predial segue a Norma de Inspeção Predial do IBAPE (2025),
  // que detalha a NBR 16747 — etapas obrigatórias do item 5, na ordem da norma.
  if (versao >= 11 && tipo === "INSPECAO_PREDIAL") {
    return {
      introducao:
        "O presente Laudo de Inspeção Predial foi elaborado em conformidade com a ABNT NBR 16747:2020 — Inspeção predial: diretrizes, conceitos, terminologia e procedimento — e com a Norma de Inspeção Predial do IBAPE (2025), que detalha a sua metodologia. A inspeção foi conduzida por profissional habilitado, com o objetivo de avaliar as condições técnicas, de uso, operação, manutenção e funcionalidade da edificação e de seus sistemas construtivos.",
      objetivo:
        "Esta inspeção tem por finalidade auxiliar a gestão de manutenção da edificação, por meio de avaliação sistêmica na sua fase de uso, identificando anomalias e falhas, classificando-as quanto à origem, recomendando as ações necessárias para preservar ou recuperar o desempenho dos sistemas e organizando-as em patamares de prioridade. A inspeção predial não se destina à apuração de nexos causais e responsabilidades, nem atesta a segurança ou a habitabilidade da edificação.",
      metodologia: `A inspeção foi realizada de forma sistêmica e predominantemente sensorial, conforme a ABNT NBR 16747:2020 e o item 5 da Norma de Inspeção Predial do IBAPE (2025), mediante: (a) anamnese e levantamento de dados e documentos da edificação; (b) análise dos documentos solicitados e disponibilizados; (c) vistoria sistêmica da edificação${fotografico(c, ", com registro fotográfico")}; (d) classificação das anomalias e falhas constatadas quanto à origem; (e) recomendação das ações necessárias para preservar ou recuperar o desempenho; (f) organização das recomendações em patamares de prioridade; (g) avaliação da manutenção dos sistemas construtivos; (h) avaliação do uso dos sistemas construtivos; (i) redação e emissão do laudo.`,
    };
  }
  // v10: a cautelar declara o seu fundamento — modalidade da vistoria de
  // constatação que "perpetua a memória" (NBR 13752:2024, 7.3.3.2.1) — e a
  // norma do IBAPE/SP que a detalha.
  if (versao >= 10 && tipo === "VISTORIA_CAUTELAR") {
    return {
      ...t,
      objetivo:
        "Este laudo tem por objetivo perpetuar a memória do estado do imóvel vistoriado antes das obras indicadas, identificando anomalias, manifestações patológicas e falhas e caracterizando tipologia, padrão construtivo, estado de conservação e idade, conforme a ABNT NBR 13752:2024 (item 7.3.3.2) e a Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025). Como vistoria de constatação, não determina causas, responsabilidades nem soluções.",
    };
  }
  // v14: a constatação descreve os métodos que o perito marcou no
  // formulário, em vez de uma frase genérica.
  if (versao >= 14 && tipo === "LAUDO_CONSTATACAO" && c.metodos?.length) {
    return {
      ...t,
      metodologia: `Os trabalhos de campo foram realizados nas partes acessíveis da edificação, mediante ${listaPtBr(c.metodos)}, observadas as normas técnicas aplicáveis.`,
    };
  }
  if (versao >= 8 && tipo === "LAUDO_PATOLOGIAS") {
    const etapas = [
      c.anamnese ? "anamnese junto aos responsáveis e usuários" : null,
      `inspeção visual detalhada das manifestações identificadas${fotografico(c, ", com registro fotográfico")}`,
      c.ensaios ? "métodos e ensaios indicados neste laudo, com os resultados apresentados" : null,
      "análise técnica do nexo causal",
      "classificação das ocorrências quanto à origem e à natureza, conforme a ABNT NBR 13752:2024",
    ].filter(Boolean);
    return {
      ...t,
      metodologia: `O diagnóstico foi conduzido por meio de: ${etapas.map((e, i) => `(${String.fromCharCode(97 + i)}) ${e}`).join("; ")}.`,
    };
  }
  return t;
}
