"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { PerfilConta } from "@/types/oferta";
import { usePerfil } from "@/lib/usePerfil";

/**
 * Aviso em "Meus laudos" para quem não tem como criar o próximo laudo: sem
 * assinatura, sem crédito e com o teste já usado (oferta de 12/2026 — o
 * antigo limite de 2 laudos por mês do Gratuito acabou).
 */
export function LimiteBanner() {
  const { perfil } = usePerfil<PerfilConta>();
  if (!perfil?.oferta || perfil.oferta.novoLaudo !== null) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
      <span className="flex items-center gap-2 text-amber-900">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        Para criar um novo laudo, compre um laudo avulso (cartão ou Pix) ou assine o Perito. Seus
        laudos continuam aqui.
      </span>
      <Link
        href="/planos"
        className="shrink-0 rounded-sm bg-accent px-3 py-1.5 font-medium text-white hover:bg-accent-hover"
      >
        Ver opções →
      </Link>
    </div>
  );
}
