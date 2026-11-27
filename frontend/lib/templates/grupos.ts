import type { CampoTemplate, TipoLaudo } from "@/types/laudo";

/**
 * Seções da etapa "Campos específicos" de cada tipo de laudo.
 *
 * Só organiza a TELA: os campos, os ids e o que vai para o PDF continuam
 * definidos em cada template. Campo que não estiver em nenhuma seção cai em
 * "Outras informações", então um campo novo nunca some do formulário.
 */
export interface GrupoCampos {
  id: string;
  titulo: string;
  descricao?: string;
  campos: string[];
}

const DOCUMENTOS: GrupoCampos = {
  id: "documentos",
  titulo: "Documentos",
  descricao: "O que foi consultado para o laudo. Sai em seção própria do documento.",
  campos: ["documentosConsiderados"],
};

export const GRUPOS: Record<TipoLaudo, GrupoCampos[]> = {
  "vistoria-cautelar": [
    {
      id: "escopo",
      titulo: "Escopo da vistoria",
      descricao: "O nível define o que o laudo caracteriza (IBAPE/SP 2025, item 5).",
      campos: ["nivelVistoria", "autorizacaoAcesso", "presentes", "areasNaoAcessadas"],
    },
    {
      id: "imovel",
      titulo: "Imóvel vistoriado",
      campos: [
        "tipoEdificacao",
        "numeroPavimentos",
        "idadeAproximada",
        "usoOcupacao",
        "padraoConstrutivo",
        "caracteristicasConstrutivas",
      ],
    },
    {
      id: "obra",
      titulo: "Obra e croqui",
      descricao: "A obra que motivou a vistoria e a posição dela em relação ao imóvel.",
      campos: ["imovelVistoriado", "distanciaObra", "obraOrigem", "enderecoObra"],
    },
    {
      id: "condicoes",
      titulo: "Condições pré-existentes",
      descricao:
        "O estado do imóvel antes da obra. Tudo o que for marcado como existente precisa de uma constatação com foto na etapa 3.",
      campos: [
        "estadoConservacao",
        "existeFissuras",
        "existeInfiltracoes",
        "existeRecalques",
        "existeOxidacao",
        "existeEflorescencia",
      ],
    },
    DOCUMENTOS,
  ],

  "inspecao-predial": [
    {
      id: "nivel",
      titulo: "Nível da inspeção",
      campos: ["nivelInspecao", "nivelDefinidoPeloContratante", "nivelJustificativa"],
    },
    {
      id: "edificacao",
      titulo: "Edificação",
      campos: [
        "tipoEdificacao",
        "numeroPavimentos",
        "anoConstruct",
        "inicioOcupacao",
        "numeroEdificacoes",
        "numeroUnidades",
        "areaConstruida",
        "tipologiaSistemas",
      ],
    },
    {
      id: "responsaveis",
      titulo: "Responsável legal e equipe",
      campos: ["responsavelLegal", "equipe"],
    },
    {
      id: "sistemas",
      titulo: "Sistemas inspecionados",
      campos: ["sistemasInspecionados", "sistemasNaoInspecionados"],
    },
    {
      id: "documentacao",
      titulo: "Documentação",
      descricao: "Documentos solicitados e disponibilizados (IBAPE 2025, 5.2). O que não foi entregue também é achado.",
      campos: [
        "possuiPlanoManutencao",
        "possuiSPDA",
        "possuiART",
        "documentosSolicitados",
        "documentosAnalisados",
        "analiseDocumentacao",
      ],
    },
    { id: "anamnese", titulo: "Anamnese", campos: ["anamnese"] },
    {
      id: "manutencao",
      titulo: "Avaliação da manutenção",
      descricao: "IBAPE 2025, item 5.7. Só os aspectos respondidos saem no laudo.",
      campos: [
        "manutProgramaSistemas",
        "manutProgramaEquipamentos",
        "manutExecucao",
        "manutAtualizacao",
        "manutAcesso",
        "manutSeguranca",
        "manutNbr5674",
        "manutencaoObservacoes",
      ],
    },
    {
      id: "uso",
      titulo: "Avaliação do uso e próxima inspeção",
      campos: ["usoSistemas", "usoObservacoes", "periodicidadeProximaInspecao"],
    },
  ],

  "laudo-constatacao": [
    {
      id: "objeto",
      titulo: "Objeto da vistoria",
      campos: ["tipoEdificacao", "estrutura", "numeroPavimentos", "idadeAproximada", "areaAproximada"],
    },
    {
      id: "vistoria",
      titulo: "Vistoria",
      campos: ["motivoVistoria", "partesVistoriadas", "metodologiaUtilizada", "condicoesClimaticas"],
    },
    DOCUMENTOS,
  ],

  "laudo-patologias": [
    {
      id: "objeto",
      titulo: "Objeto e manifestações",
      campos: ["tipoEdificacao", "elementoAfetado", "manifestacoesIdentificadas"],
    },
    { id: "anamnese", titulo: "Anamnese", campos: ["anamnese"] },
    {
      id: "investigacao",
      titulo: "Investigação e ensaios",
      campos: ["ensaiosRealizados", "resultadosEnsaios", "normasReferencia"],
    },
    DOCUMENTOS,
  ],

  "relatorio-fotografico": [
    { id: "finalidade", titulo: "Finalidade e abrangência", campos: ["finalidade", "etapaObra", "abrangencia"] },
  ],

  "vistoria-locacao": [
    {
      id: "locacao",
      titulo: "Locação e partes",
      campos: ["finalidadeLocacao", "vistoriaReferencia", "locador", "locatario", "administradora"],
    },
    { id: "imovel", titulo: "Imóvel", campos: ["tipoImovel", "areaPrivativa", "mobiliado"] },
    {
      id: "medidores",
      titulo: "Chaves e medidores",
      descricao: "Saem em seção própria do laudo — é o que encerra discussões sobre consumo e acesso.",
      campos: ["chavesEntregues", "leituraAgua", "leituraEnergia", "leituraGas"],
    },
    { id: "vistoria", titulo: "Vistoria", campos: ["presentes", "areasNaoAcessadas"] },
    DOCUMENTOS,
  ],

  "entrega-obra": [
    { id: "entrega", titulo: "Entrega", campos: ["finalidadeObra", "construtora", "unidade"] },
    { id: "imovel", titulo: "Imóvel", campos: ["tipoImovel", "areaPrivativa"] },
    {
      id: "testes",
      titulo: "Testes e verificações",
      descricao: "Testes de simples funcionamento (NBR 13752:2024, 7.3.3.6.5) e verificações complementares, como percussão e caimento. O que não foi testado vai para as ressalvas.",
      campos: ["testesRealizados", "verificacoesComplementares", "itensNaoTestados"],
    },
    {
      id: "recebimento",
      titulo: "Manual, chaves e medidores",
      campos: ["manualUsoRecebido", "chavesEntregues", "leituraAgua", "leituraEnergia", "leituraGas"],
    },
    { id: "vistoria", titulo: "Vistoria", campos: ["presentes", "areasNaoAcessadas"] },
    DOCUMENTOS,
  ],

  // Tipo legado (oculto na criação); laudos antigos ainda abrem para edição.
  "entrega-imovel": [
    { id: "entrega", titulo: "Entrega", campos: ["motivoEntrega", "tipoImovel", "numeroPavimentos", "areaPrivativa"] },
    {
      id: "estado",
      titulo: "Estado de acabamentos e instalações",
      campos: [
        "pintura",
        "pinturaExterna",
        "piso",
        "tipoPiso",
        "esquadrias",
        "telhado",
        "areaExterna",
        "instalacaoEletrica",
        "instalacaoHidraulica",
      ],
    },
    { id: "medidores", titulo: "Chaves e medidores", campos: ["chavesEntregues", "leituraAgua", "leituraEnergia"] },
    DOCUMENTOS,
  ],
  // Laudo pericial: os dados da identificação. Capítulos e quesitos vêm logo
  // abaixo, no editor próprio (EtapaEspecifica, secoesExtras).
  "laudo-pericial": [
    {
      id: "atuacao",
      titulo: "Atuação e finalidade",
      descricao: "Como você atua nesta perícia e para que ela serve.",
      campos: ["papelPerito", "finalidade"],
    },
    {
      id: "processo",
      titulo: "Processo",
      descricao: "Só quando houver processo judicial, arbitral ou administrativo.",
      campos: ["processo", "juizo", "partes"],
    },
    {
      id: "objeto",
      titulo: "Objeto da perícia",
      campos: ["objetoPericia", "datasEventos"],
    },
  ],
};

