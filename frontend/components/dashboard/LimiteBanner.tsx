"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { eventoUmaVez, PRECO_PLANO } from "@/lib/analytics";

interface MeResposta {
  id: string;
  criadoEm?: string;
  plano: Plano;
  laudosMes: number;
  mesReferencia?: string | null;
  limites: { laudosPorMes: number | null };
}

export function LimiteBanner() {
  const api = useApi();
  // Limite do plano quando atingido (vem de /me); null = abaixo do limite.
  const [limiteAtingido, setLimiteAtingido] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("upgrade=success")) {
      toast.success("Assinatura ativada! Bem-vindo ao novo plano.");
      // Conversão de assinatura, uma vez por sessão de checkout do Stripe.
      const q = new URLSearchParams(window.location.search);
      const plano = q.get("plano") ?? "";
      eventoUmaVez(`vistorin_purchase_${q.get("sessao") ?? Date.now()}`, "purchase", {
        currency: "BRL",
        value: PRECO_PLANO[plano] ?? 0,
        transaction_id: q.get("sessao") ?? undefined,
        items: [{ item_name: plano || "assinatura", price: PRECO_PLANO[plano] ?? 0, quantity: 1 }],
      });
      window.history.replaceState({}, "", "/dashboard");
    }
    api
      .get<MeResposta>("/api/usuarios/me")
      .then((me) => {
        // Conversão de cadastro: conta criada há pouco, contada uma vez.
        if (me.criadoEm && Date.now() - new Date(me.criadoEm).getTime() < 30 * 60_000) {
          eventoUmaVez(`vistorin_signup_${me.id}`, "sign_up", { method: "clerk" });
        }
        const mesAtual = new Date().toISOString().slice(0, 7);
        const limite = me.limites?.laudosPorMes;
        const usados = me.mesReferencia === mesAtual ? me.laudosMes : 0;
        if (me.plano === "GRATUITO" && limite != null && usados >= limite) {
          setLimiteAtingido(limite);
        }
      })
      .catch((e) => console.error("[LimiteBanner] falha ao buscar /me:", e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (limiteAtingido == null) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
      <span className="flex items-center gap-2 text-amber-900">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        Você atingiu o limite de {limiteAtingido} {limiteAtingido === 1 ? "laudo" : "laudos"} este
        mês. Faça upgrade para continuar.
      </span>
      <Link
        href="/planos"
        className="shrink-0 rounded-sm bg-accent px-3 py-1.5 font-medium text-white hover:bg-accent-hover"
      >
        Ver planos →
      </Link>
    </div>
  );
}
