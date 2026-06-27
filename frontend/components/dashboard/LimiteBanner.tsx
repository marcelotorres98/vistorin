"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";

interface MeResposta {
  plano: Plano;
  laudosMes: number;
  mesReferencia?: string | null;
  limites: { laudosPorMes: number | null };
}

export function LimiteBanner() {
  const api = useApi();
  const [noLimite, setNoLimite] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("upgrade=success")) {
      toast.success("Assinatura ativada! Bem-vindo ao novo plano.");
      window.history.replaceState({}, "", "/dashboard");
    }
    api
      .get<MeResposta>("/api/usuarios/me")
      .then((me) => {
        const mesAtual = new Date().toISOString().slice(0, 7);
        const limite = me.limites?.laudosPorMes;
        const usados = me.mesReferencia === mesAtual ? me.laudosMes : 0;
        if (me.plano === "GRATUITO" && limite != null && usados >= limite) {
          setNoLimite(true);
        }
      })
      .catch((e) => console.error("[LimiteBanner] falha ao buscar /me:", e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!noLimite) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
      <span className="flex items-center gap-2 text-amber-900">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        Você atingiu o limite de 2 laudos este mês. Faça upgrade para continuar.
      </span>
      <Link
        href="/configuracoes"
        className="shrink-0 rounded-sm bg-accent px-3 py-1.5 font-medium text-white hover:bg-accent-hover"
      >
        Ver planos →
      </Link>
    </div>
  );
}
