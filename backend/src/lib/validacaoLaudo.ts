import { conclusaoEstaStale } from "./conclusao.js";
import type { TipoLaudo } from "@prisma/client";
import { normalizarCriticidade } from "./criticidade.js";
import { PERFIL, rotuloNumerado } from "./modalidade.js";
import { ehNatureza, ORIGENS_POR_TIPO } from "./classificacao.js";
import { marcacoesEm } from "./textoProvisorio.js";
import { ehAnexo, lerCapitulos, lerQuesitos, numerosNaParte, romano, rotuloQuesito } from "./pericial.js";

/**
 * Guard de consistência do export.
 *
 * Impede que saia um PDF assinado internamente contraditório. Cada problema
 * aponta a anomalia ou o trecho exato — mensagem acionável, não erro genérico.
 */

export type CodigoProblema =
  | "CONCLUSAO_DESATUALIZADA"
  | "CRITICIDADE_AUSENTE"
  | "CRITICIDADE_NAO_CONFIRMADA"
  | "CONCLUSAO_CLASSIFICA_RISCO"
  | "DETERIORACAO_INCOERENTE"
  | "ORIGEM_AUSENTE"
  | "NATUREZA_AUSENTE"
  | "TEXTO_PROVISORIO"
  | "QUESITO_SEM_RESPOSTA";

export interface ProblemaValidacao {
  codigo: CodigoProblema;
  mensagem: string;
  /** Índice (1-based) da anomalia, quando o problema é de uma delas. */
  anomalia?: number;
}

export interface ObservacaoValidavel {
  id?: unknown;
  texto?: unknown;
  textoEnriquecido?: unknown;
  criticidade?: unknown;
  criticidadeOrigem?: unknown;
  sistema?: unknown;
  origem?: unknown;
  natureza?: unknown;
  titulo?: unknown;
  diagnostico?: unknown;
  causa?: unknown;
  recomendacao?: unknown;
  legenda?: unknown;
  imagens?: unknown;
}

/** Textos de um item que vão para o documento (para a busca de marcações). */
function textosDoItem(o: ObservacaoValidavel): unknown[] {
  const legendas = Array.isArray(o?.imagens) ? o.imagens.map((im) => (im as { legenda?: unknown })?.legenda) : [];
  return [o?.titulo, o?.texto, o?.textoEnriquecido, o?.diagnostico, o?.causa, o?.recomendacao, o?.legenda, ...legendas];
}

/**
 * Todos os textos dos campos do modelo, em qualquer profundidade: listas e,
 * no laudo pericial, capítulos e quesitos (objetos dentro de listas).
 */
function textosDasRespostas(r: unknown, profundidade = 0): string[] {
  if (profundidade > 4 || r == null) return [];
  if (typeof r === "string") return [r];
  if (Array.isArray(r)) return r.flatMap((v) => textosDasRespostas(v, profundidade + 1));
  if (typeof r === "object") return Object.values(r as Record<string, unknown>).flatMap((v) => textosDasRespostas(v, profundidade + 1));
  return [];
}

const mensagemMarcacoes = (onde: string, achados: string[]) =>
  `${onde}: há marcações para completar (${achados.slice(0, 3).join(", ")}). Complete ou apague antes de emitir — elas sairiam no documento assinado.`;

export interface LaudoValidavel {
  status: string;
  observacoes: ObservacaoValidavel[] | null | undefined;
  conteudoGerado?: { conclusao?: string } | null;
  conclusaoSourceHash?: string | null;
  tipo?: string;
  respostasTemplate?: unknown;
}

/**
 * Laudo de Patologias tem uma escala própria, de deterioração GERAL
 * (Baixo/Médio/Alto/Crítico), distinta do grau de risco de cada anomalia
 * (IBAPE: Crítico/Médio/Mínimo). As duas podem divergir com razão — uma
 * anomalia crítica não estrutural numa edificação de deterioração média —,
 * mas há duas combinações que se contradizem no mesmo documento assinado.
 */
export function deterioracaoIncoerente(
  grauGeral: unknown,
  observacoes: ObservacaoValidavel[],
): string | null {
  if (typeof grauGeral !== "string" || !grauGeral.trim()) return null;
  const g = grauGeral.toLowerCase();
  const criticas = observacoes.filter((o) => normalizarCriticidade(o?.criticidade) === "critico");
  if (g.startsWith("crítico") || g.startsWith("critico")) {
    if (!criticas.length) {
      return "O grau de deterioração geral é \"Crítico — risco iminente\", mas nenhuma anomalia foi classificada como Crítica. Revise um dos dois.";
    }
  }
  if (g.startsWith("baixo")) {
    const estruturalCritica = criticas.some(
      (o) => typeof o?.sistema === "string" && /estrutura|funda/i.test(o.sistema),
    );
    if (estruturalCritica) {
      return "O grau de deterioração geral é \"Baixo — sem comprometimento estrutural\", mas há anomalia estrutural classificada como Crítica. Revise um dos dois.";
    }
  }
  return null;
}

