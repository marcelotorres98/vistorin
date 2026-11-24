/**
 * JSON-LD para <script type="application/ld+json">: `JSON.stringify` não
 * escapa "<", e um título com "</script>" fecharia a tag e abriria espaço
 * para script injetado. Escapa <, > e & como sequências \u00XX (JSON válido).
 */
export function jsonLdSeguro(dados: unknown): string {
  return JSON.stringify(dados)
    .replace(/</g, "\u003c")
    .replace(/>/g, "\u003e")
    .replace(/&/g, "\u0026");
}
