/**
 * Croqui da vistoria cautelar: o perito posiciona o imóvel vistoriado (V) e a
 * obra (O) sobre o mapa. Gravado em `respostasTemplate.croqui` como JSON — o
 * mesmo formato que backend/src/lib/croqui.ts lê para montar o PDF, com o
 * mesmo centro, zoom, tamanho (600×300) e escala (2) do editor.
 *
 * A conversão pixel ↔ coordenada usa a projeção do Google Maps (Web
 * Mercator, tiles de 256 px).
 */

export interface Ponto {
  lat: number;
  lng: number;
}

export interface Croqui {
  centro: Ponto;
  zoom: number;
  v: Ponto | null;
  o: Ponto | null;
}

export const LARGURA = 600;
export const ALTURA = 300;
export const ZOOM_MIN = 14;
export const ZOOM_MAX = 21;
// 18: um nível acima o Google ainda mostra o nome das ruas — sem ele o
// croqui perde a referência.
export const ZOOM_INICIAL = 18;

const TILE = 256;

function mundo(p: Ponto, zoom: number) {
  const escala = TILE * 2 ** zoom;
  const sen = Math.min(Math.max(Math.sin((p.lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: ((p.lng + 180) / 360) * escala,
    y: (0.5 - Math.log((1 + sen) / (1 - sen)) / (4 * Math.PI)) * escala,
  };
}

function deMundo(x: number, y: number, zoom: number): Ponto {
  const escala = TILE * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / escala;
  return {
    lat: (180 / Math.PI) * Math.atan(Math.sinh(n)),
    lng: (x / escala) * 360 - 180,
  };
}

/** Posição do ponto na imagem (0..600, 0..300) com este centro e zoom. */
export function paraPixel(p: Ponto, centro: Ponto, zoom: number): { x: number; y: number } {
  const a = mundo(p, zoom);
  const c = mundo(centro, zoom);
  return { x: LARGURA / 2 + a.x - c.x, y: ALTURA / 2 + a.y - c.y };
}

/** Coordenada do pixel (x, y) da imagem com este centro e zoom. */
export function dePixel(x: number, y: number, centro: Ponto, zoom: number): Ponto {
  const c = mundo(centro, zoom);
  return deMundo(c.x + x - LARGURA / 2, c.y + y - ALTURA / 2, zoom);
}

const arred = (p: Ponto): Ponto => ({ lat: +p.lat.toFixed(7), lng: +p.lng.toFixed(7) });

function ponto(v: unknown): Ponto | null {
  if (!v || typeof v !== "object") return null;
  const { lat, lng } = v as Record<string, unknown>;
  return typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng)
    ? { lat, lng }
    : null;
}

export function lerCroqui(bruto: unknown): Croqui | null {
  if (typeof bruto !== "string" || !bruto.trim()) return null;
  try {
    const r = JSON.parse(bruto) as Record<string, unknown>;
    const centro = ponto(r.centro);
    const zoom = typeof r.zoom === "number" ? r.zoom : NaN;
    if (!centro || !(zoom >= 3 && zoom <= 21)) return null;
    return { centro, zoom, v: ponto(r.v), o: ponto(r.o) };
  } catch {
    return null;
  }
}

export function gravarCroqui(c: Croqui): string {
  return JSON.stringify({
    centro: arred(c.centro),
    zoom: c.zoom,
    v: c.v ? arred(c.v) : null,
    o: c.o ? arred(c.o) : null,
  });
}

export function caminhoMapaCroqui(centro: Ponto, zoom: number): string {
  return `/api/mapas/croqui?lat=${centro.lat.toFixed(7)}&lng=${centro.lng.toFixed(7)}&zoom=${zoom}`;
}
