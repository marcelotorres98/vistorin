"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Minus } from "lucide-react";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { evento, PRECO_PLANO } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const PLANOS: {
  id: Plano;
  nome: string;
  preco: string;
  periodo: string;
  destaque?: boolean;
  recursos: string[];
}[] = [
  {
    id: "GRATUITO",
    nome: "Gratuito",
    preco: "R$0",
    periodo: "",
    recursos: [
      "2 laudos por mês",
      "3 redações assistidas por laudo",
      "Sua logo e carimbo no PDF",
      "PDF com marca Vistorin",
    ],
  },
  {
    id: "PROFISSIONAL",
    nome: "Profissional",
    preco: "R$49",
    periodo: "/mês",
    destaque: true,
    recursos: [
      "Laudos ilimitados",
      "Diagnóstico por IA",
      "Recomendação por IA",
      "Mapa de localização no PDF",
      "PDF sem marca d'água",
      "Emissão em nome da empresa",
    ],
  },
  {
    id: "PERITO",
    nome: "Perito",
    preco: "R$99",
    periodo: "/mês",
    /*
     * "Classificação de criticidade" e "Referência normativa (NBR)" saíram:
     * a classificação de risco vale em TODOS os planos desde que deixou de ser
     * sugerida pela IA — é ato do responsável técnico, não recurso pago — e o
     * campo de norma por anomalia foi retirado do formulário e do documento.
     */
    recursos: [
      "Tudo do Profissional",
      "Redação que lê as fotos da anomalia",
      "Causa provável de cada anomalia",
      "Exportação em DOCX",
    ],
  },
];

const COMPARATIVO: { feature: string; valores: [string, string, string] }[] = [
  { feature: "Laudos por mês", valores: ["2", "Ilimitados", "Ilimitados"] },
  { feature: "Tipos de laudo disponíveis", valores: ["6", "6", "6"] },
  { feature: "Redação técnica assistida", valores: ["3 por laudo", "Ilimitada", "Ilimitada"] },
  { feature: "Diagnóstico por IA", valores: ["nao", "sim", "sim"] },
  { feature: "Recomendação por IA", valores: ["nao", "sim", "sim"] },
  // A classificação é do responsável técnico e vale em todos os planos.
  { feature: "Classificação de grau de risco", valores: ["sim", "sim", "sim"] },
  // O plano define o que a IA redige; o que você escreve sempre vai para o laudo.
  { feature: "Diagnóstico, causa e recomendação escritos por você", valores: ["sim", "sim", "sim"] },
  { feature: "Redação que lê as fotos da anomalia", valores: ["nao", "nao", "sim"] },
  { feature: "Causa provável da anomalia", valores: ["nao", "nao", "sim"] },
  { feature: "Reescrever respondendo às pendências", valores: ["nao", "nao", "sim"] },
  { feature: "Mapa de localização no PDF", valores: ["nao", "sim", "sim"] },
  { feature: "PDF sem marca d'água", valores: ["nao", "sim", "sim"] },
  { feature: "Exportação DOCX", valores: ["nao", "nao", "sim"] },
  // O PDF imprime logo e carimbo em todos os planos; a página dizia o contrário.
  { feature: "Logo e carimbo no PDF", valores: ["sim", "sim", "sim"] },
  { feature: "Upload de fotos nas observações", valores: ["sim", "sim", "sim"] },
  { feature: "Legenda automática de fotos", valores: ["nao", "sim", "sim"] },
  { feature: "Emitir em nome da empresa", valores: ["nao", "sim", "sim"] },
];

const FAQ: { p: string; r: string }[] = [
  {
    p: "O laudo gerado tem validade jurídica?",
    r: "Sim. O laudo é um documento técnico assinado pelo profissional habilitado. O Vistorin estrutura o documento — a responsabilidade técnica e a assinatura são do engenheiro ou arquiteto que o emite.",
  },
  {
    p: "Preciso de ART para usar o Vistorin?",
    r: "A ART é obrigação do profissional, independente da ferramenta utilizada. O Vistorin não emite ART, mas o documento gerado é compatível com a emissão de ART (CREA) ou RRT (CAU).",
  },
  {
    p: "Posso cancelar quando quiser?",
    r: "Sim. Sem multa ou fidelidade. Cancele a qualquer momento pelo portal de assinatura nas Configurações.",
  },
  {
    p: "Os laudos ficam salvos se eu cancelar?",
    r: "Sim. Seus laudos continuam na conta e disponíveis para download. Ao cancelar, a conta volta ao plano Gratuito, com 2 laudos por mês.",
  },
  {
    p: "O PDF gerado tem a minha logo?",
    r: "Sim, em todos os planos. Configure sua logo e carimbo em Configurações → Identidade do laudo.",
  },
];

const RANK: Record<Plano, number> = { GRATUITO: 0, PROFISSIONAL: 1, PERITO: 2 };

