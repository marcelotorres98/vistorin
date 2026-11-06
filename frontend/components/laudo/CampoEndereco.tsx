"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, Search } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Sugestao {
  descricao: string;
  placeId: string;
}

interface Props {
  value: string;
  onChange: (valor: string) => void;
  onSelecionar: (endereco: string) => void; // dispara geocoding no pai
  buscando?: boolean;
}

export function CampoEndereco({ value, onChange, onSelecionar, buscando }: Props) {
  const api = useApi();
  const [sugestoes, setSugestoes] = useState<Sugestao[]>([]);
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const ignorarRef = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Busca sugestões com debounce ao digitar 3+ caracteres
  useEffect(() => {
    if (ignorarRef.current) {
      ignorarRef.current = false;
      return;
    }
    if (value.trim().length < 3) {
      setSugestoes([]);
      return;
    }
    const t = setTimeout(async () => {
      setCarregando(true);
      try {
        const r = await api.post<{ sugestoes: Sugestao[] }>("/api/mapas/autocomplete", {
          input: value,
        });
        setSugestoes(r.sugestoes);
        setAberto(true);
      } catch {
        setSugestoes([]);
      } finally {
        setCarregando(false);
      }
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function escolher(s: Sugestao) {
    ignorarRef.current = true; // evita reabrir o dropdown ao setar o valor
    onChange(s.descricao);
    setAberto(false);
    setSugestoes([]);
    onSelecionar(s.descricao);
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            value={value}
            placeholder="Comece a digitar o endereço…"
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => sugestoes.length && setAberto(true)}
            autoComplete="off"
          />
          {carregando && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-muted" />
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            // O botão fica dentro da caixa, então o "clique fora" não fechava
            // a lista — e ela cobria o mapa recém-localizado.
            setAberto(false);
            onSelecionar(value);
          }}
          disabled={buscando}
          className="shrink-0"
        >
          {buscando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Localizar
        </Button>
      </div>

      {aberto && sugestoes.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-md border border-border bg-white shadow-elevated">
          {sugestoes.map((s) => (
            <li key={s.placeId}>
              <button
                type="button"
                onClick={() => escolher(s)}
                className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-navy-50"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                <span>{s.descricao}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
