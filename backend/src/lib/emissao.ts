import { createHash } from "node:crypto";
import type { Plano } from "@prisma/client";
import { normalizarCriticidade, ROTULO } from "./criticidade.js";

/**
 * Imutabilidade de laudo emitido.
 *
 * Invariante: um número de laudo identifica UM documento, para sempre. Dois
 * arquivos diferentes circulando como "IP-2026-002" é um problema sério — e o
 * retrofit, depois que houver documento assinado na mão de cliente, é
 * arqueologia. Enquanto só existem laudos de teste, é um campo e um if.
 *
 * Como funciona:
 *  1. Na transição para GERADO, congela-se um SNAPSHOT dos dados renderizados
 *     junto com a layoutVersion vigente, dentro de `conteudoGerado.emissao`.
 *     Cabe no JSON que já existe — sem migração.
 *  2. Download de laudo já emitido renderiza a partir do snapshot, não dos
 *     dados vivos. Editar o laudo depois de emitido não altera o documento
 *     que já saiu.
 *  3. Reemitir exige ação explícita e cria REVISÃO (IP-2026-002-R2). A revisão
 *     anterior continua intacta e recuperável.
 *
 *  4. O ARQUIVO emitido é guardado (Supabase Storage, `emissao.pdf`) e o
 *     download o entrega byte a byte. O snapshot continua sendo a fonte para
 *     revisões e para guardar o arquivo de laudos emitidos antes disso.
 */

/**
 * Versão do layout do PDF. INCREMENTAR a cada mudança que altere o documento
 * de forma visível. Gravada na emissão para que se saiba, depois, com qual
 * layout aquele laudo saiu.
 */
/*
 * v4: o PDF imprime todo campo que o perito preencheu, em qualquer plano (o
 * plano limita a redação automática, não o documento); textos fixos sem
 * afirmações não verificadas (textosFixos v2). Emissões < 4 seguem a regra antiga.
 * v5: sumário com o título de cada anomalia e sem "Anexo Fotográfico" no layout
 * atual (as fotos ficam nas fichas). Emissões < 5 mantêm o sumário com que saíram.
 * v6: cada tipo segue o perfil da sua modalidade (lib/modalidade.ts): constatação,
 * cautelar, entrega e relatório fotográfico sem diagnóstico/causa/recomendação e
 * sem plano de prioridades, grau de risco opcional, itens rotulados "Constatação"
 * ou "Registro". Emissões < 6 mantêm o esqueleto da inspeção predial.
 * v7: itens mínimos da NBR 13752:2024 — identificação com solicitante e objeto
 * distintos e o profissional com graduação, seção "Documentos Considerados",
 * ressalvas escritas conforme o tipo e os métodos informados (lib/limitacoes.ts).
 * v8: classificação das ocorrências quanto à origem (inspeção predial, IBAPE
 * 2025) e à natureza (patologias, NBR 13752:2024, 7.3.3.4.5), seções de
 * anamnese e de resultados de ensaios, metodologia das patologias conforme o
 * que foi feito (lib/classificacao.ts).
 * v9: data e hora de cada foto na legenda (EXIF lido no aparelho antes da
 * compressão, ou informada pelo perito).
 * v10: cautelar conforme a Norma de Vistoria Cautelar de Vizinhança do
 * IBAPE/SP (2025) — nível de vistoria, croqui com imóvel e obra, estado de
 * conservação e padrão construtivo na escala do IBAPE/SP, uso e ocupação,
 * autorização de acesso e ressalvas de abrangência.
 * v11: inspeção predial conforme a Norma de Inspeção Predial do IBAPE (2025)
 * — patamares de prioridade no lugar do grau de risco, documentos solicitados
 * e disponibilizados, sistemas não inspecionados, avaliação da manutenção e do
 * uso, responsável legal, equipe, periodicidade da próxima inspeção
 * (lib/inspecao2025.ts). O nível de inspeção é mantido.
 * v12: identidade de cada tipo — nomes de item e de seção próprios ("Ambiente"
 * na locação, "Ocorrência" na entrega de obra, "Manifestações Patológicas"...),
 * índice dos registros no relatório fotográfico, seções "Medidores e Chaves"
 * (locação e entrega de obra) e "Testes de Funcionamento" (entrega de obra).
 * v13: croqui da cautelar com V e O posicionados pelo perito; caracterização
 * da cautelar agrupada (imóvel, obra, vistoria); quadro-resumo sem a coluna
 * "Sistema" quando nenhum item a tem; áreas não acessadas só nas Ressalvas;
 * ressalva de documentação coerente com os documentos considerados.
 * v14: CREA e ART sem a sigla repetida; local que repete o título sai do
 * quadro-resumo e da ficha; relatório fotográfico como "relatório" e com
 * ressalvas próprias; locação sem as ressalvas de desempenho e NBR 5674;
 * falha numerada como "Falha" na inspeção e nas patologias; critério de grau
 * de risco declarado como baseado no IBAPE (2012); metodologia da constatação
 * com os métodos marcados; anexos da cautelar (termo de autorização e ART).
 * v15: identidade do PDF no plano Profissional+ (cor da marca, nome e contatos
 * no cabeçalho e no rodapé — lib/identidade.ts); entrega de obra com
 * verificações complementares (percussão, caimento) na seção de testes.
 * v16: fotos do PDF pedidas ao Cloudinary com no máximo 1600 px no lado maior
 * (lib/fotoPdf.ts) — o Chrome do PDF estourava a memória do servidor.
 * v17: texto dos itens com parágrafos e quebras de linha; fotos do PDF com no
 * máximo 1200 px e qualidade 80 (PDF de 73 fotos: 28,7 MB → 18,2 MB).
 * v18: texto do perito com subtítulos numerados, listas e tabelas (coladas do
 * Word, separadas por TAB) — lib/textoFormatado.ts. Texto com marcações para
 * completar ("[preencher]", "[data]"...) não é emitido.
 * v19: tipo Laudo Pericial (lib/pericial.ts) — capítulos do perito, ocorrências
 * classificadas, quesitos respondidos, anexos fotográficos numerados (Figura I.1),
 * relação de anexos e encerramento. Os demais tipos não mudam.
 * v20: cabeçalho em nome próprio vira timbre profissional — nome em tamanho de
 * texto, com formação e registro embaixo. O nome sozinho e em destaque parecia
 * o título do documento. Em nome da empresa, o cabeçalho não muda.
 */
