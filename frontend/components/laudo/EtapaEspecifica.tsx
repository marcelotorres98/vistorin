"use client";

import { Fragment, type ReactNode } from "react";
import type { CampoTemplate } from "@/types/laudo";
import { CampoDinamico, type ValorCampo } from "./CampoDinamico";

interface Props {
  campos: CampoTemplate[];
  respostas: Record<string, ValorCampo>;
  onChange: (id: string, valor: ValorCampo) => void;
  /** Bloco extra, em linha inteira, logo depois de um campo (ex.: o croqui). */
  depoisDoCampo?: (id: string) => ReactNode;
}

export function EtapaEspecifica({ campos, respostas, onChange, depoisDoCampo }: Props) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {campos.map((campo) => {
        // Campos textarea/multiselect ocupam a linha inteira
        const largura =
          campo.tipo === "textarea" || campo.tipo === "multiselect" || campo.tipo === "lista"
            ? "md:col-span-2"
            : "";
        const extra = depoisDoCampo?.(campo.id);
        return (
          <Fragment key={campo.id}>
            <div className={largura}>
              <CampoDinamico
                campo={campo}
                valor={respostas[campo.id]}
                onChange={(valor) => onChange(campo.id, valor)}
              />
            </div>
            {extra ? <div className="md:col-span-2">{extra}</div> : null}
          </Fragment>
        );
      })}
    </div>
  );
}
