"use client";

import type { CampoTemplate } from "@/types/laudo";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListaItens } from "./ListaItens";
import { Campo, OpcoesLinha, OpcoesMultiplas, Segmentado } from "./form/primitivos";

export type ValorCampo = string | string[];

interface Props {
  campo: CampoTemplate;
  valor: ValorCampo | undefined;
  onChange: (valor: ValorCampo) => void;
}

/** Valida faixa de campo numérico — feedback imediato, não só no submit. */
function erroNumerico(campo: CampoTemplate, valor: ValorCampo | undefined): string | null {
  if (campo.tipo !== "numero") return null;
  const bruto = typeof valor === "string" ? valor.trim() : "";
  if (!bruto) return null;

  const n = Number(bruto);
  if (!Number.isFinite(n)) return "Informe um número.";
  if (campo.min != null && n < campo.min) return `Valor mínimo: ${campo.min}.`;
  if (campo.max != null && n > campo.max) {
    // Caso clássico: digitar o ano (1998) num campo que pede idade.
    return n > 1000 && campo.max <= 200
      ? `Valor máximo: ${campo.max}. Informe a idade em anos, não o ano de construção.`
      : `Valor máximo: ${campo.max}.`;
  }
  return null;
}

/**
 * Poucas opções curtas cabem lado a lado, em segmentos; opções longas (ou com
 * explicação depois do travessão) viram linhas, uma por opção.
 */
export function radioEmSegmentos(opcoes: string[] = []): boolean {
  return opcoes.length <= 4 && opcoes.every((o) => o.length <= 22);
}

/** Campo que ocupa a linha inteira da grade de duas colunas. */
export function campoLargo(campo: CampoTemplate): boolean {
  if (campo.tipo === "textarea" || campo.tipo === "multiselect" || campo.tipo === "lista") return true;
  return campo.tipo === "radio" && !radioEmSegmentos(campo.opcoes);
}

export function CampoDinamico({ campo, valor, onChange }: Props) {
  const idDom = `campo-${campo.id}`;
  const erro = erroNumerico(campo, valor);
  const texto = typeof valor === "string" ? valor : "";

  return (
    <Campo
      rotulo={campo.label}
      htmlFor={idDom}
      obrigatorio={campo.obrigatorio}
      ajuda={campo.ajuda}
      erro={erro}
    >
      {campo.tipo === "texto" && (
        <Input
          id={idDom}
          value={texto}
          placeholder={campo.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {campo.tipo === "numero" && (
        <Input
          id={idDom}
          type="number"
          inputMode="numeric"
          min={campo.min}
          max={campo.max}
          aria-invalid={erro ? true : undefined}
          value={texto}
          placeholder={campo.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {campo.tipo === "textarea" && (
        <Textarea
          id={idDom}
          value={texto}
          placeholder={campo.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {campo.tipo === "lista" && (
        <ListaItens
          id={idDom}
          valor={typeof valor === "string" ? valor : Array.isArray(valor) ? valor.join("\n") : ""}
          placeholder={campo.placeholder}
          onChange={onChange}
        />
      )}

      {campo.tipo === "select" && (
        <Select value={texto} onValueChange={onChange}>
          <SelectTrigger id={idDom}>
            <SelectValue placeholder={campo.placeholder ?? "Selecione…"} />
          </SelectTrigger>
          <SelectContent>
            {campo.opcoes?.map((opcao) => (
              <SelectItem key={opcao} value={opcao}>
                {opcao}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {campo.tipo === "radio" &&
        (radioEmSegmentos(campo.opcoes) ? (
          <Segmentado id={idDom} valor={texto} opcoes={campo.opcoes ?? []} onChange={onChange} />
        ) : (
          <OpcoesLinha
            id={idDom}
            valor={texto}
            opcoes={campo.opcoes ?? []}
            onChange={onChange}
            descricoes={campo.descricoes}
            colunas={(campo.opcoes?.length ?? 0) > 3 ? 2 : 1}
          />
        ))}

      {campo.tipo === "multiselect" && (
        <OpcoesMultiplas
          id={idDom}
          valores={Array.isArray(valor) ? valor : []}
          opcoes={campo.opcoes ?? []}
          onChange={onChange}
        />
      )}
    </Campo>
  );
}