export const LAYOUT_VERSION = 20;

/**
 * Versão da escala de grau de risco vigente na emissão.
 * 1 = escala anterior do produto (baixa/media/alta/critica), sem base normativa.
 * 2 = escala da Norma IBAPE 2012 (minimo/medio/critico).
 */
export const ESCALA_VERSAO = 2;

/**
 * O snapshot garante estabilidade dos DADOS, não dos BYTES: renderizar de novo
 * em outro deploy pode sair diferente. Por isso o arquivo emitido é guardado
 * (`Emissao.pdf`). Enquanto um laudo não tiver o arquivo guardado (storage fora
 * do ar na emissão, ou laudo emitido antes disso), o download renderiza do
 * snapshot e guarda o resultado — a partir daí, os bytes ficam fixos.
 */
export const LIMITE_SNAPSHOT =
  "Sem Emissao.pdf, o documento é renderizado do snapshot (dados fixos, bytes não).";

/** Arquivo PDF emitido, guardado no Supabase Storage (bucket privado). */
export interface PdfGuardado {
  /** Caminho dentro do bucket: `<laudoId>/R<revisao>-<epoch>.pdf`. */
  caminho: string;
  bytes: number;
  sha256: string;
  guardadoEm: string;
}

/** Campos do laudo que definem o documento. Nada de metadados de IA. */
export interface DadosEmissao {
  cliente: unknown;
  cpfCnpj: unknown;
  endereco: unknown;
  dataVistoria: unknown;
  numeroLaudo: unknown;
  tipo: unknown;
  latitude: unknown;
  longitude: unknown;
  imagemMapa: unknown;
  respostasTemplate: unknown;
  observacoes: unknown;
  conteudoGerado: unknown;
}

