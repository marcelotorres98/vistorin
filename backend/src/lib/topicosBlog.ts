export interface TopicoBlog {
  titulo: string;
  palavraChave: string;
  categoria: string;
}

// Fila de pautas para geração automática. A rota /api/blog/gerar-lote pega os
// tópicos que ainda não viraram post (comparando pela palavraChave).
export const TOPICOS_BLOG: TopicoBlog[] = [
  { titulo: "Modelo de Laudo de Vistoria Cautelar: o que não pode faltar", palavraChave: "modelo laudo vistoria cautelar", categoria: "vistoria-cautelar" },
  { titulo: "NBR 16747: guia completo de Inspeção Predial", palavraChave: "NBR 16747 inspeção predial", categoria: "inspecao-predial" },
  { titulo: "Como fazer um Laudo de Constatação passo a passo", palavraChave: "como fazer laudo de constatação", categoria: "laudo-constatacao" },
  { titulo: "Vistoria de entrega de imóvel: checklist completo para engenheiros", palavraChave: "vistoria entrega de imóvel checklist", categoria: "entrega-imovel" },
  { titulo: "Diferença entre laudo técnico e parecer técnico", palavraChave: "diferença laudo técnico parecer técnico", categoria: "geral" },
  { titulo: "Fissuras e trincas: como classificar em um laudo de engenharia", palavraChave: "classificação de fissuras e trincas", categoria: "patologias" },
  { titulo: "Grau de risco na Inspeção Predial: Grau 1, 2 e 3 explicados", palavraChave: "grau de risco inspeção predial", categoria: "inspecao-predial" },
  { titulo: "ART: quando é obrigatória para laudos de engenharia", palavraChave: "ART obrigatória laudo engenharia", categoria: "geral" },
  { titulo: "Vistoria cautelar de vizinhança: guia para engenheiros civis", palavraChave: "vistoria cautelar de vizinhança", categoria: "vistoria-cautelar" },
  { titulo: "Como identificar infiltrações em vistorias técnicas", palavraChave: "identificar infiltrações vistoria", categoria: "patologias" },
  { titulo: "Relatório fotográfico técnico: como estruturar corretamente", palavraChave: "relatório fotográfico técnico", categoria: "relatorio-fotografico" },
  { titulo: "Perícia de engenharia: diferença entre laudo e perícia judicial", palavraChave: "perícia de engenharia diferença laudo", categoria: "geral" },
  { titulo: "Patologias em edificações: principais manifestações e causas", palavraChave: "patologias em edificações", categoria: "patologias" },
  { titulo: "NBR 15575: o que engenheiros precisam saber sobre desempenho", palavraChave: "NBR 15575 desempenho edificações", categoria: "inspecao-predial" },
  { titulo: "Como precificar um laudo técnico de engenharia", palavraChave: "quanto cobrar laudo técnico engenharia", categoria: "geral" },
  { titulo: "Vistoria pré-obra: por que é essencial antes de qualquer construção", palavraChave: "vistoria pré-obra vizinhança", categoria: "vistoria-cautelar" },
  { titulo: "Recalque de fundação: como identificar e documentar em laudo", palavraChave: "recalque de fundação laudo", categoria: "patologias" },
  { titulo: "Manutenção predial: NBR 5674 e o papel do laudo técnico", palavraChave: "NBR 5674 manutenção predial", categoria: "inspecao-predial" },
  { titulo: "Como engenheiros podem otimizar o tempo na elaboração de laudos", palavraChave: "otimizar tempo elaboração de laudos", categoria: "geral" },
  { titulo: "Eflorescência em alvenaria: causas, diagnóstico e tratamento", palavraChave: "eflorescência em alvenaria", categoria: "patologias" },
];