/**
 * Documento já emitido é histórico: não se reclassifica retroativamente, então
 * o guard não roda nele. Vale para laudos que já foram gerados/finalizados
 * antes desta regra existir.
 */
const STATUS_ISENTOS = new Set(["GERADO", "FINALIZADO"]);

/**
 * O plano GRATUITO baixa um PDF real (completo, com bloco de assinatura e
 * CREA), apenas com marca d'água "RASCUNHO". Como o documento circula, o guard
 * vale para ele também. Trocar para false transforma em aviso apenas no
 * gratuito, sem tocar no resto.
 */
export const GUARD_ATIVO_NO_GRATUITO = true;

/**
 * Rede secundária: a defesa principal é o prompt não poder classificar risco.
 *
 * Cobre o vocabulário do IBAPE (crítico/médio/mínimo), os patamares de
 * prioridade da NBR 16747 e — deliberadamente — a escala anterior do produto
 * (baixa/alta/crítica). Laudos e conclusões gravados antes da correção ainda
 * contêm os termos antigos, e parar de detectá-los abriria o buraco de volta.
 */
const PADRAO_CLASSIFICACAO =
  /(?:criticidade|grau\s+de\s+risco)\s+(?:baix[ao]|m[ée]di[ao]|alt[ao]|cr[íi]tic[ao]|m[íi]nim[ao])|risco\s+(?:cr[íi]tico|m[ée]dio|m[íi]nimo|elevado)|patamar\s+de\s+prioridade\s+[123]|prioridade\s+[123]\b/gi;

