import type { Template } from "@/types/laudo";

// Baseado na NBR 16747:2020
export const inspecaoPredial: Template = {
  tipo: "inspecao-predial",
  nome: "Inspeção Predial",
  descricao:
    "Avaliação técnica sistemática das condições de uso, manutenção e desempenho da edificação, conforme NBR 16747.",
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
      ajuda:
        "Classifica a INSPEÇÃO, não o risco. Norma IBAPE (2012), item 6.1. Nível 1: baixa complexidade técnica, planos de manutenção simples ou inexistentes, uma especialidade. Nível 2: média complexidade, vários pavimentos, serviços terceirizados, uma ou mais especialidades. Nível 3: alta complexidade, sistemas automatizados, plano de manutenção conforme NBR 5674, mais de uma especialidade.",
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
        "A norma IBAPE (item 6.1) exige que, quando o nível é determinado pelo contratante, isso conste do laudo com ressalva sobre eventuais não conformidades. A ressalva é inserida automaticamente.",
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
    // Campo "anomaliasUrgentes" removido. Era texto livre digitado à parte das
    // anomalias e podia contradizê-las: o que é urgente hoje é o grau de risco
    // Crítico, marcado por anomalia, que já ordena o Plano de Prioridades com
    // prazo imediato. Duas listas de urgência no mesmo laudo é uma a mais.
    {
      id: "documentosAnalisados",
      label: "Documentos analisados",
      tipo: "multiselect",
      opcoes: [
        "Projeto arquitetônico",
        "Projeto estrutural",
        "Projeto elétrico",
        "Projeto hidrossanitário",
        "AVCB (Bombeiros)",
        "Habite-se",
        "Manual do proprietário",
        "Livro de manutenção",
        "Laudos anteriores",
      ],
      obrigatorio: false,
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
