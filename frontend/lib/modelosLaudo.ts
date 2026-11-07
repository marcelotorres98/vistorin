/**
 * Páginas "modelo de laudo" — porta de entrada orgânica de quem PRODUZ laudos.
 *
 * O engenheiro busca "modelo de laudo de inspeção predial", não "laudo de
 * inspeção predial" (essa é a busca do síndico que quer contratar). Cada página
 * explica a estrutura que o Vistorin gera, seção a seção, com um exemplo real
 * de ficha — e termina no cadastro.
 *
 * REGRA DE CONTEÚDO: só cita norma que o produto já usa e que foi conferida
 * (NBR 16747:2020, IBAPE 2012, NBR 5674, NBR 5419, NBR 13752). Nada de
 * exigência normativa inventada: na dúvida, o texto fala em boa prática.
 */

export interface SecaoModelo {
  secao: string;
  conteudo: string;
}

export interface FichaExemplo {
  titulo: string;
  contexto: string;
  grau: "Crítico" | "Médio" | "Mínimo";
  constatacao: string;
  diagnostico: string;
  causa?: string;
  recomendacao: string;
  nota: string;
}

export interface ModeloLaudo {
  slug: string;
  /** Rota do formulário no app (/novo-laudo/<tipo>). */
  tipoApp: string;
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
      "Estrutura completa de um laudo de inspeção predial conforme a ABNT NBR 16747:2020, com grau de risco do IBAPE, plano de prioridades e um exemplo de ficha de anomalia. Para engenheiros e arquitetos.",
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
      "Norma de Inspeção Predial Nacional do IBAPE (2012) — fonte dos níveis de inspeção (1, 2 e 3) e da classificação de grau de risco (crítico, médio e mínimo). A NBR 16747 não define grau de risco; por isso os dois documentos costumam ser usados juntos.",
      "ABNT NBR 5674 — Manutenção de edificações, referência para avaliar o plano de manutenção existente.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e da edificação",
        conteudo:
          "Cliente, CPF/CNPJ, endereço completo, data da vistoria, responsável técnico com CREA/CAU e número da ART/RRT.",
      },
      {
        secao: "Introdução e objetivo",
        conteudo:
          "Para que serve o laudo e qual o escopo: avaliação das condições técnicas, de uso, operação e manutenção, com classificação das anomalias e recomendações priorizadas.",
      },
      {
        secao: "Metodologia",
        conteudo:
          "As etapas da NBR 16747: levantamento da documentação disponível, anamnese com os responsáveis, vistoria dos sistemas acessíveis, classificação das irregularidades em anomalias e falhas, atribuição de grau de risco e organização das recomendações em patamares de prioridade.",
      },
      {
        secao: "Nível de inspeção",
        conteudo:
          "O nível adotado (1, 2 ou 3) e a justificativa — complexidade da edificação, sistemas existentes e necessidade de equipe multidisciplinar. Registre também se o nível foi definido pelo contratante.",
      },
      {
        secao: "Critérios de grau de risco",
        conteudo:
          "Os três graus do IBAPE explicados antes de serem aplicados: crítico (risco à saúde e à segurança das pessoas e do meio ambiente), médio (perda parcial de desempenho e funcionalidade) e mínimo (pequenos prejuízos à estética ou atividade programável), com o patamar de prioridade correspondente da NBR 16747.",
      },
      {
        secao: "Caracterização da edificação",
        conteudo:
          "Tipo de uso, número de pavimentos, idade aproximada, sistemas inspecionados e documentos analisados.",
      },
      {
        secao: "Constatações documentais",
        conteudo:
          "O que a documentação revelou — ou deixou de revelar: plano de manutenção (NBR 5674), SPDA (NBR 5419), ART de manutenção. Distinga \"verificou-se que não há\" de \"não foi possível verificar\": são achados diferentes.",
      },
      {
        secao: "Quadro-resumo das anomalias",
        conteudo:
          "Uma tabela curta com todas as anomalias, o sistema afetado e o grau de risco. É a primeira coisa que o síndico lê.",
      },
      {
        secao: "Fichas das anomalias",
        conteudo:
          "Uma ficha por anomalia: título, localização, constatação, diagnóstico, causa provável, recomendação, grau de risco e fotos com legenda numerada.",
      },
      {
        secao: "Plano de prioridades de intervenção",
        conteudo:
          "As anomalias ordenadas da mais crítica para a mínima, com o prazo recomendado de cada uma. Deve decorrer diretamente do grau atribuído nas fichas.",
      },
      {
        secao: "Conclusão",
        conteudo:
          "Síntese do estado da edificação, as anomalias que pedem atenção prioritária e o encaminhamento ao solicitante — sem contradizer as fichas.",
      },
      {
        secao: "Limitações e ressalvas",
        conteudo:
          "Caráter visual e não destrutivo da inspeção, áreas não acessadas, documentação não disponibilizada. É o que protege quem assina.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, registro profissional e ART/RRT do responsável técnico.",
      },
    ],
    ficha: {
      titulo: "Armadura exposta em pilar",
      contexto: "Estrutura · garagem do subsolo, pilar P12",
      grau: "Crítico",
      constatacao:
        "No pilar P12 da garagem do subsolo, foi observada armadura exposta e com corrosão, com desprendimento de concreto e cobrimento aparentemente reduzido.",
      diagnostico:
        "Desplacamento do concreto de cobrimento associado à corrosão da armadura: os produtos da corrosão ocupam volume maior que o aço original e rompem o concreto que o protegia.",
      causa:
        "Cobrimento insuficiente, que permitiu o ingresso de agentes agressivos até a armadura.",
      recomendacao:
        "Remover o concreto solto, limpar e tratar a armadura e recompor o cobrimento com sistema de reparo compatível. Medir a perda de seção da armadura e elaborar projeto de recuperação estrutural se houver redução significativa.",
      nota: "Redigida pelo Vistorin a partir da anotação de campo \"pilar da garagem com ferragem exposta e enferrujada, concreto soltando, cobrimento parece pequeno\". O grau de risco é atribuído pelo engenheiro, nunca pela IA.",
    },
    errosComuns: [
      {
        erro: "Grau de risco sem critério explicado",
        porque:
          "\"Crítico\" sem a definição do IBAPE é um adjetivo; com o critério apresentado antes, vira uma classificação fundamentada.",
      },
      {
        erro: "Conclusão que contradiz as fichas",
        porque:
          "Uma conclusão que fala em \"risco elevado\" quando as fichas dizem \"mínimo\" é o primeiro ponto atacado numa contestação.",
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
        p: "Qual a diferença entre grau de risco e patamar de prioridade?",
        r: "O grau de risco (crítico, médio, mínimo) vem da Norma de Inspeção Predial Nacional do IBAPE e classifica cada anomalia. A NBR 16747 organiza as ações em patamares de prioridade 1, 2 e 3. Na prática, cada grau corresponde a um patamar: crítico ao 1, médio ao 2 e mínimo ao 3.",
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
      "Não existe uma norma ABNT específica para vistoria cautelar. Os trabalhos seguem os princípios das perícias de engenharia — como os da ABNT NBR 13752 — e as boas práticas de engenharia diagnóstica.",
      "O valor do laudo está na precisão do registro: localização exata de cada anomalia, fotos identificadas e data da vistoria.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e do imóvel",
        conteudo:
          "Solicitante (geralmente a construtora), endereço do imóvel vistoriado, data da vistoria, responsável técnico com CREA/CAU e ART/RRT.",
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
        secao: "Condições pré-existentes",
        conteudo:
          "Estado geral de conservação e a presença — ou não — de fissuras, infiltrações, indícios de recalque, oxidação e eflorescências. \"Não observado\" também é um registro.",
      },
      {
        secao: "Quadro-resumo das anomalias",
        conteudo: "Lista das anomalias encontradas, com sistema e grau de risco.",
      },
      {
        secao: "Fichas das anomalias",
        conteudo:
          "Uma ficha por anomalia, com localização precisa (cômodo, parede, altura), descrição objetiva, dimensões quando medidas e fotos numeradas. É a parte que será comparada depois.",
      },
      {
        secao: "Conclusão",
        conteudo:
          "Registro de que o laudo documenta o estado pré-existente do imóvel e serve de referência para comparação posterior, com a recomendação de acompanhamento durante a obra.",
      },
      {
        secao: "Limitações e ressalvas",
        conteudo:
          "Áreas não acessadas (cobertura, cômodos fechados) e pessoas presentes durante a vistoria.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, registro profissional e ART/RRT.",
      },
    ],
    ficha: {
      titulo: "Trinca vertical em muro de divisa",
      contexto: "Muro lateral direito, divisa com o terreno da obra",
      grau: "Médio",
      constatacao:
        "No muro lateral direito, de divisa com o terreno da obra, foi observada trinca vertical na região central e inclinação do muro em direção ao terreno vizinho.",
      diagnostico:
        "Trinca vertical associada à perda de prumo do muro: a rotação do elemento gera tração no seu plano e abre a fissura.",
      recomendacao:
        "Instalar marcos para monitoramento da trinca e levantar o prumo do muro antes do início da obra vizinha. Durante a execução, registrar periodicamente a abertura da trinca e a inclinação.",
      nota: "Repare que a ficha NÃO atribui a trinca à obra: ela é uma condição pré-existente. A obra entra apenas na recomendação de monitoramento. O Vistorin redige assim por regra.",
    },
    errosComuns: [
      {
        erro: "Atribuir a anomalia à obra que ainda não começou",
        porque:
          "\"Trinca compatível com a escavação do lote vizinho\" num laudo cautelar inverte o propósito do documento — e pode ser usado contra o próprio cliente. A causa provável trata da manifestação em si.",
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
        r: "Pode registrar uma causa provável da manifestação, mas nunca atribuí-la à obra que motiva a vistoria — no momento do laudo, ela ainda não aconteceu.",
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
      "Ao contrário do laudo de patologias, o foco é o registro fiel do que foi observado, e não necessariamente o diagnóstico aprofundado da causa. Abaixo está a estrutura completa e um exemplo de ficha.",
    ],
    quandoUsar: [
      "Registro do estado de um imóvel na entrega de obra, compra ou locação.",
      "Documentação de danos após um sinistro (infiltração, incêndio, impacto).",
      "Prova técnica em disputas entre vizinhos, condôminos, inquilinos e proprietários.",
      "Registro prévio antes de uma reforma que possa ser questionada.",
    ],
    baseNormativa: [
      "Os laudos de constatação seguem os princípios das perícias de engenharia na construção civil — como os da ABNT NBR 13752 —: descrição objetiva, registro fotográfico e identificação clara do que foi e do que não foi examinado.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e do imóvel",
        conteudo:
          "Solicitante, endereço, data da vistoria, responsável técnico com CREA/CAU e ART/RRT.",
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
          "Uma ficha por ocorrência: localização, descrição objetiva, dimensões quando medidas, fotos numeradas e, se cabível, o grau de risco e a recomendação.",
      },
      {
        secao: "Conclusão",
        conteudo: "Síntese do que foi constatado, sem extrapolar o que os registros sustentam.",
      },
      {
        secao: "Limitações e ressalvas",
        conteudo: "O que não pôde ser examinado e por quê.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, registro profissional e ART/RRT.",
      },
    ],
    ficha: {
      titulo: "Mancha de umidade com bolor no teto",
      contexto: "Banheiro social, teto sobre o box",
      grau: "Mínimo",
      constatacao:
        "Foi observada mancha de umidade com bolor no teto do banheiro social, situada sobre o box. Acima do local encontra-se a suíte do próprio imóvel.",
      diagnostico:
        "Umidade no forro proveniente do pavimento superior: a água infiltrada mantém a superfície úmida e permite a proliferação de fungos.",
      recomendacao:
        "Localizar a origem da umidade no banheiro da suíte superior, com ensaio de estanqueidade da impermeabilização e das instalações, e corrigi-la. Após a secagem, tratar a superfície e recompor a pintura.",
      nota: "Redigida pelo Vistorin a partir da anotação \"mancha de umidade com bolor no teto do banheiro social, em cima do box\". Quando faltou informação — a extensão da mancha, se a umidade estava ativa —, a IA perguntou em vez de supor.",
    },
    errosComuns: [
      {
        erro: "Diagnosticar além do que foi constatado",
        porque:
          "Num laudo de constatação, afirmar causa sem investigação enfraquece o documento. Registre o fato e, se for o caso, a hipótese como hipótese.",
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
];

export function buscarModelo(slug: string): ModeloLaudo | undefined {
  return MODELOS.find((m) => m.slug === slug);
}