export function validarParaExport(
  laudo: LaudoValidavel,
  opts: { plano?: string } = {},
): ProblemaValidacao[] {
  // Carve-out: laudo já emitido não é revalidado.
  if (STATUS_ISENTOS.has(laudo.status)) return [];
  if (opts.plano === "GRATUITO" && !GUARD_ATIVO_NO_GRATUITO) return [];

  const problemas: ProblemaValidacao[] = [];
  const observacoes = Array.isArray(laudo.observacoes) ? laudo.observacoes : [];
  const conclusao = laudo.conteudoGerado?.conclusao ?? "";

  // 1) Conclusão desatualizada em relação às anomalias
  if (
    conclusaoEstaStale({
      conclusao,
      hashArmazenado: laudo.conclusaoSourceHash,
      observacoes,
    })
  ) {
    problemas.push({
      codigo: "CONCLUSAO_DESATUALIZADA",
      mensagem:
        "As anomalias mudaram depois que a conclusão foi gerada. Gere a conclusão novamente antes de exportar.",
    });
  }

  // Grau de risco obrigatório só onde a modalidade o prevê (lib/modalidade.ts).
  // Laudo sem tipo conhecido cai na regra mais estrita.
  const perfil = laudo.tipo && laudo.tipo in PERFIL ? PERFIL[laudo.tipo as TipoLaudo] : null;
  const grauObrigatorio = !perfil || perfil.grauRisco === "obrigatorio";
  const rotulo = (i: number) => (perfil ? rotuloNumerado(perfil, i) : `Anomalia ${i + 1}`);
  // Laudo pericial: anexos fotográficos não são ocorrências — sem
  // classificação, e fora da numeração das fichas.
  const ocorrencias = observacoes.filter((o) => !ehAnexo(o));

  ocorrencias.forEach((o, i) => {
    const numero = i + 1;
    const temTexto = Boolean(
      (typeof o?.texto === "string" && o.texto.trim()) ||
        (typeof o?.textoEnriquecido === "string" && o.textoEnriquecido.trim()),
    );
    if (!temTexto) return; // anomalia vazia não conta

    // Classificação quanto à origem e à natureza: item obrigatório do laudo de
    // inspeção predial (IBAPE 2025, 5.9-i) e do de causalidade (NBR 13752:2024,
    // 7.3.3.4.8-j). Independe do grau de risco — vem antes do return dele.
    if (perfil?.classificaOrigem) {
      const permitidas = ORIGENS_POR_TIPO[laudo.tipo as TipoLaudo] ?? [];
      if (!(permitidas as readonly unknown[]).includes(o?.origem)) {
        problemas.push({
          codigo: "ORIGEM_AUSENTE",
          anomalia: numero,
          mensagem: `${rotulo(i)}: classifique a origem (anomalia endógena, exógena, funcional ou falha).`,
        });
      }
    }
    if (perfil?.classificaNatureza && !ehNatureza(o?.natureza)) {
      problemas.push({
        codigo: "NATUREZA_AUSENTE",
        anomalia: numero,
        mensagem: `${rotulo(i)}: classifique a natureza (vício, defeito, avaria, deterioração...).`,
      });
    }

    // 2) Anomalia sem classificação de risco
    if (!normalizarCriticidade(o?.criticidade)) {
      if (grauObrigatorio) {
        problemas.push({
          codigo: "CRITICIDADE_AUSENTE",
          anomalia: numero,
          mensagem: `${rotulo(i)}: defina ${perfil?.escalaRisco === "prioridade" ? "a prioridade" : "o grau de risco"} antes de exportar.`,
        });
      }
      return;
    }

    // 3) Classificação sugerida pela IA que o perito nunca confirmou
    if (o?.criticidadeOrigem === "ia") {
      problemas.push({
        codigo: "CRITICIDADE_NAO_CONFIRMADA",
        anomalia: numero,
        mensagem: `${rotulo(i)}: o grau de risco foi sugerido pela IA e ainda não foi confirmado por você.`,
      });
    }
  });

  // 5) (Desligada.) A coerência entre "grau de deterioração geral" e as
  // anomalias deixou de ser checada: o campo saiu do formulário na v8, e um
  // rascunho antigo com o valor gravado ficaria bloqueado sem como corrigi-lo.

  // 4) Rede secundária — a conclusão não pode classificar risco em texto
  if (conclusao) {
    const achados = [...new Set(conclusao.match(PADRAO_CLASSIFICACAO) ?? [])];
    if (achados.length) {
      problemas.push({
        codigo: "CONCLUSAO_CLASSIFICA_RISCO",
        mensagem: `A conclusão classifica risco no texto (${achados
          .slice(0, 3)
          .join(", ")}). A classificação deve constar apenas nas fichas de anomalia. Gere a conclusão novamente.`,
      });
    }
  }

  // 6) Marcações para completar ("[preencher]", "[data]"...) não saem no
  // documento assinado. Vale para todos os itens, inclusive os sem texto.
  ocorrencias.forEach((o, i) => {
    const achados = marcacoesEm(textosDoItem(o));
    if (achados.length) {
      problemas.push({ codigo: "TEXTO_PROVISORIO", anomalia: i + 1, mensagem: mensagemMarcacoes(rotulo(i), achados) });
    }
  });
  observacoes.filter(ehAnexo).forEach((o, i) => {
    const achados = marcacoesEm(textosDoItem(o));
    if (achados.length) {
      problemas.push({ codigo: "TEXTO_PROVISORIO", mensagem: mensagemMarcacoes(`Anexo ${romano(i + 1)}`, achados) });
    }
  });
  const naConclusao = marcacoesEm([conclusao]);
  if (naConclusao.length) {
    problemas.push({ codigo: "TEXTO_PROVISORIO", mensagem: mensagemMarcacoes("Conclusão", naConclusao) });
  }
  // Laudo pericial: aponta o capítulo ou o quesito, não "Dados do laudo".
  let dados: unknown = laudo.respostasTemplate;
  if (laudo.tipo === "LAUDO_PERICIAL" && dados && typeof dados === "object" && !Array.isArray(dados)) {
    const { capitulos: _c, quesitos: _q, ...resto } = dados as Record<string, unknown>;
    dados = resto;
    for (const c of lerCapitulos(laudo.respostasTemplate as Record<string, unknown>)) {
      const achados = marcacoesEm([c.titulo, c.texto]);
      if (achados.length) problemas.push({ codigo: "TEXTO_PROVISORIO", mensagem: mensagemMarcacoes(`Capítulo “${c.titulo}”`, achados) });
    }
    const quesitos = lerQuesitos(laudo.respostasTemplate as Record<string, unknown>);
    const numeros = numerosNaParte(quesitos);
    quesitos.forEach((q, i) => {
      const achados = marcacoesEm([q.parte, q.quesito, q.resposta]);
      if (achados.length) problemas.push({ codigo: "TEXTO_PROVISORIO", mensagem: mensagemMarcacoes(rotuloQuesito(q, numeros[i]), achados) });
    });
  }
  const nosDados = marcacoesEm(textosDasRespostas(dados));
  if (nosDados.length) {
    problemas.push({ codigo: "TEXTO_PROVISORIO", mensagem: mensagemMarcacoes("Dados do laudo", nosDados) });
  }

  // 7) Laudo pericial: todo quesito transcrito precisa de resposta (CPC, art.
  // 473, IV; NBR 13752:2024, 5-g). "Ver o corpo do laudo" não basta — se não
  // for possível responder, o perito diz por quê (IBAPE/SP 2002, 8.6).
  if (laudo.tipo === "LAUDO_PERICIAL") {
    const respostas = (laudo.respostasTemplate as Record<string, unknown> | null) ?? null;
    // Numeração por parte, como no PDF ("Quesitos — Autor: Quesito 1, 2…"),
    // e o começo do texto, para achar o quesito sem contar.
    const quesitos = lerQuesitos(respostas);
    const numeros = numerosNaParte(quesitos);
    quesitos.forEach((q, i) => {
      if (!q.resposta) {
        const trecho = q.quesito.length > 70 ? `${q.quesito.slice(0, 70).trimEnd()}…` : q.quesito;
        problemas.push({
          codigo: "QUESITO_SEM_RESPOSTA",
          mensagem: `${rotuloQuesito(q, numeros[i])} sem resposta: "${trecho}". O laudo pericial responde a cada quesito; se não for possível responder, explique o motivo na resposta.`,
        });
      }
    });
  }

  return problemas;
}
