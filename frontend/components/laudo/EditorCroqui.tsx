"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { mensagemDoErro } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  ALTURA,
  LARGURA,
  ZOOM_INICIAL,
  ZOOM_MAX,
  ZOOM_MIN,
  caminhoMapaCroqui,
  dePixel,
  gravarCroqui,
  lerCroqui,
  paraPixel,
  type Croqui,
  type Ponto,
} from "@/lib/croqui";

interface Props {
  /** `respostasTemplate.croqui` (JSON) — vazio enquanto não montado. */
  valor?: string;
  onChange: (valor: string) => void;
  enderecoImovel: string;
  coordsImovel?: Ponto | null;
  enderecoObra?: string;
}

type Marcador = "v" | "o";

const ROTULO: Record<Marcador, string> = { v: "V — imóvel vistoriado", o: "O — obra" };

/** Maior zoom (até 20) em que os dois pontos cabem com folga na imagem. */
function zoomParaAmbos(a: Ponto, b: Ponto): { centro: Ponto; zoom: number } {
  const centro = { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
  for (let z = 20; z > ZOOM_MIN; z--) {
    const pa = paraPixel(a, centro, z);
    const pb = paraPixel(b, centro, z);
    const cabe = [pa, pb].every((p) => p.x > 60 && p.x < LARGURA - 60 && p.y > 50 && p.y < ALTURA - 50);
    if (cabe) return { centro, zoom: z };
  }
  return { centro, zoom: ZOOM_MIN };
}

/**
 * Croqui da vistoria cautelar (IBAPE/SP 2025, 7-g). O perito arrasta o mapa,
 * ajusta o zoom e clica para posicionar V e O. O PDF reproduz exatamente este
 * enquadramento — o que se vê aqui é o que sai no laudo.
 */
export function EditorCroqui({ valor, onChange, enderecoImovel, coordsImovel, enderecoObra }: Props) {
  const api = useApi();
  const croqui = lerCroqui(valor);
  const [modo, setModo] = useState<Marcador>(croqui?.v ? "o" : "v");
  const [montando, setMontando] = useState(false);
  const [imagem, setImagem] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [arraste, setArraste] = useState<{ dx: number; dy: number } | null>(null);
  // Depois de soltar, a imagem antiga fica deslocada até a nova chegar.
  const [deslocImagem, setDeslocImagem] = useState<{ dx: number; dy: number } | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const inicio = useRef<{ x: number; y: number; moveu: boolean } | null>(null);
  const blobRef = useRef<string | null>(null);

  const chaveMapa = croqui ? caminhoMapaCroqui(croqui.centro, croqui.zoom) : null;

  useEffect(() => {
    if (!chaveMapa) return;
    let cancelado = false;
    setCarregando(true);
    setFalhou(false);
    api
      .getBlob(chaveMapa)
      .then((blob) => {
        if (cancelado) return;
        const url = URL.createObjectURL(blob);
        if (blobRef.current) URL.revokeObjectURL(blobRef.current);
        blobRef.current = url;
        setImagem(url);
        setDeslocImagem(null);
      })
      .catch(() => {
        if (cancelado) return;
        setFalhou(true);
        setDeslocImagem(null);
      })
      .finally(() => !cancelado && setCarregando(false));
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveMapa]);

  useEffect(
    () => () => {
      if (blobRef.current) URL.revokeObjectURL(blobRef.current);
    },
    [],
  );

  const salvar = (c: Croqui) => onChange(gravarCroqui(c));

  async function localizar(endereco: string): Promise<Ponto | null> {
    if (!endereco.trim()) return null;
    try {
      const r = await api.post<{ latitude: number; longitude: number }>("/api/mapas/buscar", { endereco });
      return { lat: r.latitude, lng: r.longitude };
    } catch {
      return null;
    }
  }

  /** Primeiro enquadramento: o imóvel (e a obra, se o endereço for achado). */
  async function montar() {
    setMontando(true);
    try {
      const v = coordsImovel ?? (await localizar(enderecoImovel));
      const o = enderecoObra?.trim() ? await localizar(enderecoObra) : null;
      const base = v ?? o;
      if (!base) {
        toast.error("Não encontramos o endereço no mapa. Confira o endereço do imóvel (bairro e cidade).");
        return;
      }
      // Pontos idênticos (mesmo conjunto/quadra) não ajudam: o perito ajusta.
      const ambos = v && o && (Math.abs(v.lat - o.lat) > 1e-6 || Math.abs(v.lng - o.lng) > 1e-6);
      const enquadramento = ambos ? zoomParaAmbos(v!, o!) : { centro: base, zoom: ZOOM_INICIAL };
      salvar({ ...enquadramento, v, o: ambos ? o : null });
      setModo(v ? "o" : "v");
      toast.success(
        ambos
          ? "Croqui montado. Confira e ajuste a posição de V e O."
          : "Mapa aberto no imóvel. Clique no mapa para posicionar a obra (O).",
      );
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível abrir o mapa agora.");
    } finally {
      setMontando(false);
    }
  }

  // Largura exibida do mapa: converte pixel da tela ↔ pixel lógico (600×300).
  const [largura, setLargura] = useState(LARGURA);
  const temCroqui = Boolean(croqui);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => setLargura(el.getBoundingClientRect().width || LARGURA);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [temCroqui]);
  const escala = () => largura / LARGURA;

  function onPointerDown(e: React.PointerEvent) {
    if (!croqui) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    inicio.current = { x: e.clientX, y: e.clientY, moveu: false };
  }

  function onPointerMove(e: React.PointerEvent) {
    const i = inicio.current;
    if (!i) return;
    const dx = e.clientX - i.x;
    const dy = e.clientY - i.y;
    if (!i.moveu && Math.hypot(dx, dy) < 5) return;
    i.moveu = true;
    setArraste({ dx, dy });
  }

  function onPointerUp(e: React.PointerEvent) {
    const i = inicio.current;
    inicio.current = null;
    if (!i || !croqui) return;
    const k = escala();
    if (i.moveu) {
      // Arrastar move o mapa: o novo centro é o ponto que foi parar no meio.
      const dx = (e.clientX - i.x) / k;
      const dy = (e.clientY - i.y) / k;
      setArraste(null);
      setDeslocImagem({ dx: e.clientX - i.x, dy: e.clientY - i.y });
      salvar({ ...croqui, centro: dePixel(LARGURA / 2 - dx, ALTURA / 2 - dy, croqui.centro, croqui.zoom) });
      return;
    }
    const r = caixa.current!.getBoundingClientRect();
    const p = dePixel((e.clientX - r.left) / k, (e.clientY - r.top) / k, croqui.centro, croqui.zoom);
    salvar({ ...croqui, [modo]: p });
    // Depois do V, o próximo clique é o O (e vice-versa, se faltar).
    if (modo === "v" && !croqui.o) setModo("o");
    if (modo === "o" && !croqui.v) setModo("v");
  }

  function zoom(delta: number) {
    if (!croqui) return;
    const z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, croqui.zoom + delta));
    if (z !== croqui.zoom) salvar({ ...croqui, zoom: z });
  }

  if (!croqui) {
    return (
      <div className="rounded-md border border-dashed border-fio bg-superficie p-4 text-sm">
        <p className="font-medium text-tinta">Croqui de localização</p>
        <p className="mt-1 text-cinza-700">
          A norma do IBAPE/SP pede o imóvel vistoriado (V) e a obra (O) no mesmo mapa. Abra o mapa e
          posicione os dois pontos: o laudo sai com o mesmo enquadramento.
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={montar} disabled={montando}>
          {montando ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Montar croqui no mapa
        </Button>
      </div>
    );
  }

  const k = escala();
  const pino = (m: Marcador) => {
    const p = croqui[m];
    if (!p) return null;
    const { x, y } = paraPixel(p, croqui.centro, croqui.zoom);
    const left = x * k + (arraste?.dx ?? 0);
    const top = y * k + (arraste?.dy ?? 0);
    return (
      <div
        key={m}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
        style={{ left, top }}
        aria-label={ROTULO[m]}
      >
        {/* Pino com a ponta na coordenada, como o marcador do Google no PDF. */}
        <svg width="26" height="38" viewBox="0 0 26 38" className="drop-shadow">
          <path
            d="M13 1C6.4 1 1 6.3 1 12.9 1 21.8 13 37 13 37s12-15.2 12-24.1C25 6.3 19.6 1 13 1z"
            fill={m === "v" ? "#2563eb" : "#dc2626"}
            stroke="#fff"
            strokeWidth="1.5"
          />
          <text x="13" y="17.5" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="Arial, sans-serif">
            {m.toUpperCase()}
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-tinta">Croqui de localização</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["v", "o"] as const).map((m) => (
            <Button
              key={m}
              type="button"
              size="sm"
              variant={modo === m ? "accent" : "outline"}
              onClick={() => setModo(m)}
              aria-pressed={modo === m}
            >
              Posicionar {m.toUpperCase()}
            </Button>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => zoom(-1)} aria-label="Afastar" disabled={croqui.zoom <= ZOOM_MIN}>
            <Minus className="h-4 w-4" />
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => zoom(1)} aria-label="Aproximar" disabled={croqui.zoom >= ZOOM_MAX}>
            <Plus className="h-4 w-4" />
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")} aria-label="Apagar croqui">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div
        ref={caixa}
        className={cn(
          "relative w-full touch-none select-none overflow-hidden rounded-md border border-fio bg-slate-100",
          arraste ? "cursor-grabbing" : "cursor-crosshair",
        )}
        style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          inicio.current = null;
          setArraste(null);
        }}
      >
        {imagem && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imagem}
            alt="Mapa do croqui"
            draggable={false}
            className="absolute inset-0 h-full w-full"
            style={(() => {
              const d = arraste ?? deslocImagem;
              return d ? { transform: `translate(${d.dx}px, ${d.dy}px)` } : undefined;
            })()}
          />
        )}
        {pino("v")}
        {pino("o")}
        {(carregando || falhou) && (
          <div className="absolute inset-x-0 bottom-2 flex justify-center">
            <span className="rounded bg-white/90 px-2 py-1 text-xs text-cinza-700 shadow">
              {falhou ? "Mapa indisponível agora. Tente de novo em instantes." : "Carregando o mapa…"}
            </span>
          </div>
        )}
      </div>

      <p className="text-xs text-cinza-700">
        Arraste para mover o mapa, use − e + para o zoom e clique para posicionar{" "}
        <strong>{ROTULO[modo]}</strong>.{" "}
        {!croqui.v || !croqui.o
          ? `Falta posicionar ${!croqui.v ? "o imóvel vistoriado (V)" : "a obra (O)"}.`
          : "O laudo sai com este mesmo enquadramento."}
      </p>
    </div>
  );
}
