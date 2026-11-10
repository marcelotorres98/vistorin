"use client";

import type { CampoTemplate } from "@/types/laudo";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ListaItens } from "./ListaItens";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

export function CampoDinamico({ campo, valor, onChange }: Props) {
  const idDom = `campo-${campo.id}`;
  const erro = erroNumerico(campo, valor);

  return (
    <div className="space-y-2">
      <Label htmlFor={idDom}>
        {campo.label}
        {campo.obrigatorio && <span className="ml-0.5 text-destructive">*</span>}
      </Label>

      {campo.tipo === "texto" && (
        <Input
          id={idDom}
          value={(valor as string) ?? ""}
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
          className={erro ? "border-destructive focus-visible:ring-destructive" : undefined}
          value={(valor as string) ?? ""}
          placeholder={campo.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {campo.tipo === "textarea" && (
        <Textarea
          id={idDom}
          value={(valor as string) ?? ""}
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
        <Select value={(valor as string) ?? ""} onValueChange={onChange}>
          <SelectTrigger id={idDom}>
            <SelectValue placeholder={campo.placeholder ?? "Selecione..."} />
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

      {campo.tipo === "radio" && (
        <RadioGroup
          value={(valor as string) ?? ""}
          onValueChange={onChange}
          className="gap-2 pt-1"
        >
          {campo.opcoes?.map((opcao) => (
            <div key={opcao} className="flex items-center gap-2">
              <RadioGroupItem value={opcao} id={`${idDom}-${opcao}`} />
              <Label htmlFor={`${idDom}-${opcao}`} className="font-normal">
                {opcao}
              </Label>
            </div>
          ))}
        </RadioGroup>
      )}

      {campo.tipo === "multiselect" && (
        <div className="grid gap-2 pt-1 sm:grid-cols-2">
          {campo.opcoes?.map((opcao) => {
            const selecionados = Array.isArray(valor) ? valor : [];
            const marcado = selecionados.includes(opcao);
            return (
              <div key={opcao} className="flex items-center gap-2">
                <Checkbox
                  id={`${idDom}-${opcao}`}
                  checked={marcado}
                  onCheckedChange={(checked) => {
                    onChange(
                      checked
                        ? [...selecionados, opcao]
                        : selecionados.filter((o) => o !== opcao),
                    );
                  }}
                />
                <Label htmlFor={`${idDom}-${opcao}`} className="font-normal">
                  {opcao}
                </Label>
              </div>
            );
          })}
        </div>
      )}

      {erro ? (
        <p className="text-xs font-medium text-destructive">{erro}</p>
      ) : (
        campo.ajuda && <p className="text-xs text-muted-foreground">{campo.ajuda}</p>
      )}
    </div>
  );
}
