/**
 * Croqui da vistoria cautelar marcado pelo perito (layout v13).
 *
 * O croqui é item mínimo do laudo (IBAPE/SP 2025, 7-g): imóvel vistoriado (V)
 * e obra (O) no mesmo mapa. Até a v12 o V vinha da geocodificação do endereço
 * e o O do texto do endereço da obra — dois imóveis no mesmo conjunto caíam
 * em pontos arbitrários. Agora o perito posiciona os dois marcadores sobre o
 * mapa e o PDF reproduz exatamente o enquadramento que ele viu.
 *
 * Fica em `respostasTemplate.croqui` como JSON (texto), no formato que o
 * editor do frontend grava (frontend/lib/croqui.ts).
 */

export interface PontoCroqui {
  lat: number;
  lng: number;
}

export interface Croqui {
  centro: PontoCroqui;
  zoom: number;
  v: PontoCroqui | null;
  o: PontoCroqui | null;
}

export const VERSAO_CROQUI_MANUAL = 13;
export const ZOOM_MIN = 3;
export const ZOOM_MAX = 21;

function ponto(v: unknown): PontoCroqui | null {
  if (!v || typeof v !== "object") return null;
  const { lat, lng } = v as Record<string, unknown>;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 85 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/** Croqui válido com ao menos um marcador, ou null. */
export function lerCroqui(bruto: unknown): Croqui | null {
  let obj: unknown = bruto;
  if (typeof bruto === "string") {
    if (!bruto.trim()) return null;
    try {
      obj = JSON.parse(bruto);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== "object") return null;
  const r = obj as Record<string, unknown>;
  const centro = ponto(r.centro);
  const zoom = typeof r.zoom === "number" ? Math.round(r.zoom) : NaN;
  if (!centro || !(zoom >= ZOOM_MIN && zoom <= ZOOM_MAX)) return null;
  const v = ponto(r.v);
  const o = ponto(r.o);
  if (!v && !o) return null;
  return { centro, zoom, v, o };
}

const coord = (p: PontoCroqui) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

/** Parâmetros do Static Maps para reproduzir o croqui como o perito o viu. */
export function parametrosCroqui(c: Croqui): URLSearchParams {
  const qs = new URLSearchParams({
    center: coord(c.centro),
    zoom: String(c.zoom),
    size: "600x300",
    scale: "2",
    maptype: "roadmap",
  });
  if (c.v) qs.append("markers", `color:blue|label:V|${coord(c.v)}`);
  if (c.o) qs.append("markers", `color:red|label:O|${coord(c.o)}`);
  return qs;
}
