import { Check, Minus } from "lucide-react";
import { COMPARATIVO, type ValorPlano } from "@/lib/planos";

/**
 * Comparativo do teste, do laudo avulso e do Perito, com uma linha de explicação por recurso.
 * Usado na landing (pública) e em /planos (app) — a mesma lista nos dois.
 *
 * No celular vira lista empilhada: a tabela de 4 colunas com a explicação do
 * recurso não cabe em 375px, e rolagem horizontal escondia justamente os
 * valores de cada plano.
 */
const NOMES = ["Teste grátis", "Avulso", "Perito"] as const;
const COR_NOME = ["text-cinza-700", "text-accent", "text-critical"] as const;

function Valor({ v }: { v: ValorPlano }) {
  if (v === "sim") return <Check aria-label="Incluído" className="mx-auto h-4 w-4 text-success" />;
  if (v === "nao")
    return <Minus aria-label="Não incluído" className="mx-auto h-4 w-4 text-cinza-600" />;
  return <span className="font-tech text-cinza-700">{v}</span>;
}

export function TabelaPlanos() {
  return (
    <>
      {/* Celular: um bloco por recurso, com as três opções lado a lado. */}
      <ul className="divide-y divide-fio border border-fio bg-white sm:hidden">
        {COMPARATIVO.map((row) => (
          <li key={row.feature} className={row.destaque ? "border-l-4 border-l-aco bg-aco-100/70 p-4" : "p-4"}>
            {row.destaque && <p className="kicker mb-1.5 text-aco-700">O que mais economiza tempo</p>}
            <p className="text-[15px] font-medium text-ink">{row.feature}</p>
            {row.d && (
              <p className="mt-0.5 text-[13px] leading-snug text-cinza-600">{row.d}</p>
            )}
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-[13px]">
              {row.valores.map((v, i) => (
                <div key={i} className="bg-superficie px-1 py-2">
                  <dt className={`mb-1 text-[11px] font-medium uppercase tracking-wide ${COR_NOME[i]}`}>
                    {NOMES[i]}
                  </dt>
                  <dd>
                    <Valor v={v} />
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {/* Tablet e desktop: tabela. */}
      <div className="hidden overflow-x-auto border border-fio bg-white sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-fio bg-superficie text-left">
              <th className="p-3 font-medium text-cinza-700">Recurso</th>
              {NOMES.map((n, i) => (
                <th key={n} className={`w-[16%] p-3 text-center font-medium ${COR_NOME[i]}`}>
                  {n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARATIVO.map((row) => (
              <tr
                key={row.feature}
                className={`border-b border-fio last:border-0 ${row.destaque ? "bg-aco-100/70" : ""}`}
              >
                <td className={`p-3 align-top ${row.destaque ? "border-l-4 border-l-aco" : ""}`}>
                  {row.destaque && <span className="kicker mb-1 block text-aco-700">O que mais economiza tempo</span>}
                  <span className={row.destaque ? "font-semibold text-ink" : "text-ink"}>{row.feature}</span>
                  {row.d && (
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-cinza-600">
                      {row.d}
                    </span>
                  )}
                </td>
                {row.valores.map((v, i) => (
                  <td key={i} className="p-3 text-center align-top">
                    <Valor v={v} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
