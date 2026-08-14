/**
 * Limitações e Ressalvas.
 *
 * É a blindagem jurídica do profissional que assina — não existia no laudo.
 * O texto abaixo é um RASCUNHO [VALIDAR COM PERITO]: está como template
 * padrão editável, e o perito pode reescrever por laudo (gravado em
 * conteudoGerado.limitacoes). Também dá para trocar o padrão por env sem
 * deploy, via LIMITACOES_PADRAO.
 */

export const LIMITACOES_ITENS_PADRAO = [
  "A inspeção teve caráter exclusivamente visual e não destrutivo, sem remoção de revestimentos, aberturas ou intervenções na edificação.",
  "Não foram realizados ensaios laboratoriais, provas de carga, sondagens ou testes instrumentados, salvo quando expressamente indicado neste laudo.",
  "As conclusões restringem-se aos elementos acessíveis e efetivamente examinados na data da vistoria. Áreas sem acesso não foram avaliadas.",
  "Eventual documentação técnica não disponibilizada pelo solicitante (projetos, memoriais, laudos anteriores, registros de manutenção) não pôde ser considerada na análise.",
  "As constatações refletem as condições existentes na data da vistoria. Manifestações patológicas podem evoluir, e alterações posteriores no imóvel ou no seu entorno não estão cobertas por este documento.",
  "Este laudo não constitui garantia sobre o desempenho futuro da edificação nem dispensa a manutenção preventiva prevista na NBR 5674.",
];

/** Itens padrão, com override por variável de ambiente (um item por linha). */
export function limitacoesPadrao(): string[] {
  const env = process.env.LIMITACOES_PADRAO?.trim();
  if (!env) return LIMITACOES_ITENS_PADRAO;
  return env
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

/**
 * Texto final da seção: o que o perito escreveu, ou o template padrão.
 * `areasNaoAcessadas` vem do formulário e entra como item extra — é o dado
 * que mais protege o profissional e já era coletado sem ir para o documento.
 */
export function montarLimitacoes(params: {
  textoDoPerito?: string | null;
  areasNaoAcessadas?: string | null;
}): { itens: string[]; personalizado: boolean } {
  const custom = params.textoDoPerito?.trim();
  if (custom) {
    return {
      itens: custom.split("\n").map((l) => l.trim()).filter(Boolean),
      personalizado: true,
    };
  }

  const itens = [...limitacoesPadrao()];
  const areas = params.areasNaoAcessadas?.trim();
  if (areas) {
    itens.push(`Áreas não acessadas durante a vistoria: ${areas}`);
  }
  return { itens, personalizado: false };
}
