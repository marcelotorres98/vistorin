import { chamarOpenRouter } from "./openrouter.js";

export interface ArtigoGerado {
  slug: string;
  titulo: string;
  descricao: string;
  conteudoMarkdown: string;
  palavraChave: string;
  categoria: string;
  tempoLeituraMin: number;
}

// Lista fechada do que o Vistorin realmente faz. A IA só pode citar isto na
// seção final — evita publicar propaganda enganosa sem revisão humana.
const FEATURES_REAIS = [
  "8 modelos de laudo, cada um com a sua estrutura: inspeção predial, vistoria cautelar de vizinhança, laudo de constatação, vistoria de locação, vistoria de entrega e recebimento de obra, laudo de patologias, relatório fotográfico e laudo pericial (NBR 13752 e art. 473 do CPC)",
  "formulário guiado em etapas, com os campos técnicos específicos de cada tipo de laudo",
  "assistência de IA que transforma as anotações de campo em linguagem técnica e, na inspeção predial e no laudo de patologias, redige diagnóstico, hipótese de causa e recomendação para o engenheiro revisar (conforme o plano); a classificação de prioridade ou de risco é sempre do engenheiro",
  "busca de endereço com mapa de localização incluído no documento",
  "upload de fotos em cada item, com legenda técnica gerada automaticamente e a data e a hora da foto",
  "geração de PDF profissional estruturado, com anexo fotográfico e espaço para assinatura",
  "exportação em DOCX (plano Perito e laudo avulso)",
  "teste grátis de 1 laudo completo (com prévia do PDF); depois, laudo avulso por crédito ou assinatura do plano Perito",
  "logo e carimbo do profissional aplicados no documento",
];

