import type { TipoLaudo } from "@prisma/client";

// Espelha os labels dos campos da Etapa 2 (frontend/lib/templates) para
// renderizar a "Caracterização da Edificação" no PDF/DOCX.
export interface CampoLabel {
  id: string;
  label: string;
  multiline?: boolean; // textarea — preservar quebras de linha
}

export const CAMPOS_POR_TIPO: Record<TipoLaudo, CampoLabel[]> = {
  // Os dados da perícia saem na identificação (pdf.ts, pericialIdent) e o
  // resto vem dos capítulos do perito.
  LAUDO_PERICIAL: [],
  LAUDO_CONSTATACAO: [
    { id: "tipoEdificacao", label: "Tipo de edificação" },
    { id: "numeroPavimentos", label: "Número de pavimentos" },
    { id: "idadeAproximada", label: "Idade aproximada da edificação (anos)" },
    { id: "areaAproximada", label: "Área aproximada (m²)" },
    { id: "estrutura", label: "Sistema estrutural" },
    { id: "motivoVistoria", label: "Motivo da vistoria", multiline: true },
    { id: "partesVistoriadas", label: "Partes da edificação vistoriadas" },
    { id: "metodologiaUtilizada", label: "Metodologia utilizada" },
    { id: "condicoesClimaticas", label: "Condições climáticas no momento da vistoria" },
    { id: "documentosConsiderados", label: "Documentos considerados", multiline: true },
  ],
  VISTORIA_CAUTELAR: [
    // Nível de vistoria tem seção própria no laudo (IBAPE/SP 2025, item 5).
    { id: "nivelVistoria", label: "Nível de vistoria" },
    { id: "imovelVistoriado", label: "Relação do imóvel com a obra" },
    { id: "enderecoObra", label: "Endereço da obra" },
    { id: "caracteristicasConstrutivas", label: "Características construtivas", multiline: true },
    { id: "padraoConstrutivo", label: "Padrão construtivo (IBAPE/SP)" },
    { id: "estadoConservacao", label: "Estado de conservação (IBAPE/SP)" },
    { id: "usoOcupacao", label: "Uso e ocupação" },
    { id: "autorizacaoAcesso", label: "Autorização de acesso ao imóvel" },
    { id: "tipoEdificacao", label: "Tipo de edificação" },
    { id: "numeroPavimentos", label: "Número de pavimentos" },
    { id: "idadeAproximada", label: "Idade aproximada (anos)" },
    { id: "obraOrigem", label: "Descrição da obra que motivou a vistoria", multiline: true },
    { id: "distanciaObra", label: "Distância estimada até a obra (metros)" },
    { id: "estadoGeral", label: "Estado geral de conservação" },
    { id: "existeFissuras", label: "Existência de fissuras/trincas pré-existentes" },
    { id: "existeInfiltracoes", label: "Existência de infiltrações/umidade" },
    { id: "existeRecalques", label: "Indícios de recalques/movimentações" },
    { id: "existeOxidacao", label: "Oxidação/corrosão em elementos metálicos" },
    { id: "existeEflorescencia", label: "Eflorescências/manchas" },
    { id: "areasNaoAcessadas", label: "Áreas não acessadas durante a vistoria", multiline: true },
    { id: "presentes", label: "Pessoas presentes durante a vistoria", multiline: true },
    { id: "documentosConsiderados", label: "Documentos considerados", multiline: true },
  ],
  INSPECAO_PREDIAL: [
    { id: "nivelInspecao", label: "Nível de inspeção predial" },
    { id: "nivelJustificativa", label: "Justificativa do nível adotado", multiline: true },
    { id: "nivelDefinidoPeloContratante", label: "Nível determinado pelo contratante" },
    // Campo da escala antiga. Mantido só para que laudos gravados antes da
    // correção continuem legíveis — não é mais oferecido no formulário.
    { id: "grauRisco", label: "Grau de risco geral da edificação (escala anterior)" },
    { id: "tipoEdificacao", label: "Tipo de edificação" },
    { id: "numeroPavimentos", label: "Número de pavimentos" },
    { id: "anoConstruct", label: "Idade aproximada da edificação (anos)" },
    { id: "possuiPlanoManutencao", label: "Possui Plano de Manutenção (NBR 5674)" },
    { id: "possuiSPDA", label: "Possui SPDA (Para-raios) — NBR 5419" },
    { id: "possuiART", label: "Possui ART de manutenção atualizada" },
    { id: "sistemasInspecionados", label: "Sistemas inspecionados" },
    // Campo descontinuado. Mantido no mapa apenas para que laudos gravados
    // antes da remoção continuem legíveis; não é mais coletado nem impresso.
    { id: "anomaliasUrgentes", label: "Anomalias de atendimento urgente (campo descontinuado)", multiline: true },
    { id: "documentosAnalisados", label: "Documentos analisados" },
    { id: "anamnese", label: "Anamnese", multiline: true },
    // IBAPE 2025 (v11). Descrição do empreendimento (5.9-b) na caracterização;
    // os demais têm seção própria no laudo.
    { id: "inicioOcupacao", label: "Início da ocupação (mês/ano)" },
    { id: "numeroEdificacoes", label: "Número de edificações" },
    { id: "numeroUnidades", label: "Número de unidades privativas" },
    { id: "areaConstruida", label: "Área construída (m²)" },
    { id: "tipologiaSistemas", label: "Tipologia dos principais sistemas construtivos", multiline: true },
    { id: "responsavelLegal", label: "Responsável legal pela edificação" },
    { id: "equipe", label: "Equipe da inspeção", multiline: true },
    { id: "documentosSolicitados", label: "Documentos solicitados" },
    { id: "analiseDocumentacao", label: "Análise da documentação", multiline: true },
    { id: "sistemasNaoInspecionados", label: "Sistemas não inspecionados", multiline: true },
    { id: "manutencaoObservacoes", label: "Avaliação da manutenção — observações", multiline: true },
    { id: "usoSistemas", label: "Uso dos sistemas construtivos" },
    { id: "usoObservacoes", label: "Avaliação do uso — observações", multiline: true },
    { id: "periodicidadeProximaInspecao", label: "Periodicidade recomendada para nova inspeção" },
  ],
  ENTREGA_IMOVEL: [
    { id: "motivoEntrega", label: "Finalidade da vistoria" },
    { id: "tipoImovel", label: "Tipo de imóvel" },
    { id: "numeroPavimentos", label: "Número de pavimentos do imóvel" },
    { id: "areaPrivativa", label: "Área privativa (m²)" },
    { id: "pintura", label: "Estado da pintura interna" },
    { id: "pinturaExterna", label: "Estado da pintura externa / fachada" },
    { id: "piso", label: "Estado dos pisos" },
    { id: "tipoPiso", label: "Tipo de piso predominante" },
    { id: "esquadrias", label: "Estado das esquadrias (portas e janelas)" },
    { id: "instalacaoEletrica", label: "Instalações elétricas" },
    { id: "instalacaoHidraulica", label: "Instalações hidráulicas" },
    { id: "telhado", label: "Cobertura/Telhado" },
    { id: "areaExterna", label: "Área externa / jardim / garagem" },
    { id: "chavesEntregues", label: "Chaves entregues", multiline: true },
    { id: "leituraAgua", label: "Leitura do hidrômetro" },
    { id: "leituraEnergia", label: "Leitura do medidor de energia" },
    { id: "documentosConsiderados", label: "Documentos considerados", multiline: true },
  ],
  VISTORIA_LOCACAO: [
    { id: "finalidadeLocacao", label: "Finalidade da vistoria" },
    // Locador, locatário e administradora saem na identificação do laudo.
    { id: "locador", label: "Locador" },
    { id: "locatario", label: "Locatário" },
    { id: "administradora", label: "Imobiliária / administradora" },
    { id: "vistoriaReferencia", label: "Vistoria de entrada de referência" },
    { id: "tipoImovel", label: "Tipo de imóvel" },
    { id: "areaPrivativa", label: "Área privativa (m²)" },
    { id: "mobiliado", label: "Mobília" },
    { id: "chavesEntregues", label: "Chaves e controles", multiline: true },
    { id: "leituraAgua", label: "Leitura do hidrômetro" },
    { id: "leituraEnergia", label: "Leitura do medidor de energia" },
    { id: "leituraGas", label: "Leitura do medidor de gás" },
    { id: "presentes", label: "Pessoas presentes durante a vistoria", multiline: true },
    { id: "areasNaoAcessadas", label: "Áreas não acessadas durante a vistoria", multiline: true },
    { id: "documentosConsiderados", label: "Documentos considerados", multiline: true },
  ],
  ENTREGA_OBRA: [
    { id: "finalidadeObra", label: "Objeto da entrega" },
    { id: "construtora", label: "Construtora / responsável pela obra" },
    { id: "unidade", label: "Unidade" },
    { id: "tipoImovel", label: "Tipo de imóvel" },
    { id: "areaPrivativa", label: "Área privativa (m²)" },
    { id: "testesRealizados", label: "Testes de simples funcionamento realizados" },
    { id: "verificacoesComplementares", label: "Verificações complementares realizadas" },
    { id: "itensNaoTestados", label: "Instalações e equipamentos não testados", multiline: true },
    { id: "manualUsoRecebido", label: "Manual de uso, operação e manutenção entregue (NBR 14037)" },
    { id: "chavesEntregues", label: "Chaves e controles", multiline: true },
    { id: "leituraAgua", label: "Leitura do hidrômetro" },
    { id: "leituraEnergia", label: "Leitura do medidor de energia" },
    { id: "leituraGas", label: "Leitura do medidor de gás" },
    { id: "presentes", label: "Pessoas presentes durante a vistoria", multiline: true },
    { id: "areasNaoAcessadas", label: "Áreas não acessadas durante a vistoria", multiline: true },
    { id: "documentosConsiderados", label: "Documentos considerados", multiline: true },
  ],
  RELATORIO_FOTOGRAFICO: [
    { id: "finalidade", label: "Finalidade do relatório", multiline: true },
    { id: "etapaObra", label: "Etapa / fase (se for obra)" },
    { id: "abrangencia", label: "Abrangência do relatório" },
  ],
  LAUDO_PATOLOGIAS: [
    { id: "tipoEdificacao", label: "Tipo de edificação" },
    { id: "elementoAfetado", label: "Elemento(s) afetado(s)" },
    { id: "manifestacoesIdentificadas", label: "Manifestações patológicas identificadas" },
    // grauDeterioracao e hipoteseCausa saíram do formulário na v8 (sem base
    // normativa; a origem passou a ser classificada por ocorrência). Ficam
    // aqui para os laudos que já os têm.
    { id: "grauDeterioracao", label: "Grau de deterioração geral" },
    { id: "hipoteseCausa", label: "Hipótese de causa principal" },
    { id: "anamnese", label: "Anamnese", multiline: true },
    { id: "resultadosEnsaios", label: "Resultados dos ensaios", multiline: true },
    { id: "ensaiosRealizados", label: "Ensaios e métodos utilizados" },
    { id: "normasReferencia", label: "Normas de referência" },
    { id: "documentosConsiderados", label: "Documentos considerados", multiline: true },
  ],
};

