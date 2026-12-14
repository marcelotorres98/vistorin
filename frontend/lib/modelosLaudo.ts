/**
 * Páginas "modelo de laudo" — porta de entrada orgânica de quem PRODUZ laudos.
 *
 * O engenheiro busca "modelo de laudo de inspeção predial", não "laudo de
 * inspeção predial" (essa é a busca do síndico que quer contratar). Cada página
 * explica a estrutura que o Vistorin gera, seção a seção, com um exemplo real
 * de ficha — e termina no cadastro.
 *
 * REGRA DE CONTEÚDO: só cita norma que o produto já usa e que foi conferida
 * (NBR 16747:2020 e Norma de Inspeção Predial do IBAPE 2025 — níveis de
 * inspeção da versão 2012 —, Norma de Vistoria Cautelar de Vizinhança do
 * IBAPE/SP 2025, NBR 13752:2024, NBR 5674, NBR 5419, NBR 17170, NBR 14037,
 * NBR 15575, Lei 8.245/1991, CPC arts. 466, 473 e 477, Norma Básica para
 * Perícias de Engenharia do IBAPE/SP 2015, Res. CONFEA 1.137/2023 e Res.
 * CAU/BR 91/2014). Nada de exigência normativa inventada: na
 * dúvida, o texto fala em boa prática.
 */

export interface SecaoModelo {
  secao: string;
  conteudo: string;
}

export interface FichaExemplo {
  titulo: string;
  contexto: string;
  /** Opcional na constatação: o grau só aparece se o perito sinalizar risco. */
  grau?: "Crítico" | "Médio" | "Mínimo" | "Prioridade 1" | "Prioridade 2" | "Prioridade 3";
  constatacao: string;
  /** Diagnóstico, causa e recomendação só nos tipos com análise causal. */
  diagnostico?: string;
  causa?: string;
  recomendacao?: string;
  nota: string;
}

export interface ModeloLaudo {
  slug: string;
  /** Rota do formulário no app (/novo-laudo/<tipo>). */
  tipoApp: string;
  /** Página do laudo de exemplo deste tipo; sem ela, o exemplo geral (/exemplo). */
  exemplo?: string;
  nomeCurto: string;
  h1: string;
  tituloSeo: string;
  descricao: string;
  intro: string[];
  quandoUsar: string[];
  baseNormativa: string[];
  estrutura: SecaoModelo[];
  ficha: FichaExemplo;
  errosComuns: { erro: string; porque: string }[];
  faq: { p: string; r: string }[];
}

