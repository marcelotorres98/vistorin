"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useApi } from "@/lib/useApi";
import { mensagemDoErro } from "@/lib/api";
import { evento, PRECO_PLANO } from "@/lib/analytics";

export type Compra = "AVULSO" | "PACOTE3";
export type Ciclo = "mensal" | "anual";

/**
 * Leva ao checkout do Stripe: crédito avulso (cartão ou Pix) ou assinatura
 * do Perito (mensal ou anual). Com `laudoId`, o crédito comprado é aplicado
 * nesse laudo assim que o pagamento confirmar.
 */
export function useCompra() {
  const api = useApi();
  const [redirecionando, setRedirecionando] = useState(false);

  async function comprar(compra: Compra, laudoId?: string) {
    setRedirecionando(true);
    try {
      const { url } = await api.post<{ url: string }>("/api/stripe/comprar", { compra, laudoId });
      evento("begin_checkout", { currency: "BRL", value: PRECO_PLANO[compra], items: [{ item_name: compra }] });
      window.location.href = url;
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível iniciar a compra.");
      setRedirecionando(false);
    }
  }

  async function assinar(ciclo: Ciclo) {
    setRedirecionando(true);
    try {
      const { url } = await api.post<{ url: string }>("/api/stripe/create-checkout-session", {
        plano: "PERITO",
        ciclo,
      });
      const item = ciclo === "anual" ? "PERITO_ANUAL" : "PERITO";
      evento("begin_checkout", { currency: "BRL", value: PRECO_PLANO[item], items: [{ item_name: item }] });
      window.location.href = url;
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível iniciar a assinatura.");
      setRedirecionando(false);
    }
  }

  async function portal() {
    setRedirecionando(true);
    try {
      const { url } = await api.get<{ url: string }>("/api/stripe/portal");
      window.location.href = url;
    } catch {
      toast.error("Não foi possível abrir o portal de assinatura.");
      setRedirecionando(false);
    }
  }

  return { comprar, assinar, portal, redirecionando };
}
