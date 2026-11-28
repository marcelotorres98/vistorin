/**
 * Layout v18: formatação simples do texto escrito (ou colado) pelo perito.
 *
 * Quem cola um laudo do Word no Vistorin traz títulos numerados, listas e
 * tabelas. Até a v17 tudo saía como texto corrido (tabelas viravam linhas
 * soltas, sem colunas). Agora, sem o perito precisar aprender marcação:
 *  - linha "5.2. Título" (ou toda em MAIÚSCULAS), curta e sem ponto final →
 *    subtítulo em negrito;
 *  - linha que começa com •, -, –, * ou · → item de lista;
 *  - linhas seguidas com TAB (é assim que uma tabela do Word chega ao colar) →
 *    tabela; a primeira linha é o cabeçalho;
 *  - demais linhas → parágrafos.
 */

function esc(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const MARCADOR_LISTA = /^[•\-–*·▪◦]\s+/;
const TITULO_NUMERADO = /^(?:\d{1,2}(?:\.\d{1,2}){0,3}\.?|[IVXL]{1,6}[.\-–)])\s+\S/;

/** Subtítulo: curto, sem ponto final, numerado ou todo em maiúsculas. */
export function ehSubtitulo(linha: string): boolean {
  const l = linha.trim();
  if (l.length < 3 || l.length > 140 || /[.;:,]$/.test(l)) return false;
  if (TITULO_NUMERADO.test(l)) return true;
  const letras = l.replace(/[^A-Za-zÀ-ÿ]/g, "");
  return letras.length >= 6 && letras === letras.toUpperCase() && /\s/.test(l);
}

function celulas(linha: string): string[] {
  return linha.split(/\t+/).map((c) => c.trim());
}

function tabela(linhas: string[]): string {
  const rows = linhas.map(celulas);
  const colunas = Math.max(...rows.map((r) => r.length));
  const linhaHtml = (r: string[], tag: "th" | "td") =>
    `<tr>${Array.from({ length: colunas }, (_, i) => `<${tag}>${esc(r[i] ?? "")}</${tag}>`).join("")}</tr>`;
  const [cabecalho, ...corpo] = rows;
  return corpo.length
    ? `<table class="tx-tabela"><thead>${linhaHtml(cabecalho, "th")}</thead><tbody>${corpo.map((r) => linhaHtml(r, "td")).join("")}</tbody></table>`
    : `<table class="tx-tabela"><tbody>${linhaHtml(cabecalho, "td")}</tbody></table>`;
}

export interface OpcoesTexto {
  /**
   * Capítulo importado que muda de número no laudo (o "5" do texto original
   * é o capítulo 9 aqui): os subtítulos "5.2", "5.2.1"... passam a "9.2"...
   */
  renumerar?: { de: string; para: string };
}

export function renumerada(linha: string, r: OpcoesTexto["renumerar"]): string {
  if (!r || r.de === r.para) return linha;
  const prefixo = new RegExp(`^(\\s*)${r.de.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\.\\d)`);
  return linha.replace(prefixo, `$1${r.para}`);
}

export function textoFormatado(texto: string | null | undefined, opcoes: OpcoesTexto = {}): string {
  const linhas = String(texto ?? "")
    .replace(/\r\n?/g, "\n")
    .trim()
    .split("\n")
    .map((l) => renumerada(l, opcoes.renumerar));
  const partes: string[] = [];
  let i = 0;
  while (i < linhas.length) {
    const bruta = linhas[i];
    const linha = bruta.trim();
    if (!linha) {
      i++;
      continue;
    }
    // Tabela: duas ou mais linhas seguidas com TAB entre conteúdos.
    if (/\S\t+\S/.test(bruta) && !MARCADOR_LISTA.test(linha)) {
      const bloco: string[] = [];
      while (i < linhas.length && /\S\t+\S/.test(linhas[i]) && !MARCADOR_LISTA.test(linhas[i].trim())) {
        bloco.push(linhas[i].trim());
        i++;
      }
      partes.push(bloco.length >= 2 ? tabela(bloco) : `<p class="tx-par">${esc(bloco[0].replace(/\t+/g, " — "))}</p>`);
      continue;
    }
    if (MARCADOR_LISTA.test(linha)) {
      const itens: string[] = [];
      while (i < linhas.length && MARCADOR_LISTA.test(linhas[i].trim())) {
        itens.push(linhas[i].trim().replace(MARCADOR_LISTA, "").replace(/\t+/g, " "));
        i++;
      }
      partes.push(`<ul class="tx-lista">${itens.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`);
      continue;
    }
    partes.push(
      ehSubtitulo(linha)
        ? `<p class="tx-subtitulo">${esc(linha.replace(/\t+/g, " "))}</p>`
        : `<p class="tx-par">${esc(linha.replace(/\t+/g, " "))}</p>`,
    );
    i++;
  }
  return partes.join("");
}

/** CSS das peças acima (entra no <style> do PDF). */
export const CSS_TEXTO_FORMATADO = `
  .tx-par { margin: 0 0 6px; text-align: justify; }
  .tx-subtitulo { margin: 12px 0 4px; font-weight: bold; color: #1B2A4A; text-align: left; break-after: avoid; page-break-after: avoid; }
  .tx-lista { margin: 2px 0 8px 18px; padding: 0; }
  .tx-lista li { margin: 0 0 3px; }
  .tx-tabela { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 9pt; }
  .tx-tabela th, .tx-tabela td { border: 1px solid #C9CED8; padding: 4px 6px; text-align: left; vertical-align: top; }
  .tx-tabela th { background: #EEF1F6; font-weight: bold; }
  .tx-tabela tr { break-inside: avoid; page-break-inside: avoid; }
  .quesito { margin: 0 0 12px; padding: 6px 0 6px 12px; border-left: 2px solid #C9CED8; break-inside: avoid; page-break-inside: avoid; }
  .quesito-pergunta { margin: 0 0 4px; text-align: justify; }
  .quesito-resposta { margin: 0; }
  .quesito-resposta > strong { display: block; margin-bottom: 2px; }
  .anexo-pericial { margin: 0 0 14px; }
`;
