import type { Template } from "@/types/laudo";

/**
 * Documentos que a inspeção solicita e os que foram disponibilizados (IBAPE
 * 2025, 5.2 e anexo informativo). A mesma lista nos dois campos, para o laudo
 * cruzar o que foi pedido com o que foi entregue. "Manual do proprietário" e
 * "Livro de manutenção" ficam por compatibilidade com laudos já preenchidos.
 */
const DOCUMENTOS_IP = [
  "Habite-se",
  "AVCB (Bombeiros)",
  "Manual de uso, operação e manutenção",
  "Programa de manutenção (NBR 5674)",
  "Registros de manutenção",
  "Certificados de limpeza dos reservatórios",
  "Relatório de inspeção do SPDA",
  "Certificados de recarga dos extintores",
  "Relatórios de manutenção dos elevadores",
  "PMOC (ar-condicionado)",
  "Teste de estanqueidade da rede de gás",
  "Projeto arquitetônico",
  "Projeto estrutural",
  "Projeto elétrico",
  "Projeto hidrossanitário",
  "Laudos anteriores",
  "Manual do proprietário",
  "Livro de manutenção",
];

// Baseado na NBR 16747:2020
export const inspecaoPredial: Template = {
  tipo: "inspecao-predial",
  nome: "Inspeção Predial",
  descricao:
    "Avaliação técnica sistemática das condições de uso, manutenção e desempenho da edificação, conforme a NBR 16747 e a Norma de Inspeção Predial do IBAPE (2025).",
  icone: "🏢",
  campos: [
    // Substitui o antigo campo "grauRisco" (radio "Grau 1/2/3 — Baixo/Médio/Alto",
    // atribuído à NBR 16747). Eram dois erros: a NBR não define nível de inspeção
    // nem grau de risco, e "Grau 1/2/3" no IBAPE é o NÍVEL DA INSPEÇÃO, não o
    // risco das anomalias. O risco agora é marcado por anomalia, na Etapa 3.
    {
      id: "nivelInspecao",
      label: "Nível de inspeção predial",
      tipo: "radio",
      opcoes: [
        "Nível 1 — baixa complexidade",
        "Nível 2 — média complexidade",
        "Nível 3 — alta complexidade",
      ],
      obrigatorio: true,
      descricoes: {
        "Nível 1 — baixa complexidade":
          "Planos de manutenção simples ou inexistentes; uma especialidade.",
        "Nível 2 — média complexidade":
          "Vários pavimentos, serviços terceirizados; uma ou mais especialidades.",
        "Nível 3 — alta complexidade":
          "Sistemas automatizados, plano de manutenção conforme a NBR 5674; mais de uma especialidade.",
      },
      ajuda: "Classifica a INSPEÇÃO, não o risco. Norma IBAPE (2012), item 6.1.",
    },
    {
      id: "nivelJustificativa",
      label: "Justificativa do nível adotado",
      tipo: "textarea",
      obrigatorio: false,
      placeholder:
        "Ex: visto que o objeto de estudo se trata de edifício residencial de múltiplos pavimentos e a vistoria contou com o emprego de fissurômetro e esclerômetro",
      ajuda: "Entra na seção de contextualização normativa, logo após a frase de adoção do nível.",
    },
    {
      id: "nivelDefinidoPeloContratante",
      label: "O nível foi determinado pelo contratante?",
      tipo: "radio",
      opcoes: ["Não — definido pelo inspetor", "Sim — definido pelo contratante"],
      obrigatorio: false,
      ajuda:
        "A Norma de Inspeção Predial do IBAPE (2012), item 6.1, exige que, quando o nível é determinado pelo contratante, isso conste do laudo com ressalva sobre eventuais não conformidades. A ressalva é inserida automaticamente.",
    },
    {
      id: "tipoEdificacao",
      label: "Tipo de edificação",
      tipo: "select",
      opcoes: [
        "Residencial",
        "Comercial",
        "Industrial",
        "Misto",
        "Público/Institucional",
        "Educacional",
        "Hospitalar",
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
      // Antes rotulado "Ano de construção (aproximado)". Os dois laudos que
      // usaram o campo digitaram idade (5 e 15), não ano — e "15" foi para um
      // PDF assinado. O rótulo passa a refletir o que o perito de fato informa.
      id: "anoConstruct",
      label: "Idade aproximada da edificação (anos)",
      tipo: "numero",
      obrigatorio: false,
      min: 0,
      max: 200,
      placeholder: "Ex: 15",
      ajuda: "Em anos. Se souber o ano de construção, informe a idade correspondente.",
    },
    // Descrição do empreendimento e identificação — IBAPE 2025, 5.9-a, b e c.
    {
      id: "responsavelLegal",
      label: "Responsável legal pela edificação",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: Fulano de Tal, síndico",
      ajuda: "Sai na identificação do laudo (IBAPE 2025, 5.9-a).",
    },
    {
      id: "inicioOcupacao",
      label: "Início da ocupação (mês/ano)",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: 03/2012",
    },
    {
      id: "numeroEdificacoes",
      label: "Número de edificações",
      tipo: "numero",
      obrigatorio: false,
      min: 1,
      max: 500,
    },
    {
      id: "numeroUnidades",
      label: "Número de unidades privativas",
      tipo: "numero",
      obrigatorio: false,
      min: 0,
      max: 100000,
    },
    {
      id: "areaConstruida",
      label: "Área construída (m²)",
      tipo: "numero",
      obrigatorio: false,
      min: 1,
      max: 10000000,
    },
    {
      id: "tipologiaSistemas",
      label: "Tipologia dos principais sistemas construtivos",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Ex.: estrutura em concreto armado, vedação em blocos cerâmicos, fachada em pastilha cerâmica",
    },
    {
      id: "equipe",
      label: "Equipe da inspeção",
      tipo: "lista",
      obrigatorio: false,
      placeholder: "Ex.: Eng. Civil Fulano (CREA-DF 1234)",
      ajuda: "Composição da equipe que participou das vistorias (IBAPE 2025, 5.9-c).",
    },
    {
      id: "possuiPlanoManutencao",
      label: "Possui Plano de Manutenção (NBR 5674)",
      tipo: "radio",
      opcoes: ["Sim", "Não", "Parcialmente", "Não informado"],
      obrigatorio: true,
    },
    {
      id: "possuiSPDA",
      label: "Possui SPDA (Para-raios) — NBR 5419",
      tipo: "radio",
      opcoes: ["Sim", "Não", "Não verificável"],
      obrigatorio: false,
    },
    {
      id: "possuiART",
      label: "Possui ART de manutenção atualizada",
      tipo: "radio",
      opcoes: ["Sim", "Não", "Não informado"],
      obrigatorio: false,
    },
    {
      id: "sistemasInspecionados",
      label: "Sistemas inspecionados",
      tipo: "multiselect",
      opcoes: [
        "Estrutura",
        "Vedações verticais",
        "Cobertura",
        "Impermeabilização",
        "Instalações elétricas",
        "Instalações hidrossanitárias",
        "Instalações de gás",
        "Combate a incêndio (SPCI)",
        "Elevadores",
        "Ar condicionado central",
        "Fachadas e revestimentos",
        "Esquadrias",
        "Áreas comuns",
        "Garagem/subsolo",
      ],
      obrigatorio: true,
    },
    {
      id: "sistemasNaoInspecionados",
      label: "Sistemas não inspecionados (e o motivo)",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Ex.: Elevadores — casa de máquinas sem acesso no dia da vistoria",
      ajuda: "O laudo lista também o que não foi inspecionado (IBAPE 2025, 5.9-g).",
    },
    // Campo "anomaliasUrgentes" removido. Era texto livre digitado à parte das
    // anomalias e podia contradizê-las: o que é urgente hoje é o grau de risco
    // Crítico, marcado por anomalia, que já ordena o Plano de Prioridades com
    // prazo imediato. Duas listas de urgência no mesmo laudo é uma a mais.
    {
      id: "documentosSolicitados",
      label: "Documentos solicitados",
      tipo: "multiselect",
      opcoes: DOCUMENTOS_IP,
      obrigatorio: false,
      ajuda: "O que foi pedido ao responsável. O laudo cruza com o que foi entregue (IBAPE 2025, 5.2).",
    },
    {
      // id mantido: laudos anteriores já gravaram os documentos aqui.
      id: "documentosAnalisados",
      label: "Documentos disponibilizados",
      tipo: "multiselect",
      opcoes: DOCUMENTOS_IP,
      obrigatorio: false,
    },
    {
      id: "analiseDocumentacao",
      label: "Análise da documentação",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Ex.: O programa de manutenção não contempla o sistema de SPDA; o AVCB está vencido desde 2025.",
      ajuda: "A análise do que foi entregue e da ausência do que foi pedido deve constar do laudo (IBAPE 2025, 5.2).",
    },
    {
      id: "anamnese",
      label: "Anamnese",
      tipo: "textarea",
      obrigatorio: false,
      placeholder:
        "Ex.: Segundo o síndico, a infiltração na garagem ocorre desde 2023; a fachada foi recuperada em 2021.",
      ajuda:
        "Entrevista com síndico, administrador, usuários ou equipe de manutenção: histórico de reparos, reformas e alterações de uso. Etapa obrigatória da inspeção (IBAPE 2025, 5.1).",
    },
    // Avaliação da manutenção — IBAPE 2025, 5.7: cada aspecto atende ou não.
    {
      id: "manutProgramaSistemas",
      label: "Manutenção: programa coerente com os sistemas construtivos",
      tipo: "radio",
      opcoes: ["Atende", "Não atende", "Não avaliado"],
      obrigatorio: false,
    },
    {
      id: "manutProgramaEquipamentos",
      label: "Manutenção: programa coerente com os equipamentos e dados dos fabricantes",
      tipo: "radio",
      opcoes: ["Atende", "Não atende", "Não avaliado"],
      obrigatorio: false,
    },
    {
      id: "manutExecucao",
      label: "Manutenção: atividades cumpridas, com registros e controles",
      tipo: "radio",
      opcoes: ["Atende", "Não atende", "Não avaliado"],
      obrigatorio: false,
    },
    {
      id: "manutAtualizacao",
      label: "Manutenção: programa atualizado ao longo do uso",
      tipo: "radio",
      opcoes: ["Atende", "Não atende", "Não avaliado"],
      obrigatorio: false,
    },
    {
      id: "manutAcesso",
      label: "Manutenibilidade: acesso a equipamentos e sistemas",
      tipo: "radio",
      opcoes: ["Atende", "Não atende", "Não avaliado"],
      obrigatorio: false,
    },
    {
      id: "manutSeguranca",
      label: "Manutenibilidade: segurança do mantenedor e dos usuários",
      tipo: "radio",
      opcoes: ["Atende", "Não atende", "Não avaliado"],
      obrigatorio: false,
    },
    {
      id: "manutNbr5674",
      label: "Gestão de manutenção conforme a NBR 5674",
      tipo: "radio",
      opcoes: ["Atende", "Não atende", "Não avaliado"],
      obrigatorio: false,
    },
    {
      id: "manutencaoObservacoes",
      label: "Avaliação da manutenção — observações",
      tipo: "textarea",
      obrigatorio: false,
    },
    // Avaliação do uso — IBAPE 2025, 5.8.
    {
      id: "usoSistemas",
      label: "Uso dos sistemas construtivos",
      tipo: "radio",
      opcoes: ["Regular", "Irregular"],
      obrigatorio: false,
      ajuda: "Regular: conforme projetos, normas, fabricantes, legislação e manual. Irregular: diverge desses parâmetros (IBAPE 2025, 5.8).",
    },
    {
      id: "usoObservacoes",
      label: "Avaliação do uso — observações",
      tipo: "textarea",
      obrigatorio: false,
      placeholder: "Ex.: Cobertura da torre B usada como depósito, com sobrecarga não prevista em projeto.",
    },
    {
      id: "periodicidadeProximaInspecao",
      label: "Periodicidade recomendada para nova inspeção",
      tipo: "texto",
      obrigatorio: false,
      placeholder: "Ex.: 5 anos, conforme a Lei Municipal nº ...",
      ajuda: "Sai na conclusão. Havendo lei local, indique a periodicidade dela (IBAPE 2025, 5.9, nota 2).",
    },
  ],
  estruturaPDF: [
    { id: "capa", titulo: "Capa", conteudo: "fixo" },
    { id: "sumario", titulo: "Sumário", conteudo: "fixo" },
    { id: "introducao", titulo: "1. Introdução", conteudo: "fixo" },
    { id: "objetivo", titulo: "2. Objetivo e Escopo", conteudo: "fixo" },
    { id: "metodologia", titulo: "3. Metodologia (NBR 16747)", conteudo: "template" },
    { id: "caracterizacao", titulo: "4. Caracterização da Edificação", conteudo: "template" },
    { id: "documentos", titulo: "5. Documentos Analisados", conteudo: "template" },
    { id: "constatacoes", titulo: "6. Anomalias e Irregularidades", conteudo: "observacoes" },
    { id: "priorizacao", titulo: "7. Priorização das Ações", conteudo: "observacoes" },
    { id: "conclusao", titulo: "8. Conclusão e Parecer Técnico", conteudo: "observacoes" },
    { id: "recomendacoes", titulo: "9. Plano de Ação Recomendado", conteudo: "observacoes" },
    { id: "anexo", titulo: "Anexo Fotográfico", conteudo: "fotos" },
    { id: "assinatura", titulo: "Responsabilidade Técnica", conteudo: "assinatura" },
  ],
};