/** Valor formatado de um campo específico (string vazia se não preenchido). */
export function valorResposta(
  respostas: Record<string, unknown> | null | undefined,
  id: string,
): string {
  const v = respostas?.[id];
  if (v == null) return "";
  if (Array.isArray(v)) return v.join(", ");
  return String(v).trim();
}

/** Retorna [label, valorFormatado, multiline] dos campos preenchidos. */
export function camposPreenchidos(
  tipo: TipoLaudo,
  respostas: Record<string, unknown> | null | undefined,
  excluir: string[] = [],
): { id: string; label: string; valor: string; multiline: boolean }[] {
  if (!respostas) return [];
  const campos = CAMPOS_POR_TIPO[tipo] ?? [];
  const out: { id: string; label: string; valor: string; multiline: boolean }[] = [];
  for (const c of campos) {
    if (excluir.includes(c.id)) continue;
    const v = respostas[c.id];
    if (v == null) continue;
    if (Array.isArray(v)) {
      if (v.length === 0) continue;
      out.push({ id: c.id, label: c.label, valor: v.join(", "), multiline: false });
    } else {
      const s = String(v).trim();
      if (!s) continue;
      out.push({ id: c.id, label: c.label, valor: s, multiline: Boolean(c.multiline) });
    }
  }
  return out;
}