export interface SecaoResolvida extends Omit<GrupoCampos, "campos"> {
  campos: CampoTemplate[];
}

/** Seções com os campos do template, na ordem da seção; sobras ao final. */
export function secoesDoTemplate(tipo: TipoLaudo, campos: CampoTemplate[]): SecaoResolvida[] {
  const porId = new Map(campos.map((c) => [c.id, c]));
  const usados = new Set<string>();
  const secoes: SecaoResolvida[] = (GRUPOS[tipo] ?? [])
    .map((g) => ({
      ...g,
      campos: g.campos
        .map((id) => porId.get(id))
        .filter((c): c is CampoTemplate => {
          if (!c || usados.has(c.id)) return false;
          usados.add(c.id);
          return true;
        }),
    }))
    .filter((s) => s.campos.length > 0);
  const sobras = campos.filter((c) => !usados.has(c.id));
  if (sobras.length) {
    secoes.push({ id: "outras", titulo: secoes.length ? "Outras informações" : "Informações", campos: sobras });
  }
  return secoes;
}

/** O campo está respondido (texto não vazio ou ao menos uma opção marcada). */
export function campoPreenchido(valor: unknown): boolean {
  return Array.isArray(valor) ? valor.length > 0 : typeof valor === "string" ? valor.trim() !== "" : valor != null;
}