export const MODELOS: ModeloLaudo[] = [
  {
    slug: "inspecao-predial",
    tipoApp: "inspecao-predial",
    nomeCurto: "Inspeção Predial",
    h1: "Modelo de laudo de inspeção predial (NBR 16747)",
    tituloSeo: "Modelo de Laudo de Inspeção Predial — estrutura completa (NBR 16747)",
    descricao:
      "Estrutura completa de um laudo de inspeção predial conforme a ABNT NBR 16747:2020 e a Norma de Inspeção Predial do IBAPE (2025): patamares de prioridade, avaliação da manutenção e do uso e um exemplo de ficha. Para engenheiros e arquitetos.",
    intro: [
      "O laudo de inspeção predial avalia as condições técnicas, de uso, de operação e de manutenção de uma edificação. É o documento que o síndico ou o proprietário recebe para saber o que precisa ser corrigido, com que urgência e em que ordem.",
      "Abaixo está a estrutura que um laudo completo deve ter, seção por seção — a mesma que o Vistorin monta automaticamente a partir das suas anotações e fotos de campo —, seguida de um exemplo de ficha de anomalia redigida e dos erros que mais enfraquecem um laudo.",
    ],
    quandoUsar: [
      "Inspeção periódica de condomínios residenciais e comerciais.",
      "Avaliação do estado geral da edificação antes de compra, venda ou locação de um imóvel inteiro.",
      "Subsídio para o plano de manutenção da edificação (ABNT NBR 5674).",
      "Atendimento à legislação municipal, nas cidades que exigem inspeção periódica — confira a lei do seu município.",
    ],
    baseNormativa: [
      "ABNT NBR 16747:2020 — Inspeção predial: diretrizes, conceitos, terminologia e procedimento. Define o método da inspeção e organiza as ações recomendadas em patamares de prioridade.",
      "Norma de Inspeção Predial do IBAPE (2025) — detalha a metodologia da NBR 16747: classificação das anomalias e falhas quanto à origem, recomendações em patamares de prioridade 1, 2 e 3, avaliação da manutenção e do uso e o conteúdo mínimo do laudo. Os níveis de inspeção (1, 2 e 3) vêm da versão de 2012 da norma do IBAPE e seguem úteis para descrever a complexidade do trabalho.",
      "ABNT NBR 5674 — Manutenção de edificações, referência para avaliar o plano de manutenção existente.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e da edificação",
        conteudo:
          "Solicitante e CPF/CNPJ, edificação inspecionada e responsável legal, data da vistoria, equipe e responsável técnico com formação, CREA/CAU e ART/RRT.",
      },
      {
        secao: "Introdução e objetivo",
        conteudo:
          "Para que serve o laudo e qual o escopo: avaliação das condições técnicas, de uso, operação e manutenção, com classificação das anomalias e recomendações priorizadas.",
      },
      {
        secao: "Metodologia",
        conteudo:
          "As etapas da norma do IBAPE (2025): anamnese e levantamento de documentos, análise dos documentos solicitados e disponibilizados, vistoria sistêmica, classificação das anomalias e falhas quanto à origem, recomendações em patamares de prioridade, avaliação da manutenção e avaliação do uso.",
      },
      {
        secao: "Nível de inspeção",
        conteudo:
          "O nível adotado (1, 2 ou 3) e a justificativa — complexidade da edificação, sistemas existentes e necessidade de equipe multidisciplinar. Registre também se o nível foi definido pelo contratante.",
      },
      {
        secao: "Patamares de prioridade",
        conteudo:
          "Os três patamares explicados antes de serem aplicados: prioridade 1 (perda de desempenho que compromete saúde, segurança, funcionamento ou vida útil), 2 (compromete parte da funcionalidade, sem prejuízo à operação) e 3 (ações que podem ser planejadas e programadas).",
      },
      {
        secao: "Caracterização da edificação",
        conteudo:
          "Tipo de uso, número de pavimentos, idade aproximada, sistemas inspecionados e a anamnese — o histórico de reformas, manutenções e ocorrências relatado pelo responsável.",
      },
      {
        secao: "Constatações documentais",
        conteudo:
          "O que a documentação revelou — ou deixou de revelar: plano de manutenção (NBR 5674), SPDA (NBR 5419), ART de manutenção. Distinga \"verificou-se que não há\" de \"não foi possível verificar\": são achados diferentes.",
      },
      {
        secao: "Quadro-resumo das anomalias",
        conteudo:
          "Uma tabela curta com todas as anomalias, o sistema afetado, a origem e a prioridade. É a primeira coisa que o síndico lê.",
      },
      {
        secao: "Fichas das anomalias",
        conteudo:
          "Uma ficha por anomalia: título, localização, constatação, diagnóstico, hipótese de causa, origem (endógena, exógena, funcional ou falha de uso, operação ou manutenção), recomendação, prioridade e fotos com legenda numerada.",
      },
      {
        secao: "Documentos solicitados e disponibilizados",
        conteudo:
          "O que foi pedido, o que foi entregue e a análise da documentação. A ausência de um documento também é achado da inspeção.",
      },
      {
        secao: "Avaliação da manutenção e do uso",
        conteudo:
          "Cada aspecto do programa de manutenção, da manutenibilidade e da conformidade com a NBR 5674 com \"atende\" ou \"não atende\", e o uso dos sistemas como regular ou irregular.",
      },
      {
        secao: "Plano de prioridades de intervenção",
        conteudo:
          "As anomalias ordenadas da prioridade 1 à 3, com o prazo recomendado de cada uma. Deve decorrer diretamente da prioridade atribuída nas fichas.",
      },
      {
        secao: "Conclusão",
        conteudo:
          "Síntese do estado da edificação, as anomalias que pedem atenção prioritária, o encaminhamento ao solicitante e a periodicidade recomendada para a próxima inspeção — sem contradizer as fichas.",
      },
      {
        secao: "Ressalvas e condições limitantes",
        conteudo:
          "Caráter visual e não destrutivo da inspeção, áreas não acessadas, documentação não disponibilizada. É o que protege quem assina.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo:
          "Local, data, nome, formação, registro no CREA/CAU e ART/RRT do responsável técnico.",
      },
    ],
    ficha: {
      titulo: "Armadura exposta em pilar",
      contexto: "Estrutura · garagem do subsolo, pilar P12",
      grau: "Prioridade 1",
      constatacao:
        "No pilar P12 da garagem do subsolo, foi observada armadura exposta e com corrosão, com desprendimento de concreto e cobrimento aparentemente reduzido.",
      diagnostico:
        "Desplacamento do concreto de cobrimento associado à corrosão da armadura: os produtos da corrosão ocupam volume maior que o aço original e rompem o concreto que o protegia.",
      causa:
        "Cobrimento insuficiente, que permitiu o ingresso de agentes agressivos até a armadura.",
      recomendacao:
        "Remover o concreto solto, limpar e tratar a armadura e recompor o cobrimento com sistema de reparo compatível. Medir a perda de seção da armadura e elaborar projeto de recuperação estrutural se houver redução significativa.",
      nota: "Redigida pelo Vistorin a partir da anotação de campo \"pilar da garagem com ferragem exposta e enferrujada, concreto soltando, cobrimento parece pequeno\". A prioridade é atribuída pelo engenheiro, nunca pela IA.",
    },
    errosComuns: [
      {
        erro: "Prioridade sem critério explicado",
        porque:
          "\"Prioridade 1\" sem a definição da norma é um adjetivo; com o critério apresentado antes, vira uma classificação fundamentada.",
      },
      {
        erro: "Conclusão que contradiz as fichas",
        porque:
          "Uma conclusão que fala em \"risco elevado\" quando as fichas dizem \"Prioridade 3\" é o primeiro ponto atacado numa contestação.",
      },
      {
        erro: "Texto com alternativas não resolvidas",
        porque:
          "\"Infiltração localizada ou generalizada\", \"possivelmente estrutural\": se o fato não foi apurado, registre como limitação ou apure — não escreva as duas hipóteses.",
      },
      {
        erro: "Não registrar o que não foi acessado",
        porque:
          "Cobertura sem acesso, unidade fechada, casa de máquinas trancada: o que não foi visto precisa constar nas ressalvas.",
      },
    ],
    faq: [
      {
        p: "Quem pode assinar um laudo de inspeção predial?",
        r: "Um profissional legalmente habilitado — engenheiro ou arquiteto — com a respectiva ART (CREA) ou RRT (CAU). Dependendo da complexidade da edificação e do nível de inspeção, pode ser necessária equipe com mais de uma especialidade.",
      },
      {
        p: "Ainda se usa grau de risco na inspeção predial?",
        r: "A versão de 2012 da norma do IBAPE classificava cada anomalia em grau de risco crítico, médio ou mínimo. A versão de 2025, alinhada à NBR 16747, organiza as recomendações em patamares de prioridade 1, 2 e 3, com o mesmo conteúdo: crítico corresponde à prioridade 1, médio à 2 e mínimo à 3.",
      },
      {
        p: "Com que frequência a inspeção predial deve ser feita?",
        r: "Depende da legislação municipal, quando houver, e do plano de manutenção da edificação. Verifique a lei da cidade onde o imóvel está.",
      },
      {
        p: "Qual a diferença entre inspeção predial e laudo de patologias?",
        r: "A inspeção predial avalia a edificação como um todo e prioriza as ações. O laudo de patologias aprofunda o diagnóstico de manifestações específicas — causas e solução de recuperação.",
      },
    ],
  },
  {
    slug: "vistoria-cautelar",
    tipoApp: "vistoria-cautelar",
    nomeCurto: "Vistoria Cautelar",
    h1: "Modelo de laudo de vistoria cautelar de vizinhança",
    tituloSeo: "Modelo de Laudo de Vistoria Cautelar de Vizinhança — estrutura completa",
    descricao:
      "Como estruturar um laudo de vistoria cautelar de vizinhança antes de uma obra: condições pré-existentes, fichas com fotos, ressalvas e o erro que mais compromete o documento. Para engenheiros e arquitetos.",
    intro: [
      "A vistoria cautelar registra o estado de conservação dos imóveis vizinhos ANTES do início de uma obra — escavação, fundação, demolição. Se depois surgir uma trinca e alguém disser que a obra causou, o laudo cautelar é a prova do que já existia.",
      "Ele protege as duas partes: a construtora, contra reclamações de danos pré-existentes, e o vizinho, que tem registrado o estado do seu imóvel. Abaixo está a estrutura completa, um exemplo de ficha e o erro mais grave que se comete nesse tipo de laudo.",
    ],
    quandoUsar: [
      "Antes de escavações, contenções e fundações próximas a imóveis vizinhos.",
      "Antes de demolições e de obras com uso de equipamentos que provoquem vibração.",
      "Em vias públicas e muros de divisa que possam ser afetados pela obra.",
      "Ao fim da obra, uma nova vistoria permite comparar o estado do imóvel com o registro inicial.",
    ],
    baseNormativa: [
      "A ABNT NBR 13752:2024 (Perícias de engenharia na construção civil) trata a vistoria cautelar de vizinhança como modalidade da vistoria de constatação (item 7.3.3.2): o objetivo é perpetuar a memória do estado dos imóveis na área de influência da obra. Como toda constatação, ela descreve o que existe e não determina causas, responsabilidades nem soluções.",
      "A Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025) detalha o trabalho: três níveis de vistoria, croqui dos imóveis em relação ao canteiro, estado de conservação e padrão construtivo na escala do estudo de Valores de Edificações do IBAPE/SP e o termo de autorização de acesso como anexo.",
      "O valor do laudo está na precisão do registro: localização exata de cada anomalia, fotos identificadas e data da vistoria.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e do imóvel",
        conteudo:
          "Solicitante (geralmente a construtora), endereço do imóvel vistoriado, data da vistoria, responsável técnico com formação, registro no CREA/CAU e ART/RRT.",
      },
      {
        secao: "Introdução e objetivo",
        conteudo:
          "Registrar, de forma técnica e imparcial, as condições pré-existentes do imóvel antes da obra, para resguardar todas as partes.",
      },
      {
        secao: "Metodologia",
        conteudo:
          "Inspeção visual das partes acessíveis, sem métodos destrutivos, com registro fotográfico das ocorrências.",
      },
      {
        secao: "Caracterização do imóvel e da obra",
        conteudo:
          "Relação do imóvel com a obra (vizinho lindeiro, imóvel do cliente, via pública), tipo de edificação, pavimentos, idade aproximada, descrição da obra que motiva a vistoria e distância estimada até ela.",
      },
      {
        secao: "Nível de vistoria e croqui",
        conteudo:
          "O nível adotado (1: externa; 2: externa e interna; 3: completa, com cobertura e entorno) e o croqui com o imóvel vistoriado e a obra no mesmo mapa.",
      },
      {
        secao: "Condições pré-existentes",
        conteudo:
          "Estado de conservação e padrão construtivo na escala do IBAPE/SP e a presença — ou não — de fissuras, infiltrações, indícios de recalque, oxidação e eflorescências. \"Não observado\" também é um registro.",
      },
      {
        secao: "Quadro-resumo das constatações",
        conteudo:
          "Lista das ocorrências registradas, com o sistema e, quando o responsável técnico julgar necessário sinalizar risco, o grau de risco.",
      },
      {
        secao: "Fichas das constatações",
        conteudo:
          "Uma ficha por ocorrência, com localização precisa (cômodo, parede, altura), descrição objetiva, dimensões quando medidas e fotos numeradas. É a parte que será comparada depois.",
      },
      {
        secao: "Conclusão",
        conteudo:
          "Registro de que o laudo documenta o estado pré-existente do imóvel e serve de referência para comparação posterior.",
      },
      {
        secao: "Ressalvas e condições limitantes",
        conteudo:
          "Áreas não acessadas (cobertura, cômodos fechados) e pessoas presentes durante a vistoria.",
      },
      {
        secao: "Encerramento, assinatura e anexos",
        conteudo:
          "Local, data, nome, formação, registro no CREA/CAU e ART/RRT; em anexo, o termo de autorização de acesso assinado pelo proprietário ou ocupante.",
      },
    ],
    ficha: {
      titulo: "Trinca vertical em muro de divisa",
      contexto: "Muro lateral direito, divisa com o terreno da obra",
      grau: "Médio",
      constatacao:
        "No muro lateral direito, de divisa com o terreno da obra, foi observada trinca vertical na região central e inclinação do muro em direção ao terreno vizinho.",
      nota: "Repare que a ficha descreve o fato — local, características, extensão — sem explicar a causa nem prescrever reparo, como a NBR 13752:2024 pede da vistoria de constatação. E não atribui nada à obra, que ainda não começou. O Vistorin redige assim por regra.",
    },
    errosComuns: [
      {
        erro: "Atribuir a anomalia à obra que ainda não começou",
        porque:
          "\"Trinca compatível com a escavação do lote vizinho\" num laudo cautelar inverte o propósito do documento — e pode ser usado contra o próprio cliente. Na cautelar, que é vistoria de constatação, nem se apura causa: registra-se o fato, com localização e características.",
      },
      {
        erro: "Localização vaga",
        porque:
          "\"Fissura na sala\" não permite comparar depois. \"Fissura vertical na parede oeste da sala, a 1,2 m do piso, junto ao batente da janela\" permite.",
      },
      {
        erro: "Fotos sem identificação",
        porque:
          "Cada foto precisa de número e legenda que a liguem à ficha. Sem isso, o registro fotográfico perde força como prova.",
      },
      {
        erro: "Omitir o que não foi vistoriado",
        porque:
          "Se a cobertura ou um cômodo não foram acessados, isso precisa constar. Senão, um dano futuro ali vira discussão sobre o que \"já existia\".",
      },
    ],
    faq: [
      {
        p: "Quem normalmente contrata a vistoria cautelar?",
        r: "Na maioria dos casos, a construtora ou o responsável pela obra, para documentar o estado dos imóveis vizinhos antes de começar. O vizinho também pode contratar a sua própria vistoria.",
      },
      {
        p: "A vistoria cautelar precisa de ART ou RRT?",
        r: "Sim. Como todo laudo técnico, deve ser assinada por profissional habilitado, com ART (CREA) ou RRT (CAU).",
      },
      {
        p: "Preciso fazer uma nova vistoria ao fim da obra?",
        r: "É a prática recomendada: a vistoria final, comparada com a cautelar, mostra objetivamente se surgiram danos novos durante a obra.",
      },
      {
        p: "O laudo cautelar deve dizer a causa das trincas encontradas?",
        r: "Não. Pela ABNT NBR 13752:2024, a vistoria cautelar é uma modalidade da vistoria de constatação: registra o estado pré-existente, sem determinar causas, responsabilidades ou soluções. Atribuir causa — sobretudo à obra que motiva a vistoria, que ainda não aconteceu — inverte o propósito do documento.",
      },
    ],
  },
  {
    slug: "laudo-de-constatacao",
    tipoApp: "laudo-constatacao",
    nomeCurto: "Laudo de Constatação",
    h1: "Modelo de laudo de constatação",
    tituloSeo: "Modelo de Laudo de Constatação — estrutura e exemplo",
    descricao:
      "Estrutura completa de um laudo de constatação de engenharia: o que registrar, como descrever as ocorrências, exemplo de ficha e diferenças para o laudo de patologias. Para engenheiros e arquitetos.",
    intro: [
      "O laudo de constatação registra tecnicamente as condições de um imóvel ou elemento construtivo em uma data. É o documento que comprova \"como estava\" — numa entrega, num sinistro, antes de uma reforma ou numa disputa entre partes.",
      "Ao contrário do laudo de patologias, o foco é o registro fiel do que foi observado: a constatação não investiga causas nem prescreve soluções. Abaixo está a estrutura completa e um exemplo de ficha.",
    ],
    quandoUsar: [
      "Registro do estado de um imóvel na compra (para locação e entrega de obra, use os modelos específicos).",
      "Documentação de danos após um sinistro (infiltração, incêndio, impacto).",
      "Prova técnica em disputas entre vizinhos, condôminos, inquilinos e proprietários.",
      "Registro prévio antes de uma reforma que possa ser questionada.",
    ],
    baseNormativa: [
      "A ABNT NBR 13752:2024 define a vistoria de constatação (item 6.4.1): descrição minuciosa dos fatos e do estado do objeto — tipologia, conservação, anomalias, manifestações patológicas —, sem determinação de causas, responsabilidades e soluções.",
      "O laudo deve conter, no mínimo, a identificação do solicitante e do objeto, o objetivo e a finalidade, as ressalvas e condições limitantes, a data da vistoria, a descrição técnica das constatações, o relatório fotográfico e a identificação do profissional responsável (item 7.3.3.1.2).",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e do imóvel",
        conteudo:
          "Solicitante, endereço, data da vistoria, responsável técnico com formação, registro no CREA/CAU e ART/RRT.",
      },
      {
        secao: "Introdução e objetivo",
        conteudo:
          "Qual a finalidade do registro — entrega, sinistro, disputa — e o que foi solicitado constatar.",
      },
      {
        secao: "Metodologia",
        conteudo:
          "Inspeção visual das partes acessíveis e, quando houver, registro fotográfico e instrumentos utilizados.",
      },
      {
        secao: "Caracterização",
        conteudo: "Descrição do imóvel ou do elemento construtivo objeto da constatação.",
      },
      {
        secao: "Quadro-resumo e fichas das constatações",
        conteudo:
          "Uma ficha por ocorrência: localização, descrição objetiva, dimensões quando medidas, fotos numeradas e, se o responsável técnico julgar necessário sinalizar risco, o grau de risco.",
      },
      {
        secao: "Conclusão",
        conteudo: "Síntese do que foi constatado, sem extrapolar o que os registros sustentam.",
      },
      {
        secao: "Ressalvas e condições limitantes",
        conteudo: "O que não pôde ser examinado e por quê.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, formação, registro no CREA/CAU e ART/RRT.",
      },
    ],
    ficha: {
      titulo: "Mancha de umidade com bolor no teto",
      contexto: "Banheiro social, teto sobre o box",
      grau: "Mínimo",
      constatacao:
        "Foi observada mancha de umidade com bolor no teto do banheiro social, situada sobre o box. Acima do local encontra-se a suíte do próprio imóvel.",
      nota: "Redigida pelo Vistorin a partir da anotação \"mancha de umidade com bolor no teto do banheiro social, em cima do box\". Quando faltou informação — a extensão da mancha, se a umidade estava ativa —, a IA perguntou em vez de supor.",
    },
    errosComuns: [
      {
        erro: "Diagnosticar além do que foi constatado",
        porque:
          "A NBR 13752:2024 exclui da constatação a determinação de causas, responsabilidades e soluções. Se a causa importa, o trabalho é outro: uma vistoria de análise de causalidade, como o laudo de patologias.",
      },
      {
        erro: "Descrição subjetiva",
        porque:
          "\"Grande\", \"grave\", \"péssimo estado\" não são registros técnicos. Prefira localização, dimensão e característica observável.",
      },
      {
        erro: "Data e contexto ausentes",
        porque:
          "A força de uma constatação está em fixar \"como estava em tal data\". Sem data clara, o documento perde a função.",
      },
    ],
    faq: [
      {
        p: "Qual a diferença entre laudo de constatação e laudo de patologias?",
        r: "A constatação registra o estado em uma data. O laudo de patologias aprofunda o diagnóstico — investiga causas e prescreve a recuperação.",
      },
      {
        p: "Laudo de constatação e parecer técnico são a mesma coisa?",
        r: "Não. O laudo registra e fundamenta tecnicamente o que foi examinado; o parecer técnico é uma opinião técnica sobre uma questão específica, que pode se apoiar em laudos e documentos.",
      },
      {
        p: "O laudo de constatação precisa de ART ou RRT?",
        r: "Sim. Deve ser assinado por profissional habilitado, com ART (CREA) ou RRT (CAU).",
      },
    ],
  },
  {
    // Slug mantido (já indexado): "vistoria de entrega de imóvel" é, na busca,
    // sobretudo a entrega de unidade nova. A locação tem página própria.
    slug: "vistoria-de-entrega-de-imovel",
    tipoApp: "entrega-obra",
    nomeCurto: "Entrega de Obra",
    h1: "Modelo de laudo de vistoria de entrega de imóvel novo",
    tituloSeo: "Modelo de Laudo de Vistoria de Entrega de Imóvel Novo — NBR 13752",
    descricao:
      "Estrutura do laudo de vistoria de entrega e recebimento de imóvel novo ou obra, conforme a ABNT NBR 13752:2024: testes de funcionamento, análise documental, não conformidades com fotos e os erros mais comuns. Para engenheiros e arquitetos.",
    intro: [
      "O laudo de vistoria de entrega registra as condições de uma unidade ou obra no momento em que ela é entregue — na entrega das chaves de um apartamento novo, no recebimento das áreas comuns pelo condomínio ou na conclusão de uma obra contratada. É o documento que fixa o que foi recebido e o que ficou pendente.",
      "A ABNT NBR 13752:2024 trata dessa vistoria no item 7.3.3.6: constatação de fatos com verificação do atendimento a requisitos e padrões — projeto, memorial, manual, normas. Para a entrada e a saída de inquilino, veja o modelo de vistoria de locação.",
    ],
    quandoUsar: [
      "Entrega das chaves de unidade nova pela construtora ao adquirente.",
      "Recebimento das áreas comuns pelo condomínio.",
      "Conclusão de obra ou reforma contratada, antes do aceite.",
      "Registro de pendências a corrigir dentro dos prazos de garantia.",
    ],
    baseNormativa: [
      "A ABNT NBR 13752:2024 (item 7.3.3.6) orienta a vistoria de entrega e recebimento de obra: inspeção sensorial dos sistemas aparentes e acessíveis, testes de simples funcionamento das instalações, análise de documentos como projetos, memorial descritivo e o manual de uso, operação e manutenção, e caracterização de cada não conformidade com localização e extensão. Indicar a solução de reparo não é atribuição do perito nesse trabalho.",
      "Os prazos de garantia recomendados por sistema estão na ABNT NBR 17170:2022, e o desempenho esperado na ABNT NBR 15575. O conteúdo do manual de uso, operação e manutenção é estabelecido pela ABNT NBR 14037.",
    ],
    estrutura: [
      {
        secao: "Identificação",
        conteudo:
          "Solicitante, unidade ou obra vistoriada, data da vistoria e responsável técnico com formação, registro no CREA/CAU e ART/RRT.",
      },
      {
        secao: "Introdução, objetivo e metodologia",
        conteudo:
          "Constatação para verificar o atendimento a requisitos e padrões: inspeção sensorial dos sistemas aparentes e acessíveis, análise documental e testes de simples funcionamento.",
      },
      {
        secao: "Caracterização",
        conteudo:
          "Objeto da entrega, construtora, unidade, área, testes realizados e não realizados, entrega do manual de uso, chaves e leituras dos medidores.",
      },
      {
        secao: "Documentos considerados",
        conteudo:
          "Projetos, memorial descritivo, contrato, manual de uso, operação e manutenção e demais documentos analisados.",
      },
      {
        secao: "Constatações documentais",
        conteudo: "Ausências apuradas — por exemplo, o manual de uso não entregue.",
      },
      {
        secao: "Quadro-resumo e fichas das constatações",
        conteudo:
          "Uma ficha por anomalia, falha ou não conformidade, com localização, extensão e fotos numeradas — sem indicar a solução de reparo.",
      },
      {
        secao: "Conclusão",
        conteudo: "Síntese do que foi constatado na data da vistoria.",
      },
      {
        secao: "Ressalvas e condições limitantes",
        conteudo:
          "Áreas não acessadas, instalações não testadas e o limite dos testes de simples funcionamento, que não equivalem a ensaio de desempenho nem a comissionamento.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, formação, registro no CREA/CAU e ART/RRT.",
      },
    ],
    ficha: {
      titulo: "Porcelanatos trincados na cozinha",
      contexto: "Revestimentos · cozinha, junto à pia",
      constatacao:
        "Foram observadas três peças de porcelanato trincadas no piso da cozinha, nas proximidades da pia, com emissão de som oco à percussão.",
      nota: "Redigida pelo Vistorin a partir da anotação de campo \"piso da cozinha com 3 peças de porcelanato trincadas perto da pia, som oco quando bate\". A ficha caracteriza a não conformidade e não prescreve o reparo, como pede a NBR 13752 para a entrega de obra.",
    },
    errosComuns: [
      {
        erro: "Confundir \"não testado\" com \"funcionando\"",
        porque:
          "Se o chuveiro não foi ligado, o laudo deve dizer que não foi testado. Afirmar que funciona sem testar transfere uma responsabilidade que não é sua.",
      },
      {
        erro: "Prescrever o reparo",
        porque:
          "Na entrega de obra, a NBR 13752:2024 (7.3.3.6.4) diz que indicar a solução técnica de reparação não é atribuição do perito. O laudo caracteriza a não conformidade; o reparo é de quem executou a obra.",
      },
      {
        erro: "Ignorar os documentos",
        porque:
          "Sem memorial, projeto e manual não há com o que comparar, e a vistoria vira só registro de estado. Registre o que foi analisado — e o que não foi entregue.",
      },
      {
        erro: "Fotos genéricas do ambiente",
        porque:
          "Uma foto da sala inteira não mostra a falha no rejunte. Registre a visão geral e o detalhe de cada ocorrência, com legenda.",
      },
    ],
    faq: [
      {
        p: "Vistoria de entrega de imóvel novo precisa ser feita por engenheiro?",
        r: "Para ter valor técnico — numa reclamação à construtora ou em juízo —, o laudo deve ser assinado por engenheiro ou arquiteto habilitado, com ART (CREA) ou RRT (CAU).",
      },
      {
        p: "O laudo deve dizer como corrigir cada problema?",
        r: "Não. Pela ABNT NBR 13752:2024, na vistoria de entrega e recebimento de obra o perito caracteriza anomalias, falhas e não conformidades, mas indicar a solução técnica de reparação não é sua atribuição.",
      },
      {
        p: "E os problemas que aparecerem depois da entrega?",
        r: "Os prazos de garantia recomendados por sistema estão na ABNT NBR 17170:2022, além do que dispõem o contrato, o manual e a legislação. O laudo de entrega fixa o estado na data do recebimento e ajuda a separar o que já existia do que surgiu depois.",
      },
    ],
  },
  {
    slug: "vistoria-de-locacao",
    tipoApp: "vistoria-locacao",
    nomeCurto: "Vistoria de Locação",
    h1: "Modelo de laudo de vistoria de imóvel para locação",
    tituloSeo: "Modelo de Laudo de Vistoria de Locação — entrada e saída do inquilino",
    descricao:
      "Como estruturar o laudo de vistoria de entrada e saída de imóvel alugado: ambiente por ambiente, medidores, chaves, ciência das partes e a comparação prevista na Lei do Inquilinato. Para engenheiros e arquitetos.",
    intro: [
      "A vistoria de locação registra o estado do imóvel no início e no fim do contrato. É o documento que responde, meses ou anos depois, à pergunta \"isso já estava assim?\".",
      "A vistoria de entrada descreve o imóvel que o inquilino recebe; a de saída, o que ele devolve. A comparação entre as duas é o que permite resolver a devolução sem disputa. Abaixo está a estrutura completa, um exemplo de ficha e os erros que mais geram conflito.",
    ],
    quandoUsar: [
      "Entrada: antes da entrega das chaves ao inquilino.",
      "Saída: na devolução do imóvel, com a vistoria de entrada como referência.",
      "Troca de inquilino ou renovação com mudança relevante no imóvel.",
      "Imóveis mobiliados, com o registro dos itens entregues.",
    ],
    baseNormativa: [
      "Lei do Inquilinato (Lei nº 8.245/1991): o locador deve fornecer, se o locatário pedir, descrição minuciosa do estado do imóvel na entrega, com referência aos defeitos existentes (art. 22, V); o locatário deve restituí-lo no estado em que o recebeu, salvo as deteriorações do uso normal (art. 23, III).",
      "Feito por engenheiro ou arquiteto, o laudo é uma vistoria de constatação na acepção da ABNT NBR 13752:2024 (6.4.1): descreve o estado do imóvel, sem determinar causas nem responsabilidades. Separar desgaste natural de dano é questão entre as partes, à luz da comparação entre entrada e saída.",
    ],
    estrutura: [
      {
        secao: "Identificação",
        conteudo:
          "Solicitante, imóvel, locador, locatário e imobiliária, data da vistoria e responsável técnico com formação, registro e ART/RRT.",
      },
      {
        secao: "Introdução, objetivo e metodologia",
        conteudo:
          "A finalidade (entrada ou saída), a referência à Lei do Inquilinato e como a vistoria foi feita.",
      },
      {
        secao: "Caracterização",
        conteudo:
          "Tipo de imóvel, área, mobília, chaves e controles entregues e as leituras de água, energia e gás. Na saída, a vistoria de entrada de referência.",
      },
      {
        secao: "Constatações por ambiente",
        conteudo:
          "Uma ficha por ambiente — sala, cozinha, banheiros, quartos, áreas externas —, com piso, paredes, teto, esquadrias, instalações e fotos numeradas. É a parte que será comparada na saída.",
      },
      {
        secao: "Conclusão",
        conteudo: "Síntese do estado do imóvel na data da vistoria, sem qualificar desgaste ou dano.",
      },
      {
        secao: "Ressalvas e condições limitantes",
        conteudo:
          "Ambientes não acessados, instalações não testadas e o limite dos testes de simples funcionamento.",
      },
      {
        secao: "Assinatura e ciência das partes",
        conteudo:
          "Assinatura do responsável técnico, com formação, registro e ART/RRT, e espaço para a ciência de locador e locatário.",
      },
    ],
    ficha: {
      titulo: "Sala de estar",
      contexto: "Ambiente · sala de estar",
      constatacao:
        "Piso em porcelanato bege, sem trincas ou peças soltas. Paredes com pintura branca e marcas pontuais de contato na parede oeste, junto ao sofá. Teto sem manchas. Janela de alumínio com abertura e fechamento normais; uma das quatro tomadas sem funcionamento no teste.",
      nota: "Uma ficha por ambiente, com o que está em ordem e o que não está. Na saída, a mesma estrutura permite comparar item a item — e a ficha não diz se a marca é desgaste ou dano: isso é das partes.",
    },
    errosComuns: [
      {
        erro: "Escrever \"bom estado\" sem detalhar",
        porque:
          "Na devolução, \"bom estado\" na entrada não prova nada sobre um risco no piso da sala. Cada ambiente precisa de descrição e foto.",
      },
      {
        erro: "Registrar só o que está ruim",
        porque:
          "Se a vistoria de entrada lista apenas defeitos, um piso em bom estado não fica provado. Descreva cada ambiente inteiro e fotografe também o que está em ordem.",
      },
      {
        erro: "Esquecer medidores e chaves",
        porque:
          "Leituras de água, energia e gás e a relação de chaves e controles encerram discussões sobre consumo e acesso que nada têm de técnicas.",
      },
      {
        erro: "Chamar de \"mau uso\"",
        porque:
          "Qualificar uma marca como mau uso ou desgaste natural é atribuir causa e responsabilidade. A vistoria descreve; a comparação entre entrada e saída é que fundamenta a discussão entre as partes.",
      },
    ],
    faq: [
      {
        p: "Vistoria de locação precisa ser feita por engenheiro?",
        r: "A lei não exige profissional habilitado para a descrição do estado do imóvel. Mas um laudo assinado por engenheiro ou arquiteto, com ART ou RRT, tem peso técnico muito maior numa disputa.",
      },
      {
        p: "Qual a diferença entre desgaste natural e dano?",
        r: "Desgaste natural é a deterioração esperada pelo uso normal ao longo do tempo, como pintura envelhecida; dano é o que vai além disso. O laudo não faz essa qualificação: ele descreve, e a comparação entre as vistorias de entrada e de saída fundamenta a discussão.",
      },
      {
        p: "A mesma estrutura serve para a entrada e para a saída?",
        r: "Sim, e é o ideal: a de saída segue os mesmos ambientes da de entrada e indica qual laudo de entrada usou como referência.",
      },
    ],
  },
  {
    slug: "laudo-de-patologias",
    tipoApp: "laudo-patologias",
    nomeCurto: "Laudo de Patologias",
    h1: "Modelo de laudo de patologias na construção civil",
    tituloSeo: "Modelo de Laudo de Patologias — diagnóstico, causa e recuperação",
    descricao:
      "Estrutura completa de um laudo de patologias da construção: caracterização, ensaios, fichas com diagnóstico, causa provável e recuperação, com um exemplo redigido. Para engenheiros e arquitetos.",
    intro: [
      "O laudo de patologias investiga manifestações patológicas específicas — fissuras, infiltrações, desplacamentos, corrosão de armaduras — para responder três perguntas: o que está acontecendo, por que está acontecendo e como corrigir.",
      "É mais profundo que um laudo de constatação, que registra o estado em uma data, e mais focado que uma inspeção predial, que avalia a edificação inteira. Abaixo está a estrutura completa, um exemplo de ficha com diagnóstico e causa provável e os erros que mais enfraquecem esse tipo de laudo.",
    ],
    quandoUsar: [
      "Investigação de fissuras, trincas, infiltrações ou desplacamentos com origem desconhecida.",
      "Subsídio para projeto de recuperação ou reforço de um elemento construtivo.",
      "Discussões sobre vícios construtivos entre proprietário, condomínio e construtora.",
      "Aprofundamento de anomalias apontadas numa inspeção predial.",
    ],
    baseNormativa: [
      "Na ABNT NBR 13752:2024, o laudo de patologias corresponde à vistoria de análise de causalidade (itens 6.4.3 e 7.3.3.4): apura o nexo causal por método investigativo fundamentado, descreve os mecanismos que explicam as ocorrências e pode indicar os reparos necessários.",
      "As normas de referência dependem do elemento afetado: ABNT NBR 6118 para estruturas de concreto (durabilidade e cobrimento das armaduras), ABNT NBR 9575 para impermeabilização e ABNT NBR 15575 para o desempenho dos sistemas. O laudo deve citar só as que de fato fundamentam a análise.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e da edificação",
        conteudo:
          "Solicitante, endereço, data da vistoria, responsável técnico com formação, registro no CREA/CAU e ART/RRT.",
      },
      {
        secao: "Introdução, objetivo e metodologia",
        conteudo:
          "O que motivou a investigação e como foi feita: inspeção visual detalhada e os ensaios e instrumentos utilizados — percussão, fissurômetro, medidor de umidade, termografia, fenolftaleína, pacômetro, esclerometria.",
      },
      {
        secao: "Caracterização, anamnese e ensaios",
        conteudo:
          "Tipo de edificação, elementos afetados e manifestações identificadas; a anamnese, com o histórico relatado; os documentos considerados; e os resultados dos ensaios realizados.",
      },
      {
        secao: "Classificação das ocorrências",
        conteudo:
          "Cada ocorrência classificada quanto à origem (anomalia endógena, exógena ou funcional; falha de uso, operação ou manutenção; caso fortuito; força maior) e à natureza (vício aparente, oculto ou de informação técnica, defeito, avaria, deterioração, decrepitude...), como exige a NBR 13752:2024 (7.3.3.4.5).",
      },
      {
        secao: "Quadro-resumo das manifestações",
        conteudo: "Tabela com cada manifestação, o sistema afetado e o grau de risco.",
      },
      {
        secao: "Fichas das manifestações",
        conteudo:
          "Uma ficha por manifestação: constatação, diagnóstico (o mecanismo que produz o sintoma), causa provável, classificação de origem e natureza, recomendação de recuperação, grau de risco e fotos numeradas.",
      },
      {
        secao: "Plano de prioridades de intervenção",
        conteudo:
          "As intervenções ordenadas pela criticidade, com prazo recomendado — o que isolar já e o que pode ser programado.",
      },
      {
        secao: "Conclusão",
        conteudo:
          "Síntese do quadro patológico, das causas apuradas e das intervenções prioritárias, coerente com as fichas.",
      },
      {
        secao: "Ressalvas e condições limitantes",
        conteudo:
          "Ensaios não realizados, áreas não acessadas e causas que dependem de investigação complementar.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, formação, registro no CREA/CAU e ART/RRT.",
      },
    ],
    ficha: {
      titulo: "Descolamento de placas cerâmicas na fachada",
      contexto: "Revestimentos · fachada norte, 3º andar",
      grau: "Crítico",
      constatacao:
        "Na fachada norte, no 3º andar, observou-se descolamento de placas cerâmicas, com queda prévia de algumas peças e ausência de rejuntamento em vários pontos. A percussão indicou som cavo em toda a faixa inspecionada.",
      diagnostico:
        "Desplacamento do revestimento cerâmico de fachada, decorrente da perda de aderência entre as placas cerâmicas e sua camada de assentamento. O som cavo evidencia a existência de vazios ou de regiões sem aderência no sistema de revestimento.",
      causa:
        "Deficiência de aderência do revestimento, associada à degradação ou ausência do rejuntamento em diversos pontos, condição que favorece o ingresso de água e a perda progressiva de aderência das placas.",
      recomendacao:
        "Isolar a área sujeita à queda de placas e remover as peças soltas ou com som cavo, incluindo a recomposição das camadas de assentamento comprometidas. Reassentar o revestimento cerâmico e executar o rejuntamento integral das juntas.",
      nota: "Redigida pelo Vistorin (plano Perito, com causa provável) a partir da anotação \"fachada com cerâmica descolando em placas no 3o andar, já caíram algumas peças, junta sem rejunte em vários pontos, percussão com som cavo em toda a faixa\". O grau crítico — queda de peças sobre quem passa — é do engenheiro, não da IA.",
    },
    errosComuns: [
      {
        erro: "Diagnóstico que repete o sintoma",
        porque:
          "\"Fissura causada por fissuração\" não diagnostica nada. O diagnóstico explica o mecanismo: o que gera a tensão, a umidade ou a perda de aderência que produz o sintoma.",
      },
      {
        erro: "Causa afirmada sem ensaio",
        porque:
          "\"Carbonatação do concreto\" sem o ensaio de fenolftaleína é hipótese. Registre como causa provável e indique o ensaio que a confirmaria.",
      },
      {
        erro: "Recomendação genérica",
        porque:
          "\"Recuperar o elemento\" não orienta ninguém. A recomendação diz o que remover, o que tratar e com que sistema recompor — ou que um projeto de recuperação é necessário.",
      },
      {
        erro: "Normas citadas por enfeite",
        porque:
          "Uma lista de dez NBRs que não aparecem na análise enfraquece o laudo. Cite as normas que de fato sustentam o diagnóstico ou a recomendação.",
      },
    ],
    faq: [
      {
        p: "Qual a diferença entre laudo de patologias e inspeção predial?",
        r: "A inspeção predial avalia a edificação como um todo e prioriza as ações de manutenção. O laudo de patologias investiga manifestações específicas a fundo: mecanismo, causa e solução de recuperação.",
      },
      {
        p: "Quais ensaios são necessários num laudo de patologias?",
        r: "Depende da manifestação. Percussão para revestimentos, fissurômetro para monitorar trincas, medidor de umidade e termografia para infiltrações, fenolftaleína e pacômetro para estruturas de concreto. O laudo registra os que foram feitos e, nas ressalvas, os que não foram.",
      },
      {
        p: "O laudo de patologias precisa de ART ou RRT?",
        r: "Sim. Deve ser assinado por profissional habilitado, com ART (CREA) ou RRT (CAU).",
      },
      {
        p: "A IA do Vistorin define a causa da patologia?",
        r: "Ela sugere uma causa provável a partir da sua anotação e das fotos (plano Perito), e pergunta o que falta em vez de supor. Você revisa e decide o texto final; o grau de risco é sempre atribuído por você.",
      },
    ],
  },
  {
    slug: "relatorio-fotografico",
    tipoApp: "relatorio-fotografico",
    nomeCurto: "Relatório Fotográfico",
    h1: "Modelo de relatório fotográfico de engenharia",
    tituloSeo: "Modelo de Relatório Fotográfico de Obra e Vistoria — estrutura e exemplo",
    descricao:
      "Como montar um relatório fotográfico técnico de obra ou vistoria: finalidade, abrangência, fichas com fotos legendadas e comentário técnico. Exemplo redigido. Para engenheiros e arquitetos.",
    intro: [
      "O relatório fotográfico registra visualmente, e de forma técnica, as condições de uma obra, edificação ou situação em uma data. É o documento do acompanhamento mensal ao cliente, da medição de etapa, do registro antes de uma intervenção.",
      "O que o separa de uma pasta de fotos é a organização: cada imagem numerada, com legenda que diz o que mostra e onde, e um comentário técnico quando há algo a apontar. Abaixo está a estrutura completa e um exemplo de ficha redigida.",
    ],
    quandoUsar: [
      "Acompanhamento periódico de obra para o cliente ou investidor.",
      "Registro de etapa concluída — fundação, estrutura, alvenaria, cobertura, acabamento.",
      "Documentação do estado de um local antes de uma intervenção.",
      "Complemento visual de outros laudos e pareceres.",
    ],
    baseNormativa: [
      "Não existe norma ABNT para o relatório fotográfico como documento autônomo; na ABNT NBR 13752:2024 ele é parte obrigatória dos laudos de vistoria. O valor do documento está na identificação de cada imagem — número, local, data — e na objetividade da descrição.",
      "O relatório registra; não diagnostica nem prescreve. Quando o que foi fotografado pede diagnóstico e correção, o documento adequado é um laudo de patologias ou uma inspeção predial.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e do local",
        conteudo:
          "Solicitante, endereço da obra ou do imóvel, data do registro, responsável técnico com formação, registro no CREA/CAU e ART/RRT.",
      },
      {
        secao: "Introdução, objetivo e metodologia",
        conteudo:
          "Finalidade do relatório e como o registro foi feito: inspeção visual e fotográfica sistemática, com legenda técnica de cada imagem.",
      },
      {
        secao: "Caracterização",
        conteudo:
          "Finalidade, etapa da obra quando houver e abrangência do registro — área interna, externa, fachada, cobertura, infraestrutura, detalhes construtivos.",
      },
      {
        secao: "Quadro-resumo",
        conteudo: "Tabela com os itens registrados e o sistema de cada um — o índice do relatório.",
      },
      {
        secao: "Fichas do registro",
        conteudo:
          "Uma ficha por item registrado: título, local, descrição técnica e as fotos numeradas, com legenda e a data e a hora em que cada uma foi tirada — lidas do arquivo da câmera, quando ele traz essa informação, ou informadas por você.",
      },
      {
        secao: "Conclusão",
        conteudo: "Síntese do que foi registrado na data.",
      },
      {
        secao: "Ressalvas e condições limitantes",
        conteudo: "Áreas não acessadas e o caráter visual do registro.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, formação, registro no CREA/CAU e ART/RRT.",
      },
    ],
    ficha: {
      titulo: "Ninhos de concretagem na viga V5",
      contexto: "Estrutura · pavimento térreo, face inferior da viga V5",
      grau: "Médio",
      constatacao:
        "No pavimento térreo, a concretagem da laje encontra-se concluída, com o escoramento mantido. Observam-se ninhos de concretagem na face inferior da viga V5.",
      nota: "Redigida pelo Vistorin a partir da anotação \"concretagem da laje do térreo concluída, escoramento ainda no lugar, ninhos de concretagem na face inferior da viga V5\". Antes de fechar o texto, a IA perguntou a extensão e a profundidade dos ninhos e se havia armadura exposta.",
    },
    errosComuns: [
      {
        erro: "Fotos sem legenda",
        porque:
          "Uma foto sem número, local e descrição não serve como registro: ninguém sabe dizer depois de onde ela é.",
      },
      {
        erro: "Legenda que descreve a foto, não o fato",
        porque:
          "\"Foto da viga\" não diz nada. \"Ninhos de concretagem na face inferior da viga V5, pavimento térreo\" é registro.",
      },
      {
        erro: "Comentário técnico ausente onde há problema",
        porque:
          "Se a foto mostra uma não conformidade, a descrição precisa apontá-la — local, característica, extensão. Fotografar e calar transfere a responsabilidade para quem assina.",
      },
    ],
    faq: [
      {
        p: "Relatório fotográfico precisa de ART ou RRT?",
        r: "Quando é um serviço técnico prestado por engenheiro ou arquiteto, sim: a ART (CREA) ou o RRT (CAU) registra a responsabilidade pelo documento.",
      },
      {
        p: "Quantas fotos deve ter um relatório fotográfico?",
        r: "Não há número mínimo. Cada item relevante precisa de pelo menos uma foto de contexto e uma de detalhe, todas numeradas e legendadas.",
      },
      {
        p: "O Vistorin legenda as fotos automaticamente?",
        r: "Sim: no Perito, no laudo avulso e no teste grátis, a assistência sugere a legenda técnica de cada foto. Você revisa e ajusta antes de emitir.",
      },
    ],
  },
  {
    slug: "laudo-pericial",
    tipoApp: "laudo-pericial",
    nomeCurto: "Laudo Pericial",
    exemplo: "/exemplo/laudo-pericial",
    h1: "Modelo de laudo pericial de engenharia",
    tituloSeo: "Modelo de Laudo Pericial de Engenharia — NBR 13752 e CPC, art. 473",
    descricao:
      "Estrutura de um laudo pericial de engenharia conforme a ABNT NBR 13752:2024 e o art. 473 do CPC: capítulos, nexo causal, quesitos respondidos e anexos, com exemplo de ficha e um laudo de exemplo. Para engenheiros e arquitetos peritos.",
    intro: [
      "O laudo pericial é o documento em que o perito apresenta o desenvolvimento, a análise e a conclusão de uma perícia: o que foi examinado, com que método, quais ocorrências foram constatadas, qual a relação de causa e efeito entre elas e as respostas a cada quesito formulado.",
      "Serve à perícia judicial, à arbitral e à extrajudicial — a contratada para instruir uma negociação, uma notificação ou uma futura ação. Abaixo está a estrutura completa, um exemplo de ficha de ocorrência, os erros que mais enfraquecem o laudo e um laudo de exemplo com dados fictícios.",
    ],
    quandoUsar: [
      "Perícia judicial, quando o profissional é nomeado perito do juízo.",
      "Perícia em arbitragem, para a câmara e as partes.",
      "Perícia extrajudicial: danos de vizinhança, infiltrações entre unidades, vícios construtivos, sinistros — para instruir acordo, notificação ou ação.",
      "Laudo já escrito no Word que precisa sair com identificação, fotos numeradas, quesitos e anexos organizados: o texto é importado e separado em capítulos.",
    ],
    baseNormativa: [
      "A ABNT NBR 13752:2024 (Perícias de engenharia na construção civil) define o conteúdo mínimo do laudo de vistoria de análise de causalidade (item 7.3.3.4.8): identificação do solicitante e do objeto, objetivo e finalidade, pressupostos e ressalvas, datas e procedimentos das vistorias, documentos considerados, descrição das ocorrências, análise do nexo causal, classificação das ocorrências quanto à origem e à natureza, relatório fotográfico, conclusão, local e data, assinatura e relação de anexos. Quando houver quesitos, eles são transcritos e respondidos no laudo (item 5-g); havendo mais de uma hipótese, todas são apresentadas com a sua fundamentação (5-f).",
      "O Código de Processo Civil (Lei 13.105/2015, art. 473) exige a exposição do objeto, a análise técnica, a indicação do método — com a demonstração de que é aceito na área — e a resposta conclusiva a cada quesito, e permite instruir o laudo com planilhas, mapas, plantas e fotografias (§ 3º).",
      "A Norma Básica para Perícias de Engenharia do IBAPE/SP (2015) recomenda a estrutura solicitante, objetivo, objeto, histórico, constatações, análises e fundamentações, respostas aos quesitos, conclusões e encerramento.",
      "A perícia é atribuição de profissional habilitado e registrado no CREA ou no CAU (NBR 13752:2024, item 4), com ART (Resolução CONFEA 1.137/2023) ou RRT (Resolução CAU/BR 91/2014).",
    ],
    estrutura: [
      {
        secao: "Identificação",
        conteudo:
          "Solicitante, local e descrição do objeto, atuação (perito do juízo, em arbitragem ou contratado), finalidade, número do processo, juízo e partes, datas dos eventos e da vistoria, responsável técnico com formação, registro no CREA/CAU e ART/RRT. Seguida do sumário.",
      },
      {
        secao: "Objeto, objetivo e finalidade",
        conteudo: "O que foi periciado, o que se quer esclarecer e para que serve o laudo.",
      },
      {
        secao: "Pressupostos, ressalvas e condições limitantes",
        conteudo:
          "Premissas adotadas e limites do trabalho: o que não pôde ser verificado, informações recebidas de terceiros, elementos já removidos ou reparados.",
      },
      {
        secao: "Vistorias e diligências",
        conteudo:
          "Data de cada vistoria, quem esteve presente e o que foi feito. Na perícia judicial, a comunicação prévia aos assistentes técnicos (CPC, art. 466, § 2º).",
      },
      {
        secao: "Documentos considerados e histórico",
        conteudo:
          "Projetos, contratos, notas fiscais, registros e fotos analisados, com a fonte; e a anamnese — a cronologia dos fatos, com as datas.",
      },
      {
        secao: "Metodologia investigativa",
        conteudo:
          "Inspeção, medições, prospecções, ensaios e análise documental, com a justificativa do método (CPC, art. 473, III).",
      },
      {
        secao: "Descrição das ocorrências",
        conteudo:
          "Uma ficha por ocorrência: constatação, diagnóstico, causa provável, classificação quanto à origem e à natureza (NBR 13752:2024, 7.3.3.4.5) e fotos numeradas.",
      },
      {
        secao: "Análise do nexo causal",
        conteudo:
          "Os mecanismos que explicam as ocorrências, suas origens e agentes causadores, com todas as hipóteses consideradas e por que cada uma foi aceita ou descartada.",
      },
      {
        secao: "Consequências, responsabilidades técnicas e reparos (opcionais)",
        conteudo:
          "A critério do perito (NBR 13752:2024, 7.3.3.4.7): consequências, responsabilidades técnicas pela origem e natureza das ocorrências e reparos com estimativa de custos, separados pela natureza.",
      },
      {
        secao: "Respostas aos quesitos",
        conteudo:
          "Cada quesito transcrito, agrupado por quem o formulou, com resposta fundamentada — nunca só \"vide laudo\".",
      },
      {
        secao: "Conclusão",
        conteudo: "Considerações finais, objetivas, que respondem ao objetivo da perícia.",
      },
      {
        secao: "Anexos, relação de anexos e encerramento",
        conteudo:
          "Anexos fotográficos numerados (Anexo I — Figura I.1…) e documentos em PDF — ART, notas fiscais, orçamentos — juntados ao fim do laudo; a relação de anexos; o encerramento com o número de capítulos, figuras e anexos; local, data e assinatura.",
      },
    ],
    ficha: {
      titulo: "Manchas de umidade no teto do banheiro",
      contexto: "Impermeabilização · Apartamento 51, banheiro social",
      constatacao:
        "No teto do banheiro social do apartamento 51, na projeção do box do apartamento 61, observaram-se manchas de umidade com cerca de 0,8 m², eflorescências e desagregação pontual da pintura. O medidor de umidade indicou teor elevado na região das manchas e normal no restante do forro.",
      diagnostico:
        "Percolação de água através da laje, a partir do pavimento superior, concentrada na projeção da área do box do apartamento 61.",
      causa:
        "Falha da impermeabilização da área do box do apartamento 61, compatível com o teste de estanqueidade positivo realizado na diligência.",
      recomendacao:
        "Refazer a impermeabilização da área do box do apartamento 61, com teste de estanqueidade antes do revestimento; após a secagem da laje, recompor a pintura do teto do apartamento 51.",
      nota: "Exemplo com dados fictícios. No laudo pericial, a ficha traz também a classificação da ocorrência quanto à origem (aqui, anomalia endógena) e à natureza (vício oculto), como exige a NBR 13752:2024 (7.3.3.4.5). A redação pode partir da sua anotação de campo; você revisa e decide o texto final.",
    },
    errosComuns: [
      {
        erro: "Quesito respondido com \"vide laudo\"",
        porque:
          "O CPC (art. 473, IV) pede resposta conclusiva a cada quesito. Responda de forma objetiva e fundamentada; se um capítulo já trata do tema, resuma a resposta e indique o capítulo. Se não for possível responder, diga por quê.",
      },
      {
        erro: "Uma só hipótese quando havia outras",
        porque:
          "Quando a análise comporta duas ou mais hipóteses, a NBR 13752:2024 (5-f) pede que todas sejam apresentadas, cada uma com a sua fundamentação, para que o julgador decida.",
      },
      {
        erro: "Opinião sobre o direito das partes",
        porque:
          "O perito se atém à matéria técnica: não julga quem tem razão nem aplica a lei ao caso (NBR 13752:2024, 5-f; CPC, art. 473, § 2º). Responsabilidade técnica pela origem de uma ocorrência é técnica; dever de indenizar é jurídico.",
      },
      {
        erro: "Método sem justificativa",
        porque:
          "\"Foi feita vistoria\" não é método. Diga o que foi examinado, com que instrumentos e ensaios, e por que esse procedimento é o adequado (CPC, art. 473, III).",
      },
      {
        erro: "Rascunho que sai com campos a completar",
        porque:
          "\"[data]\", \"ART nº [preencher]\", \"[nome do responsável]\" num laudo assinado comprometem o documento inteiro. O Vistorin não emite o laudo enquanto houver marcações assim.",
      },
    ],
    faq: [
      {
        p: "Qual a diferença entre laudo pericial e parecer técnico?",
        r: "O laudo é o documento do perito. O parecer técnico é a manifestação do assistente técnico de uma das partes sobre o laudo do perito (NBR 13752:2024, 3.20; CPC, art. 477, § 1º). O Vistorin gera o laudo pericial — de perito do juízo, em arbitragem ou contratado em perícia extrajudicial.",
      },
      {
        p: "Posso importar um laudo que já escrevi no Word?",
        r: "Sim. Escolha o arquivo .docx ou cole o texto: o Vistorin separa os capítulos pelos títulos, mantém tabelas e listas e mostra onde cada capítulo entra antes de aplicar. As fotos vão para os anexos fotográficos.",
      },
      {
        p: "Como ficam as fotos e os documentos anexos?",
        r: "As ocorrências têm fotos numeradas na própria ficha. Os anexos fotográficos recebem numeração própria (Anexo I — Figura I.1, I.2…), e documentos em PDF — ART, notas fiscais, orçamentos — entram inteiros no fim do laudo, cada um com folha de rosto, num PDF único.",
      },
      {
        p: "O Vistorin confere se o laudo atende à norma?",
        r: "Antes de emitir, ele mostra os itens mínimos da NBR 13752:2024 (7.3.3.4.8) e do art. 473 do CPC que ainda faltam, e não emite com quesito sem resposta ou com marcação a completar no texto.",
      },
      {
        p: "Em quais planos o Laudo Pericial está disponível?",
        r: "No Perito e no laudo avulso. Dá para testar grátis com um laudo completo, com prévia do PDF.",
      },
      {
        p: "O laudo pericial precisa de ART ou RRT?",
        r: "Sim. A perícia é atribuição de profissional habilitado, com a responsabilidade registrada em ART (CREA) ou RRT (CAU).",
      },
    ],
  },
];

export function buscarModelo(slug: string): ModeloLaudo | undefined {
  return MODELOS.find((m) => m.slug === slug);
}