/** Perfil de quem assinou, como estava no momento da emissão. */
export interface EmitenteCongelado {
  nome: string | null;
  crea: string | null;
  /** Graduação de quem assina (NBR 13752:2024). Ausente em emissões antigas. */
  formacao?: string | null;
  logoUrl: string | null;
  carimboUrl: string | null;
  empresaNome: string | null;
  empresaCnpj: string | null;
  empresaRegistro: string | null;
  emitirComoEmpresa: boolean;
  /** Identidade do PDF (v15). Ausentes em emissões anteriores. */
  corMarca?: string | null;
  contatoTelefone?: string | null;
  contatoEmail?: string | null;
  contatoSite?: string | null;
  contatoEndereco?: string | null;
}

export interface Emissao {
  layoutVersion: number;
  emitidoEm: string;
  /** 1 na primeira emissão; 2+ em revisões. */
  revisao: number;
  /** Número exibido no documento: o original na revisão 1, com sufixo depois. */
  numeroExibido: string;
  /** sha256 do snapshot — detecta adulteração e compara revisões. */
  hash: string;
  snapshot: DadosEmissao;
  /**
   * Plano e perfil do signatário NO MOMENTO da emissão.
   *
   * O snapshot congelava os dados do laudo, mas o renderizador lia o plano e o
   * perfil ao vivo: um laudo emitido como Perito, baixado de novo depois de um
   * cancelamento, saía sem causa provável e com marca d'água; trocar a logo
   * mudava todos os laudos antigos. Mesmo número, documento diferente.
   *
   * Ficam FORA de `snapshot` de propósito: o hash é comparado com os dados
   * vivos do laudo (que não carregam o usuário) para detectar edição posterior.
   *
   * Ausentes nas emissões anteriores a esta correção — nelas o renderizador
   * cai no plano e no perfil atuais, como sempre fez.
   */
  plano?: Plano;
  emitente?: EmitenteCongelado;
  /**
   * Arquivo guardado. Fica FORA do snapshot (e do hash) pelo mesmo motivo do
   * emitente. Ausente se o storage falhou na emissão — o download guarda depois.
   */
  pdf?: PdfGuardado;
}

const CAMPOS: (keyof DadosEmissao)[] = [
  "cliente",
  "cpfCnpj",
  "endereco",
  "dataVistoria",
  "numeroLaudo",
  "tipo",
  "latitude",
  "longitude",
  "imagemMapa",
  "respostasTemplate",
  "observacoes",
  "conteudoGerado",
];

/** Serialização estável: chaves ordenadas, para o hash não depender da ordem. */
function estavel(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(estavel);
  if (v && typeof v === "object" && !(v instanceof Date)) {
    const o = v as Record<string, unknown>;
    const saida: Record<string, unknown> = {};
    for (const k of Object.keys(o).sort()) saida[k] = estavel(o[k]);
    return saida;
  }
  if (v instanceof Date) return v.toISOString();
  return v;
}

export function hashSnapshot(dados: DadosEmissao): string {
  return createHash("sha256").update(JSON.stringify(estavel(dados))).digest("hex");
}

/**
 * Congela o RÓTULO do grau de risco, não só a chave.
 *
 * O snapshot guardava `criticidade: "medio"`. Se a escala mudar, o
 * renderizador mapearia a chave antiga pela tabela nova e o laudo já emitido
 * mudaria de vocabulário sozinho — reclassificação retroativa silenciosa.
 * Com `criticidadeLabel` gravado, o documento imprime para sempre o termo que
 * o perito viu e assinou.
 */
function congelarRotulos(observacoes: unknown): unknown {
  if (!Array.isArray(observacoes)) return observacoes;
  return observacoes.map((o) => {
    if (!o || typeof o !== "object") return o;
    const obs = o as Record<string, unknown>;
    const c = normalizarCriticidade(obs.criticidade);
    if (!c) return obs;
    return {
      ...obs,
      criticidadeLabel: obs.criticidadeLabel ?? ROTULO[c],
      escalaVersao: obs.escalaVersao ?? ESCALA_VERSAO,
    };
  });
}

export function montarSnapshot(laudo: Record<string, unknown>): DadosEmissao {
  const s = {} as DadosEmissao;
  for (const c of CAMPOS) {
    if (c === "observacoes") {
      s[c] = congelarRotulos(laudo.observacoes);
      continue;
    }
    // `conteudoGerado.emissao` não entra no próprio snapshot (auto-referência).
    if (c === "conteudoGerado") {
      const g = (laudo.conteudoGerado ?? null) as Record<string, unknown> | null;
      if (g) {
        const { emissao: _ignorado, ...resto } = g;
        s[c] = resto;
      } else {
        s[c] = null;
      }
      continue;
    }
    s[c] = laudo[c as string] as unknown;
  }
  return s;
}

