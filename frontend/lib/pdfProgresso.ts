import type { ObservacaoItem } from "@/types/laudo";

/**
 * Laudos com muitas fotos demoram para gerar o PDF (o servidor monta página a
 * página com cada foto). Um laudo de 73 fotos levou ~4 minutos sem nenhum
 * aviso na tela, e um segundo pedido em seguida derrubou o servidor
 * (26/11/2026).
 */
export const FOTOS_PDF_DEMORADO = 15;

/** Acima disso, num único item, sugerimos separar (ou o Relatório Fotográfico). */
export const FOTOS_POR_ITEM_SUGERIDO = 10;

export function fotosDoItem(o: Pick<ObservacaoItem, "imagemUrl" | "imagens">): number {
  return (o.imagemUrl ? 1 : 0) + (o.imagens?.length ?? 0);
}

export function contarFotos(observacoes: Pick<ObservacaoItem, "imagemUrl" | "imagens">[] | null | undefined): number {
  return (observacoes ?? []).reduce((n, o) => n + fotosDoItem(o), 0);
}

/** Aviso exibido enquanto o PDF é gerado; null quando é rápido. */
export function avisoGeracaoPdf(fotos: number): string | null {
  if (fotos < FOTOS_PDF_DEMORADO) return null;
  return `Gerando o PDF com ${fotos} fotos. Pode levar alguns minutos: não feche a página nem clique de novo.`;
}
