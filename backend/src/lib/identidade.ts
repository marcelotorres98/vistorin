/**
 * Identidade do PDF (layout v15, plano Profissional+): a cor da marca nos
 * títulos e tabelas, e o nome e os contatos no cabeçalho e no rodapé.
 *
 * A cor tem de ser escura o bastante para o texto branco das faixas de título
 * continuar legível: contraste mínimo de 4,5:1 (WCAG AA). Cor clara demais é
 * recusada no cadastro e, se chegar ao PDF por outro caminho, cai na padrão.
 */

export const COR_PADRAO = "#1B2A4A";
export const VERSAO_IDENTIDADE_PDF = 15;

const HEX = /^#[0-9a-fA-F]{6}$/;

function luminancia(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste do texto branco sobre a cor (1 a 21). */
export function contrasteComBranco(hex: string): number {
  return 1.05 / (luminancia(hex) + 0.05);
}

/** A cor serve para o PDF: hex de 6 dígitos e contraste ≥ 4,5 com o branco. */
export function corValida(cor: unknown): cor is string {
  return typeof cor === "string" && HEX.test(cor) && contrasteComBranco(cor) >= 4.5;
}

export interface DadosIdentidade {
  nome: string | null;
  formacao?: string | null;
  logoUrl?: string | null;
  empresaNome?: string | null;
  emitirComoEmpresa?: boolean | null;
  corMarca?: string | null;
  contatoTelefone?: string | null;
  contatoEmail?: string | null;
  contatoSite?: string | null;
  contatoEndereco?: string | null;
}

export interface Identidade {
  cor: string;
  /** Nome que identifica o documento: a empresa, ou o profissional. */
  nome: string | null;
  /** Telefone, e-mail e site, na ordem, só os preenchidos. */
  contatos: string[];
  endereco: string | null;
}

/**
 * Identidade aplicada ao documento. `ativa` só a partir da v15 e do plano
 * Profissional: emissões anteriores e o Gratuito saem como sempre saíram.
 */
export function identidadeDoPdf(u: DadosIdentidade, ativa: boolean): Identidade | null {
  if (!ativa) return null;
  const t = (v?: string | null) => v?.trim() || null;
  const empresa = u.emitirComoEmpresa ? t(u.empresaNome) : null;
  return {
    cor: corValida(u.corMarca) ? u.corMarca : COR_PADRAO,
    nome: empresa ?? t(u.nome),
    contatos: [t(u.contatoTelefone), t(u.contatoEmail), t(u.contatoSite)].filter((x): x is string => Boolean(x)),
    endereco: t(u.contatoEndereco),
  };
}
