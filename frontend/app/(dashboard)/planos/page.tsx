"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Minus } from "lucide-react";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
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
    recursos: ["2 laudos por mês", "Enriquecimento de texto com IA", "PDF com marca d'água"],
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
      "Logo e carimbo no PDF",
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
      "Causa provável de cada anomalia",
      "Modelo de linguagem premium",
      "Exportação em DOCX",
    ],
  },
];

const COMPARATIVO: { feature: string; valores: [string, string, string] }[] = [
  { feature: "Laudos por mês", valores: ["2", "Ilimitados", "Ilimitados"] },
  { feature: "Tipos de laudo disponíveis", valores: ["6", "6", "6"] },
  { feature: "Enriquecimento de texto com IA", valores: ["sim", "sim", "sim"] },
  { feature: "Diagnóstico por IA", valores: ["nao", "sim", "sim"] },
  { feature: "Recomendação por IA", valores: ["nao", "sim", "sim"] },
  // A classificação é do responsável técnico e vale em todos os planos.
  { feature: "Classificação de grau de risco", valores: ["sim", "sim", "sim"] },
  { feature: "Causa provável da anomalia", valores: ["nao", "nao", "sim"] },
  { feature: "Mapa de localização no PDF", valores: ["nao", "sim", "sim"] },
  { feature: "PDF sem marca d'água", valores: ["nao", "sim", "sim"] },
  { feature: "Exportação DOCX", valores: ["nao", "nao", "sim"] },
  { feature: "Logo e carimbo no PDF", valores: ["nao", "sim", "sim"] },
  { feature: "Upload de fotos nas observações", valores: ["sim", "sim", "sim"] },
  { feature: "Legenda automática de fotos", valores: ["sim", "sim", "sim"] },
];

const FAQ: { p: string; r: string }[] = [
  {
    p: "O laudo gerado tem validade jurídica?",
    r: "Sim. O laudo é um documento técnico assinado pelo profissional habilitado. O Vistorin estrutura o documento — a responsabilidade técnica e a assinatura são do engenheiro ou arquiteto que o emite.",
  },
  {
    p: "Preciso de ART para usar o Vistorin?",
    r: "A ART é obrigação do profissional, independente da ferramenta utilizada. O Vistorin não emite ART, mas o documento gerado é compatível com a emissão de ART junto ao CREA.",
  },
  {
    p: "Posso cancelar quando quiser?",
    r: "Sim. Sem multa ou fidelidade. Cancele a qualquer momento pelo portal de assinatura nas Configurações.",
  },
  {
    p: "Os laudos ficam salvos se eu cancelar?",
    r: "Sim. Seus laudos ficam disponíveis para download mesmo após o cancelamento, porém sem possibilidade de gerar novos.",
  },
  {
    p: "O PDF gerado tem a minha logo?",
    r: "Sim, para planos Profissional e Perito. Configure sua logo e carimbo em Configurações → Identidade do laudo.",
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
      return <span className="text-sm font-medium text-ink-secondary">Plano atual</span>;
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
        <h1 className="font-display text-2xl font-semibold text-navy-900">Escolha seu plano</h1>
        <p className="text-ink-secondary">Comece grátis. Faça upgrade quando precisar.</p>
      </div>

      {/* Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {PLANOS.map((p) => (
          <div
            key={p.id}
            className={cn(
              "relative flex flex-col rounded-md border bg-white p-6",
              p.destaque ? "border-accent shadow-elevated ring-1 ring-accent" : "border-border shadow-card",
            )}
          >
            {p.destaque && (
              <span className="absolute -top-3 left-6 rounded-sm bg-accent px-2 py-0.5 font-tech text-[10px] uppercase tracking-wider text-white">
                Mais popular
              </span>
            )}
            <h3 className="font-display font-semibold text-navy-900">{p.nome}</h3>
            <p className="mt-3 font-tech text-3xl font-medium text-navy-900">
              {p.preco}
              <span className="text-base text-ink-muted">{p.periodo}</span>
            </p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink-secondary">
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
        <h2 className="font-display text-lg font-semibold text-navy-900">Comparativo completo</h2>
        <div className="mt-4 overflow-x-auto rounded-md border border-border bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-navy-50 text-left">
                <th className="p-3 font-medium text-ink-secondary">Recurso</th>
                <th className="p-3 text-center font-medium text-ink-secondary">Gratuito</th>
                <th className="p-3 text-center font-medium text-accent">Profissional</th>
                <th className="p-3 text-center font-medium text-critical">Perito</th>
              </tr>
            </thead>
            <tbody>
              {COMPARATIVO.map((row) => (
                <tr key={row.feature} className="border-b border-border last:border-0">
                  <td className="p-3 text-ink">{row.feature}</td>
                  {row.valores.map((v, i) => (
                    <td key={i} className="p-3 text-center">
                      {v === "sim" ? (
                        <Check className="mx-auto h-4 w-4 text-success" />
                      ) : v === "nao" ? (
                        <Minus className="mx-auto h-4 w-4 text-ink-muted" />
                      ) : (
                        <span className="font-tech text-ink-secondary">{v}</span>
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
        <h2 className="font-display text-lg font-semibold text-navy-900">Dúvidas frequentes</h2>
        <div className="mt-4 space-y-4">
          {FAQ.map((f) => (
            <div key={f.p} className="rounded-md border border-border bg-white p-4">
              <p className="font-medium text-navy-900">{f.p}</p>
              <p className="mt-1 text-sm text-ink-secondary">{f.r}</p>
            </div>
          ))}
        </div>
      </div>

      <p className="border-t border-border pt-6 text-xs leading-relaxed text-ink-muted">
        O Vistorin é uma ferramenta de apoio à elaboração de laudos técnicos. O conteúdo, a análise
        e a responsabilidade técnica pelo documento são integralmente do profissional habilitado que
        o assina.
      </p>
    </div>
  );
}
