/**
 * Prazo de guarda das fotos originais depois da emissão.
 *
 * Espelha RETENCAO_FOTOS_MESES de backend/src/lib/retencao.ts — é o backend
 * que apaga. Mudar um exige mudar o outro, os Termos (item 4) e a Política
 * de Privacidade (item 3).
 */
export const RETENCAO_FOTOS_MESES = 6;

export function dataCurta(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR");
}