/** Sufixo de revisão. A revisão 1 mantém o número original, sem sufixo. */
export function numeroComRevisao(numero: string, revisao: number): string {
  return revisao <= 1 ? numero : `${numero}-R${revisao}`;
}

/** Lê a emissão gravada, se houver. Laudo antigo (pré-regra) devolve null. */
export function emissaoDe(
  conteudoGerado: unknown,
): Emissao | null {
  const g = conteudoGerado as { emissao?: Emissao } | null | undefined;
  const e = g?.emissao;
  if (!e || typeof e.revisao !== "number" || !e.snapshot) return null;
  return e;
}

/**
 * Monta o registro de emissão. `revisaoAnterior` vem do laudo (0 se nunca
 * emitido) — a nova revisão é sempre a seguinte, nunca sobrescreve.
 */
/**
 * `plano` é obrigatório: se fosse opcional, um chamador que esquecesse de
 * passá-lo reabriria em silêncio o defeito de o documento mudar com o plano.
 */
export function registrarEmissao(
  laudo: Record<string, unknown>,
  revisaoAnterior: number,
  plano: Plano,
): Emissao {
  const snapshot = montarSnapshot(laudo);
  const revisao = revisaoAnterior + 1;
  const u = (laudo.usuario ?? null) as Partial<EmitenteCongelado> | null;
  return {
    layoutVersion: LAYOUT_VERSION,
    emitidoEm: new Date().toISOString(),
    revisao,
    numeroExibido: numeroComRevisao(String(laudo.numeroLaudo ?? ""), revisao),
    hash: hashSnapshot(snapshot),
    snapshot,
    plano,
    ...(u
      ? {
          emitente: {
            nome: u.nome ?? null,
            crea: u.crea ?? null,
            formacao: u.formacao ?? null,
            logoUrl: u.logoUrl ?? null,
            carimboUrl: u.carimboUrl ?? null,
            empresaNome: u.empresaNome ?? null,
            empresaCnpj: u.empresaCnpj ?? null,
            empresaRegistro: u.empresaRegistro ?? null,
            emitirComoEmpresa: Boolean(u.emitirComoEmpresa),
            corMarca: u.corMarca ?? null,
            contatoTelefone: u.contatoTelefone ?? null,
            contatoEmail: u.contatoEmail ?? null,
            contatoSite: u.contatoSite ?? null,
            contatoEndereco: u.contatoEndereco ?? null,
          },
        }
      : {}),
  };
}

/** Plano com que o documento deve ser renderizado: o da emissão, se houver. */
export function planoParaRender(laudo: { conteudoGerado?: unknown }, planoAtual: Plano): Plano {
  return emissaoDe(laudo.conteudoGerado)?.plano ?? planoAtual;
}

/**
 * Data impressa no encerramento do documento: a da emissão.
 * Antes era `new Date()` — cada novo download de um laudo emitido saía datado
 * do dia do download.
 */
export function dataDaEmissao(conteudoGerado: unknown): Date {
  const e = emissaoDe(conteudoGerado);
  return e ? new Date(e.emitidoEm) : new Date();
}

/**
 * Dados a renderizar: o snapshot congelado, se o laudo já foi emitido; os
 * dados vivos, caso contrário. É o que impede que editar um laudo emitido
 * mude o documento que já circulou.
 */
export function dadosParaRender<T extends Record<string, unknown>>(
  laudo: T,
  emitido: boolean,
): T {
  if (!emitido) return laudo;
  const e = emissaoDe(laudo.conteudoGerado);
  if (!e) return laudo; // laudo antigo, sem snapshot: renderiza como sempre
  return {
    ...laudo,
    ...e.snapshot,
    // Perfil de quem assinou, como estava na emissão — não o de hoje.
    ...(e.emitente ? { usuario: { ...((laudo.usuario as object) ?? {}), ...e.emitente } } : {}),
    // Preserva a emissão para o renderizador saber o número e a data.
    conteudoGerado: { ...(e.snapshot.conteudoGerado as object), emissao: e },
  } as unknown as T;
}