export function gerarSlug(titulo: string): string {
  return titulo
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // remove acentos
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");

// A IA às vezes embrulha a resposta em ```markdown ... ```, abre com uma
// saudação, ou repete o título na primeira linha (com ou sem #). A página já
// exibe o título, então removemos essas duplicações.
function limparMarkdown(raw: string, titulo: string): string {
  let txt = raw.trim();
  txt = txt.replace(/^```(?:markdown|md)?\s*\n?/i, "").replace(/\n?```\s*$/i, "");

  const linhas = txt.split("\n");
  while (linhas.length) {
    const primeira = linhas[0].trim();
    const semMarcacao = primeira.replace(/^#{1,6}\s*/, "").replace(/\*\*/g, "");
    const ehTitulo = normalizar(semMarcacao) === normalizar(titulo);
    const ehSaudacao = /^(prezad|car[oa]s?\b|olá|ol[áa] |bom dia|boa tarde)/i.test(primeira);
    if (primeira === "" || ehTitulo || ehSaudacao) {
      linhas.shift();
      continue;
    }
    break;
  }
  return normalizarTitulos(linhas.join("\n").trim());
}

// Garante hierarquia correta de cabeçalhos para SEO: as seções principais
// devem ser H2. Se a IA começou em H3 (ou usou H1), desloca todos os níveis.
function normalizarTitulos(txt: string): string {
  const niveis = [...txt.matchAll(/^(#{1,6})\s+\S/gm)].map((m) => m[1].length);
  if (!niveis.length) return txt;

  const menor = Math.min(...niveis);
  const delta = 2 - menor; // queremos que o menor nível vire H2
  if (delta === 0) return txt;

  return txt.replace(/^(#{1,6})(\s+)/gm, (_m, hashes: string, espaco: string) => {
    const novo = Math.min(6, Math.max(2, hashes.length + delta));
    return "#".repeat(novo) + espaco;
  });
}

function limparDescricao(raw: string): string {
  return raw
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/\s*\n+\s*/g, " ")
    .slice(0, 160)
    .trim();
}

export async function gerarArtigoBlog(
  titulo: string,
  palavraChave: string,
  categoria: string,
): Promise<ArtigoGerado> {
  const prompt = `
Você é um engenheiro civil sênior brasileiro, especialista em normas técnicas ABNT, escrevendo para o blog de uma ferramenta de laudos técnicos chamada Vistorin.

Escreva um artigo completo sobre: "${titulo}"

Regras OBRIGATÓRIAS:
1. Use apenas informações técnicas verificáveis sobre normas ABNT brasileiras. Se mencionar uma norma (NBR), cite o número corretamente e não invente conteúdo específico de norma que você não tem certeza.
2. NUNCA invente números de norma, artigos de lei, ou dados estatísticos específicos. Se não tiver certeza absoluta de um dado, use linguagem genérica ("normalmente", "em geral") em vez de números específicos.
3. Escreva em português do Brasil, tom profissional mas acessível, para engenheiros civis e arquitetos.
4. Estruture o texto com markdown. As seções principais DEVEM usar H2 ("## Título da seção") e as subseções H3 ("### Subtítulo"). NÃO use H1 (#) e NÃO repita o título do artigo — a página já o exibe.
5. Comece direto pela introdução, sem saudação ("Prezados colegas", "Olá") e sem preâmbulo.
6. Inclua uma introdução, 3-5 seções de desenvolvimento, e uma conclusão prática.
7. Tamanho: 800-1200 palavras.
8. NÃO mencione o Vistorin no meio do texto de forma forçada — o artigo deve ser educativo primeiro.
8.1. Referências normativas atuais (não contradiga): a ABNT NBR 13752 vigente é a de 2024 — não cite a versão de 1996 nem números de item que você não conhece. Vistorias de constatação (cautelar, locação, entrega) descrevem o que foi constatado, sem determinar causas, responsabilidades ou soluções. A inspeção predial segue a ABNT NBR 16747:2020 e a Norma de Inspeção Predial do IBAPE (2025), que organiza as recomendações em patamares de prioridade (Prioridade 1, 2 e 3) — não fale em "grau de risco" na inspeção predial. A vistoria cautelar de vizinhança também segue a norma do IBAPE/SP (2025).
9. Ao final, inclua uma seção "## Como o Vistorin pode ajudar" com 2-3 frases conectando o tema à ferramenta, sem ser excessivamente promocional.
9.1. CRÍTICO: nessa seção, mencione APENAS funcionalidades da lista abaixo. É PROIBIDO citar qualquer recurso que não esteja nela (não invente assinatura digital, emissão de ART, integração com cartório, app mobile, nuvem compartilhada etc.). Funcionalidades reais do Vistorin:
${FEATURES_REAIS.map((f) => `   - ${f}`).join("\n")}
10. Retorne APENAS o markdown do artigo, sem preâmbulo, sem explicações antes ou depois.

Palavra-chave de SEO: "${palavraChave}". Use-a no máximo 3 ou 4 vezes no texto inteiro, sempre em português natural — adapte com preposições e concordância quando a frase pedir (ex.: "modelo de laudo de vistoria cautelar"). NUNCA force a palavra-chave de forma agramatical.
Categoria do artigo: ${categoria}
`;

  const bruto = await chamarOpenRouter(prompt, 0.5, 2500);
  const conteudo = limparMarkdown(bruto, titulo);
  if (!conteudo || conteudo.length < 400) {
    throw new Error("Conteúdo gerado muito curto ou vazio");
  }

  const descricaoPrompt = `
Escreva uma meta description de SEO para este artigo, em português, com no máximo 155 caracteres, sem aspas, direta e que gere cliques. Retorne APENAS a frase.

Título: ${titulo}
Início do artigo: ${conteudo.slice(0, 500)}
`;
  const descricao = limparDescricao(await chamarOpenRouter(descricaoPrompt, 0.4, 120));

  const palavras = conteudo.split(/\s+/).filter(Boolean).length;

  return {
    slug: gerarSlug(titulo),
    titulo,
    descricao,
    conteudoMarkdown: conteudo,
    palavraChave,
    categoria,
    tempoLeituraMin: Math.max(3, Math.ceil(palavras / 200)),
  };
}
