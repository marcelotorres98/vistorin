"use client";

import type { CampoTemplate } from "@/types/laudo";
import { CampoDinamico, type ValorCampo } from "./CampoDinamico";

interface Props {
  campos: CampoTemplate[];
  respostas: Record<string, ValorCampo>;
  onChange: (id: string, valor: ValorCampo) => void;
}

export function EtapaEspecifica({ campos, respostas, onChange }: Props) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {campos.map((campo) => {
        // Campos textarea/multiselect ocupam a linha inteira
        const largura =
          campo.tipo === "textarea" || campo.tipo === "multiselect"
            ? "md:col-span-2"
            : "";
        return (
          <div key={campo.id} className={largura}>
            <CampoDinamico
              campo={campo}
              valor={respostas[campo.id]}
              onChange={(valor) => onChange(campo.id, valor)}
            />
          </div>
        );
      })}
    </div>
  );
}
