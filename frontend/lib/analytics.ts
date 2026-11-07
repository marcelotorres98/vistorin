/**
 * Eventos de conversão para o Google (tag GTM-PDD42PBJ, instalada no layout).
 *
 * Sem estes eventos o Google Ads pagaria às cegas: saberia quem clicou, não
 * quem se cadastrou ou assinou. Nomes seguem os eventos recomendados do GA4
 * (sign_up, begin_checkout, purchase), que o Google Ads importa como conversão.
 */

type Params = Record<string, string | number | boolean | undefined | object>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function evento(nome: string, params: Params = {}): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", nome, params);
    } else {
      // Tag ainda carregando: a fila é lida quando ela chegar.
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: nome, ...params });
    }
  } catch {
    /* medição nunca pode quebrar o app */
  }
}

/** Preço mensal por plano, para o valor da conversão de assinatura. */
export const PRECO_PLANO: Record<string, number> = { PROFISSIONAL: 49, PERITO: 99 };

/**
 * Dispara uma vez por chave neste navegador (ex.: o cadastro de um usuário).
 * Sem armazenamento disponível, dispara mesmo assim — perder a dedupe é melhor
 * que perder a conversão.
 */
export function eventoUmaVez(chave: string, nome: string, params: Params = {}): void {
  try {
    if (localStorage.getItem(chave)) return;
    localStorage.setItem(chave, "1");
  } catch {
    /* modo privado / armazenamento bloqueado */
  }
  evento(nome, params);
}
