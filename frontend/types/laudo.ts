export type TipoLaudo =
  | "laudo-constatacao"
  | "vistoria-cautelar"
  | "inspecao-predial"
  | "entrega-imovel"
  | "relatorio-fotografico"
  | "laudo-patologias"
  | "vistoria-locacao"
  | "entrega-obra"
  | "laudo-pericial";

/** Grau de risco — Norma IBAPE (2012), itens 4.4 e 12. */
export type Criticidade = "critico" | "medio" | "minimo";

export type Plano = "GRATUITO" | "PROFISSIONAL" | "PERITO";

export interface ObservacaoItem {
  id: string;
  /** Título escrito pelo perito. Nunca gerado por IA. */
  titulo?: string;
  texto: string; // O que o engenheiro escreveu
  textoEnriquecido?: string;
  diagnostico?: string;
  causa?: string;
  criticidade?: Criticidade;
  /**
   * Quem decidiu a criticidade. 'ia' = sugestão ainda não confirmada pelo
   * perito — o export exige confirmação. Ausente em laudos antigos.
   */
  criticidadeOrigem?: "ia" | "perito";
  recomendacao?: string;
  /** Prazo escrito pelo perito; sobrepõe o padrão da criticidade. */
  prazoIntervencao?: string;
  /** Classificação quanto à origem e à natureza (lib/classificacao.ts). */
  origem?: import("@/lib/classificacao").Origem;
  natureza?: import("@/lib/classificacao").Natureza;
  referenciaNBR?: string; // Só no plano Perito
  /** Laudo pericial: item que é anexo fotográfico (não ocorrência). */
  papel?: "anexo";
  /** Anexo com documento em PDF, juntado ao fim do laudo emitido. */
  documento?: { caminho: string; nome: string; bytes: number; paginas: number };
  /** Foto principal. Campo antigo, mantido para laudos já gravados. */
  imagemUrl?: string;
  legenda?: string;
  /** Fotos adicionais, na ordem em que aparecem no laudo. */
  /** Data e hora da foto principal (EXIF ou informada), "AAAA-MM-DDTHH:MM:SS". */
  dataFoto?: string;
  imagens?: { url: string; legenda?: string; data?: string }[];

  /** Contexto estruturado informado pelo perito — entra no prompt da IA. */
  ambiente?: string;
  sistema?: string;
  extensao?: string;

  /** Perguntas da IA ao perito. Uso interno: nunca entra no PDF. */
  informacoesFaltantes?: string[];
  normasAplicaveis?: string[];
  /** Metadados da geração, para diagnóstico e comparação de modelos. */
  aiModelUsed?: string;
  aiPromptVersion?: string;
  /** Caiu para um modelo menor: o trecho merece revisão extra. */
  qualidadeDegradada?: boolean;
}

export interface DadosGerais {
  cliente: string;
  cpfCnpj?: string;
  endereco: string;
  latitude?: number;
  longitude?: number;
  imagemMapa?: string;
  dataVistoria: string;
  crea: string;
  nomeEngenheiro: string;
}

export interface Laudo {
  id: string;
  tipo: TipoLaudo;
  dadosGerais: DadosGerais;
  respostasTemplate: Record<string, string>;
  observacoes: ObservacaoItem[];
  status: "rascunho" | "gerado" | "finalizado";
  criadoEm: string;
}

export type TipoCampo =
  | "texto"
  | "select"
  | "multiselect"
  | "radio"
  | "textarea"
  | "numero"
  /** Lista de itens (uma caixa por item); gravada como texto, um por linha. */
  | "lista";

export interface CampoTemplate {
  id: string;
  label: string;
  tipo: TipoCampo;
  opcoes?: string[];
  obrigatorio: boolean;
  placeholder?: string;
  ajuda?: string; // Dica para o engenheiro
  /** Explicação de cada opção (radio), exibida dentro da própria opção. */
  descricoes?: Record<string, string>;
  /** Faixa válida para campos numéricos — validada inline, não só no submit. */
  min?: number;
  max?: number;
}

export type ConteudoSecao =
  | "fixo"
  | "template"
  | "observacoes"
  | "fotos"
  | "assinatura";

export interface SecaoPDF {
  id: string;
  titulo: string;
  conteudo: ConteudoSecao;
  textoFixo?: string;
}

// Enum de tipo conforme o Prisma/banco
export type TipoLaudoEnum =
  | "LAUDO_CONSTATACAO"
  | "VISTORIA_CAUTELAR"
  | "INSPECAO_PREDIAL"
  | "ENTREGA_IMOVEL"
  | "RELATORIO_FOTOGRAFICO"
  | "LAUDO_PATOLOGIAS"
  | "VISTORIA_LOCACAO"
  | "ENTREGA_OBRA"
  | "LAUDO_PERICIAL";

export type StatusLaudo = "RASCUNHO" | "GERADO" | "FINALIZADO";

// Representação do laudo persistido (resposta do backend)
export interface LaudoDB {
  id: string;
  tipo: TipoLaudoEnum;
  status: StatusLaudo;
  cliente: string;
  cpfCnpj?: string | null;
  endereco: string;
  latitude?: number | null;
  longitude?: number | null;
  imagemMapa?: string | null;
  dataVistoria: string;
  numeroLaudo?: string | null;
  respostasTemplate?: Record<string, unknown> | null;
  observacoes?: ObservacaoItem[] | null;
  conteudoGerado?: {
    conclusao?: string;
    /** Ressalvas do perito; substituem o texto padrão por completo. */
    limitacoes?: string;
    /** Ids de constatações documentais que o perito removeu do laudo. */
    constatacoesRemovidas?: string[];
    artRrt?: string;
    /** Registro de emissão — escrito só pelo backend, nunca pelo formulário. */
    emissao?: { revisao: number; numeroExibido: string; layoutVersion: number };
  } | null;
  criadoEm: string;
  atualizadoEm: string;
  /** O que este laudo permite (oferta de 12/2026): assinatura, teste ou avulso. */
  acesso?: import("./oferta").AcessoLaudo;
  /**
   * Presente quando o laudo já foi emitido. O download serve o documento
   * congelado; `divergeDoAtual` diz se o perito editou depois disso.
   * Campo derivado pelo backend, não persistido.
   */
  emitido?: {
    revisao: number;
    emitidoEm: string;
    numeroExibido: string;
    divergeDoAtual: boolean;
    /** Até quando as fotos originais ficam guardadas (null em laudos antigos). */
    fotosGuardadasAte?: string | null;
    /** Preenchido quando o prazo venceu e as fotos foram apagadas. */
    fotosRemovidasEm?: string | null;
  } | null;
}

export interface Template {
  tipo: TipoLaudo;
  nome: string;
  /**
   * Fora da lista de novos laudos. Os laudos já criados com o tipo continuam
   * abrindo e emitindo normalmente.
   */
  oculto?: boolean;
  descricao: string;
  icone: string;
  campos: CampoTemplate[];
  estruturaPDF: SecaoPDF[];
}
