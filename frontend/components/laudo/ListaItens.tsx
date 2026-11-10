"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Props {
  id: string;
  /** Texto com um item por linha — o formato que o backend sempre leu. */
  valor: string;
  onChange: (valor: string) => void;
  placeholder?: string;
}

const paraItens = (v: string) => (v.trim() ? v.split("\n") : [""]);
const serializar = (itens: string[]) =>
  itens
    .map((i) => i.trim())
    .filter(Boolean)
    .join("\n");

/**
 * Lista editável: uma caixa por item, "+" para acrescentar, Enter cria o
 * próximo e Backspace num item vazio o remove. Grava como texto, um item por
 * linha, sem linhas vazias — o PDF e o banco não mudam de formato.
 */
export function ListaItens({ id, valor, onChange, placeholder }: Props) {
  // Linhas em edição ficam aqui (inclusive a vazia recém-criada, que não vai
  // para o valor gravado). Só reinicia quando o valor muda por fora.
  const [itens, setItens] = useState(() => paraItens(valor));
  const gravado = useRef(serializar(paraItens(valor)));
  const foco = useRef<number | null>(null);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (valor !== gravado.current) {
      gravado.current = valor;
      setItens(paraItens(valor));
    }
  }, [valor]);

  useEffect(() => {
    if (foco.current != null) {
      refs.current[foco.current]?.focus();
      foco.current = null;
    }
  });

  function atualizar(novos: string[]) {
    const lista = novos.length ? novos : [""];
    setItens(lista);
    const s = serializar(lista);
    gravado.current = s;
    onChange(s);
  }

  const exemplo = placeholder?.replace(/^Um por linha\.\s*/i, "");

  return (
    <div className="space-y-2">
      {itens.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-5 shrink-0 text-right font-display text-[12px] font-semibold tabular-nums text-cinza-600">{i + 1}</span>
          <Input
            id={i === 0 ? id : undefined}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={item}
            placeholder={i === 0 ? exemplo : undefined}
            onChange={(e) => atualizar(itens.map((x, j) => (j === i ? e.target.value.replace(/\n/g, " ") : x)))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                foco.current = i + 1;
                atualizar([...itens.slice(0, i + 1), "", ...itens.slice(i + 1)]);
              } else if (e.key === "Backspace" && !item && itens.length > 1) {
                e.preventDefault();
                foco.current = Math.max(0, i - 1);
                atualizar(itens.filter((_, j) => j !== i));
              }
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 text-cinza-600 hover:bg-estado-erro/10 hover:text-estado-erro"
            aria-label={`Remover item ${i + 1}`}
            disabled={itens.length === 1 && !item}
            onClick={() => atualizar(itens.filter((_, j) => j !== i))}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="ml-7"
        onClick={() => {
          foco.current = itens.length;
          atualizar([...itens, ""]);
        }}
      >
        <Plus className="h-4 w-4" />
        Adicionar item
      </Button>
    </div>
  );
}