export default function PlanosPage() {
  const api = useApi();
  const [plano, setPlano] = useState<Plano | null>(null);
  const [redirecionando, setRedirecionando] = useState(false);

  useEffect(() => {
    api
      .get<{ plano: Plano }>("/api/usuarios/me")
      .then((m) => setPlano(m.plano))
      .catch(() => setPlano("GRATUITO"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function assinar(p: "PROFISSIONAL" | "PERITO") {
    setRedirecionando(true);
    try {
      const { url } = await api.post<{ url: string }>("/api/stripe/create-checkout-session", {
        plano: p,
      });
      evento("begin_checkout", { currency: "BRL", value: PRECO_PLANO[p], items: [{ item_name: p }] });
      window.location.href = url;
    } catch {
      toast.error("Não foi possível iniciar o checkout.");
      setRedirecionando(false);
    }
  }

  async function portal() {
    setRedirecionando(true);
    try {
      const { url } = await api.get<{ url: string }>("/api/stripe/portal");
      window.location.href = url;
    } catch {
      toast.error("Não foi possível abrir o portal.");
      setRedirecionando(false);
    }
  }

  function acao(cardId: Plano) {
    if (!plano) return null;
    if (cardId === plano) {
      return <span className="text-sm font-medium text-cinza-700">Plano atual</span>;
    }
    const sobe = RANK[cardId] > RANK[plano];
    if (cardId === "GRATUITO") {
      // downgrade para gratuito → portal
      return (
        <Button variant="outline" className="w-full" onClick={portal} disabled={redirecionando}>
          Fazer downgrade
        </Button>
      );
    }
    if (sobe) {
      return (
        <Button
          variant={cardId === "PROFISSIONAL" ? "accent" : "default"}
          className="w-full"
          onClick={() => assinar(cardId as "PROFISSIONAL" | "PERITO")}
          disabled={redirecionando}
        >
          {plano === "GRATUITO" ? `Assinar ${cardId === "PROFISSIONAL" ? "Profissional" : "Perito"}` : "Fazer upgrade"}
        </Button>
      );
    }
    // descer de Perito p/ Profissional → portal
    return (
      <Button variant="outline" className="w-full" onClick={portal} disabled={redirecionando}>
        Fazer downgrade
      </Button>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div>
        <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-tinta">Escolha seu plano</h1>
        <p className="text-cinza-700">Comece grátis. Faça upgrade quando precisar.</p>
      </div>

      {/* Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {PLANOS.map((p) => (
          <div
            key={p.id}
            className={cn(
              "relative flex flex-col rounded-md border bg-white p-6",
              p.destaque ? "border-accent  ring-1 ring-accent" : "border-fio ",
            )}
          >
            {p.destaque && (
              <span className="absolute -top-3 left-6 rounded-sm bg-accent px-2 py-0.5 font-tech text-[10px] uppercase tracking-wider text-white">
                Mais popular
              </span>
            )}
            <h3 className="font-display font-semibold text-tinta">{p.nome}</h3>
            <p className="mt-3 font-tech text-3xl font-medium text-tinta">
              {p.preco}
              <span className="text-base text-cinza-600">{p.periodo}</span>
            </p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-cinza-700">
              {p.recursos.map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  {r}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex h-10 items-center justify-center">{acao(p.id)}</div>
          </div>
        ))}
      </div>

      {/* Comparativo */}
      <div>
        <h2 className="font-display text-[21px] font-semibold text-tinta">Comparativo completo</h2>
        <div className="mt-4 overflow-x-auto border border-fio bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-fio bg-superficie text-left">
                <th className="p-3 font-medium text-cinza-700">Recurso</th>
                <th className="p-3 text-center font-medium text-cinza-700">Gratuito</th>
                <th className="p-3 text-center font-medium text-accent">Profissional</th>
                <th className="p-3 text-center font-medium text-critical">Perito</th>
              </tr>
            </thead>
            <tbody>
              {COMPARATIVO.map((row) => (
                <tr key={row.feature} className="border-b border-fio last:border-0">
                  <td className="p-3 text-ink">{row.feature}</td>
                  {row.valores.map((v, i) => (
                    <td key={i} className="p-3 text-center">
                      {v === "sim" ? (
                        <Check className="mx-auto h-4 w-4 text-success" />
                      ) : v === "nao" ? (
                        <Minus className="mx-auto h-4 w-4 text-cinza-600" />
                      ) : (
                        <span className="font-tech text-cinza-700">{v}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ */}
      <div>
        <h2 className="font-display text-[21px] font-semibold text-tinta">Dúvidas frequentes</h2>
        <div className="mt-4 space-y-4">
          {FAQ.map((f) => (
            <div key={f.p} className="border border-fio bg-white p-4">
              <p className="font-medium text-tinta">{f.p}</p>
              <p className="mt-1 text-sm text-cinza-700">{f.r}</p>
            </div>
          ))}
        </div>
      </div>

      <p className="border-t border-fio pt-6 text-xs leading-relaxed text-cinza-600">
        O Vistorin é uma ferramenta de apoio à elaboração de laudos técnicos. O conteúdo, a análise
        e a responsabilidade técnica pelo documento são integralmente do profissional habilitado que
        o assina.
      </p>
    </div>
  );
}
