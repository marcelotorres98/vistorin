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
  {
    slug: "vistoria-de-entrega-de-imovel",
    tipoApp: "entrega-imovel",
    nomeCurto: "Entrega de Imóvel",
    h1: "Modelo de laudo de vistoria de entrega de imóvel",
    tituloSeo: "Modelo de Laudo de Vistoria de Entrega de Imóvel — estrutura e checklist",
    descricao:
      "Estrutura completa de um laudo de vistoria de entrega ou devolução de imóvel: estado de cada sistema, leituras de medidores, chaves, fichas com fotos e os erros que geram disputa. Para engenheiros e arquitetos.",
    intro: [
      "O laudo de vistoria de entrega registra o estado do imóvel no dia em que ele muda de mãos — no início ou no fim de uma locação, numa compra e venda ou na entrega de uma obra. É o documento que responde, meses depois, à pergunta \"isso já estava assim?\".",
      "Na locação, ele é a base da comparação entre a entrada e a saída do inquilino. Na entrega de obra, registra o que o proprietário recebeu e o que ficou pendente. Abaixo está a estrutura completa, um exemplo de ficha redigida e os erros que mais geram disputa.",
    ],
    quandoUsar: [
      "Início de locação: registro do estado em que o imóvel foi entregue ao inquilino.",
      "Fim de locação: comparação com a vistoria de entrada para apurar danos além do desgaste natural.",
      "Compra e venda: registro do estado do imóvel na transferência da posse.",
      "Entrega de obra: registro do que foi recebido e das pendências a corrigir pela construtora.",
    ],
    baseNormativa: [
      "Lei do Inquilinato (Lei nº 8.245/1991): o locador deve fornecer, se o locatário pedir, descrição minuciosa do estado do imóvel na entrega, com referência aos defeitos existentes (art. 22, V); o locatário deve restituí-lo no estado em que o recebeu, salvo as deteriorações do uso normal (art. 23, III). O laudo de entrada é o que torna essa comparação objetiva.",
      "Na entrega de obra, o desempenho esperado dos sistemas da edificação é referenciado pela ABNT NBR 15575. Não existe norma ABNT específica para o laudo de vistoria de entrega: valem as boas práticas de vistoria — registro objetivo, fotos identificadas e data clara.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e do imóvel",
        conteudo:
          "Solicitante, endereço, data da vistoria, responsável técnico com CREA/CAU e ART/RRT, e a finalidade: entrada, devolução, compra e venda ou entrega de obra.",
      },
      {
        secao: "Introdução, objetivo e metodologia",
        conteudo:
          "Para que serve o registro e como a vistoria foi feita: inspeção visual dos ambientes acessíveis, com registro fotográfico e avaliação do estado de conservação.",
      },
      {
        secao: "Caracterização do imóvel",
        conteudo:
          "Tipo de imóvel, pavimentos, área privativa e o estado de cada sistema — pintura interna e externa, pisos, esquadrias, instalações elétricas e hidráulicas, cobertura e área externa —, além das chaves entregues e das leituras do hidrômetro e do medidor de energia.",
      },
      {
        secao: "Quadro-resumo das ocorrências",
        conteudo: "Tabela com todas as ocorrências registradas, o sistema afetado e, quando cabível, o grau de risco.",
      },
      {
        secao: "Fichas das ocorrências",
        conteudo:
          "Uma ficha por ocorrência: título, ambiente, constatação, recomendação e fotos com legenda numerada. É a parte que será comparada na próxima vistoria.",
      },
      {
        secao: "Conclusão",
        conteudo:
          "Síntese do estado do imóvel na data da vistoria e das pendências registradas, sem extrapolar o que as fichas mostram.",
      },
      {
        secao: "Limitações e ressalvas",
        conteudo:
          "Ambientes não acessados, instalações não testadas (\"não testado\" é diferente de \"funcionando\") e itens fora do escopo.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, registro profissional e ART/RRT.",
      },
    ],
    ficha: {
      titulo: "Porcelanatos trincados na cozinha",
      contexto: "Revestimentos · cozinha, junto à pia",
      grau: "Mínimo",
      constatacao:
        "Foram observadas três peças de porcelanato trincadas no piso da cozinha, nas proximidades da pia, com emissão de som oco à percussão.",
      diagnostico:
        "Trincamento de placas de porcelanato associado à perda de aderência entre o revestimento e a base de assentamento, evidenciada pela resposta sonora oca à percussão.",
      recomendacao:
        "Remover as três placas trincadas e o material de assentamento sem aderência. Regularizar a base e reassentar peças compatíveis, com argamassa colante adequada ao porcelanato e rejuntamento das juntas.",
      nota: "Redigida pelo Vistorin a partir da anotação de campo \"piso da cozinha com 3 peças de porcelanato trincadas perto da pia, som oco quando bate\". A IA também perguntou se há peças de reposição compatíveis — informação que ela não tinha como saber.",
    },
    errosComuns: [
      {
        erro: "Escrever \"bom estado\" sem detalhar",
        porque:
          "Na devolução, \"bom estado\" na entrada não prova nada sobre um risco no piso da sala. Cada ocorrência precisa de local, descrição e foto.",
      },
      {
        erro: "Confundir \"não testado\" com \"funcionando\"",
        porque:
          "Se o chuveiro não foi ligado, o laudo deve dizer que não foi testado. Afirmar que funciona sem testar transfere uma responsabilidade que não é sua.",
      },
      {
        erro: "Esquecer medidores e chaves",
        porque:
          "Leituras de água e energia e a relação de chaves e controles entregues encerram discussões sobre consumo e acesso que nada têm de técnicas.",
      },
      {
        erro: "Fotos genéricas do ambiente",
        porque:
          "Uma foto da sala inteira não mostra a mancha no rodapé. Registre a visão geral e o detalhe de cada ocorrência, com legenda.",
      },
    ],
    faq: [
      {
        p: "Vistoria de entrega de imóvel precisa ser feita por engenheiro?",
        r: "Na locação, a lei não exige profissional habilitado para a descrição do estado do imóvel. Mas um laudo assinado por engenheiro ou arquiteto, com ART ou RRT, tem peso técnico muito maior numa disputa — e é indispensável na entrega de obra.",
      },
      {
        p: "Qual a diferença entre desgaste natural e dano?",
        r: "Desgaste natural é a deterioração esperada pelo uso normal ao longo do tempo, como pintura envelhecida. Dano é o que vai além disso, como furos, quebras e manchas por mau uso. A comparação com o laudo de entrada é o que permite separar um do outro.",
      },
      {
        p: "O laudo de entrega pode ser usado também na devolução?",
        r: "O ideal é fazer as duas vistorias com a mesma estrutura: a de saída compara item a item com a de entrada. No Vistorin, a finalidade da vistoria (entrega, devolução, compra e venda ou entrega de obra) fica registrada no documento.",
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
      "Os trabalhos seguem os princípios das perícias de engenharia na construção civil — como os da ABNT NBR 13752 — e da engenharia diagnóstica.",
      "As normas de referência dependem do elemento afetado: ABNT NBR 6118 para estruturas de concreto (durabilidade e cobrimento das armaduras), ABNT NBR 9575 para impermeabilização e ABNT NBR 15575 para o desempenho dos sistemas. O laudo deve citar só as que de fato fundamentam a análise.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e da edificação",
        conteudo:
          "Solicitante, endereço, data da vistoria, responsável técnico com CREA/CAU e ART/RRT.",
      },
      {
        secao: "Introdução, objetivo e metodologia",
        conteudo:
          "O que motivou a investigação e como foi feita: inspeção visual detalhada e os ensaios e instrumentos utilizados — percussão, fissurômetro, medidor de umidade, termografia, fenolftaleína, pacômetro, esclerometria.",
      },
      {
        secao: "Caracterização da edificação",
        conteudo:
          "Tipo de edificação, elementos afetados, manifestações identificadas, grau de deterioração geral, hipótese de causa principal e normas de referência.",
      },
      {
        secao: "Quadro-resumo das manifestações",
        conteudo: "Tabela com cada manifestação, o sistema afetado e o grau de risco.",
      },
      {
        secao: "Fichas das manifestações",
        conteudo:
          "Uma ficha por manifestação: constatação, diagnóstico (o mecanismo que produz o sintoma), causa provável, recomendação de recuperação, grau de risco e fotos numeradas.",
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
        secao: "Limitações e ressalvas",
        conteudo:
          "Ensaios não realizados, áreas não acessadas e causas que dependem de investigação complementar.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, registro profissional e ART/RRT.",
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
        r: "Depende da manifestação. Percussão para revestimentos, fissurômetro para monitorar trincas, medidor de umidade e termografia para infiltrações, fenolftaleína e pacômetro para estruturas de concreto. O laudo registra os que foram feitos e, nas limitações, os que não foram.",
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
      "Não existe norma ABNT específica para relatório fotográfico. O valor do documento está na identificação de cada imagem — número, local, data — e na objetividade dos comentários técnicos.",
      "Quando o relatório aponta uma não conformidade de execução, as normas do serviço correspondente — como a ABNT NBR 6118 para estruturas de concreto — podem fundamentar o comentário.",
    ],
    estrutura: [
      {
        secao: "Dados do solicitante e do local",
        conteudo:
          "Solicitante, endereço da obra ou do imóvel, data do registro, responsável técnico com CREA/CAU e ART/RRT.",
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
          "Uma ficha por item registrado: título, local, descrição técnica, recomendação quando houver algo a corrigir e as fotos numeradas com legenda.",
      },
      {
        secao: "Conclusão",
        conteudo: "Síntese do que foi registrado e dos pontos que pedem atenção até o próximo relatório.",
      },
      {
        secao: "Limitações e ressalvas",
        conteudo: "Áreas não acessadas e o caráter visual do registro.",
      },
      {
        secao: "Encerramento e assinatura",
        conteudo: "Local, data, nome, registro profissional e ART/RRT.",
      },
    ],
    ficha: {
      titulo: "Ninhos de concretagem na viga V5",
      contexto: "Estrutura · pavimento térreo, face inferior da viga V5",
      grau: "Médio",
      constatacao:
        "No pavimento térreo, a concretagem da laje encontra-se concluída, com o escoramento mantido. Observam-se ninhos de concretagem na face inferior da viga V5.",
      diagnostico:
        "Falha de concretagem caracterizada por vazios no concreto endurecido, decorrentes do preenchimento e do adensamento insuficientes da mistura na região afetada.",
      recomendacao:
        "Delimitar a extensão e a profundidade dos ninhos de concretagem e remover o concreto desagregado ou sem aderência. Executar o reparo da viga V5 conforme procedimento técnico de recuperação estrutural, previamente definido para as condições verificadas.",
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
          "Se a foto mostra uma não conformidade, o relatório precisa apontá-la e recomendar a correção. Fotografar e calar transfere a responsabilidade para quem assina.",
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
        r: "Nos planos Profissional e Perito, a assistência sugere a legenda técnica de cada foto. Você revisa e ajusta antes de emitir.",
      },
    ],
  },
];

export function buscarModelo(slug: string): ModeloLaudo | undefined {
  return MODELOS.find((m) => m.slug === slug);
}
