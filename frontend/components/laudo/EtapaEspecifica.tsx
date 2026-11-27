"use client";

import { Fragment, type ReactNode } from "react";
import type { CampoTemplate, TipoLaudo } from "@/types/laudo";
import { campoPreenchido, secoesDoTemplate } from "@/lib/templates/grupos";
import { CampoDinamico, campoLargo, radioEmSegmentos, type ValorCampo } from "./CampoDinamico";
import { LayoutEtapa, type ItemIndice } from "./form/LayoutEtapa";
import { MatrizEscala, Secao } from "./form/primitivos";

interface Props {
  tipo: TipoLaudo;
  campos: CampoTemplate[];
  respostas: Record<string, ValorCampo>;
  onChange: (id: string, valor: ValorCampo) => void;
  /** Bloco extra, em linha inteira, logo depois de um campo (ex.: o croqui). */
  depoisDoCampo?: (id: string) => ReactNode;
  /** Seções a mais depois dos campos (ex.: capítulos do laudo pericial). */
  secoesExtras?: SecaoExtra[];
}

export interface SecaoExtra {
  id: string;
  titulo: string;
  descricao?: string;
  /** Linha sob o título no índice ("12 capítulos", "2 sem resposta"). */
  detalhe?: string;
  pendente?: boolean;
  conteudo: ReactNode;
}

type Bloco = { tipo: "campo"; campo: CampoTemplate } | { tipo: "matriz"; campos: CampoTemplate[] };

/**
 * Campos de escolha única seguidos e com a MESMA escala viram uma matriz
 * (uma linha por item). É o caso das condições pré-existentes da cautelar e
 * da avaliação da manutenção na inspeção predial.
 */
function emBlocos(campos: CampoTemplate[]): Bloco[] {
  const blocos: Bloco[] = [];
  const mesmaEscala = (a: CampoTemplate, b: CampoTemplate) =>
    a.tipo === "radio" &&
    b.tipo === "radio" &&
    (a.opcoes?.length ?? 0) <= 6 &&
    (a.opcoes ?? []).join("|") === (b.opcoes ?? []).join("|");
  for (const campo of campos) {
    const ultimo = blocos[blocos.length - 1];
    if (ultimo?.tipo === "matriz" && mesmaEscala(ultimo.campos[0], campo)) {
      ultimo.campos.push(campo);
    } else if (ultimo?.tipo === "campo" && mesmaEscala(ultimo.campo, campo)) {
      blocos[blocos.length - 1] = { tipo: "matriz", campos: [ultimo.campo, campo] };
    } else {
      blocos.push({ tipo: "campo", campo });
    }
  }
  return blocos;
}

/** "Sim — sem expressão" → "Sem expressão": cabe no segmento sem perder sentido. */
function rotulosCurtos(opcoes: string[]): Record<string, string> | undefined {
  if (!opcoes.some((o) => o.startsWith("Sim — "))) return undefined;
  return Object.fromEntries(
    opcoes.map((o) => {
      const curto = o.replace(/^Sim — /, "");
      return [o, curto.charAt(0).toUpperCase() + curto.slice(1)];
    }),
  );
}

export function EtapaEspecifica({ tipo, campos, respostas, onChange, depoisDoCampo, secoesExtras = [] }: Props) {
  const secoes = secoesDoTemplate(tipo, campos);

  const progresso = (cs: CampoTemplate[]) => {
    const obrig = cs.filter((c) => c.obrigatorio);
    return { feitos: obrig.filter((c) => campoPreenchido(respostas[c.id])).length, total: obrig.length };
  };

  const indice: ItemIndice[] = secoes.map((s) => {
    const p = progresso(s.campos);
    const faltam = p.total - p.feitos;
    return {
      id: `secao-${s.id}`,
      titulo: s.titulo,
      estado: p.total === 0 ? undefined : faltam === 0 ? "completo" : "pendente",
      detalhe: faltam > 0 ? (faltam === 1 ? "falta 1 obrigatório" : `faltam ${faltam} obrigatórios`) : undefined,
    };
  });

  for (const x of secoesExtras) {
    indice.push({ id: `secao-${x.id}`, titulo: x.titulo, detalhe: x.detalhe, estado: x.pendente ? "pendente" : undefined });
  }

  return (
    <LayoutEtapa indice={indice}>
      {secoes.map((s, n) => (
        <Secao
          key={s.id}
          id={`secao-${s.id}`}
          numero={String(n + 1).padStart(2, "0")}
          titulo={s.titulo}
          descricao={s.descricao}
          progresso={progresso(s.campos)}
        >
          <div className="grid gap-x-6 gap-y-6 md:grid-cols-2">
            {emBlocos(s.campos).map((bloco) => {
              if (bloco.tipo === "matriz") {
                const opcoes = bloco.campos[0].opcoes ?? [];
                return (
                  <div key={bloco.campos[0].id} className="md:col-span-2">
                    <MatrizEscala
                      opcoes={opcoes}
                      rotulos={rotulosCurtos(opcoes)}
                      linhas={bloco.campos.map((c) => ({
                        id: c.id,
                        rotulo: c.label,
                        obrigatorio: c.obrigatorio,
                        ajuda: c.ajuda,
                        valor: typeof respostas[c.id] === "string" ? (respostas[c.id] as string) : "",
                      }))}
                      onChange={onChange}
                    />
                  </div>
                );
              }
              const { campo } = bloco;
              const extra = depoisDoCampo?.(campo.id);
              // Segmentos com 4 opções precisam da largura toda para não quebrar.
              const largo =
                campoLargo(campo) ||
                (campo.tipo === "radio" && radioEmSegmentos(campo.opcoes) && (campo.opcoes?.length ?? 0) > 3);
              return (
                <Fragment key={campo.id}>
                  <div className={largo ? "md:col-span-2" : undefined}>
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
        </Secao>
      ))}
      {secoesExtras.map((x, n) => (
        <Secao
          key={x.id}
          id={`secao-${x.id}`}
          numero={String(secoes.length + n + 1).padStart(2, "0")}
          titulo={x.titulo}
          descricao={x.descricao}
        >
          {x.conteudo}
        </Secao>
      ))}
    </LayoutEtapa>
  );
}
