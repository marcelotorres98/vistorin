"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useApi } from "@/lib/useApi";
import { eventoUmaVez, PRECO_PLANO } from "@/lib/analytics";

/** Conta criada há menos que isto conta como cadastro novo. */
const JANELA_CADASTRO_MS = 24 * 60 * 60 * 1000;
const CHAVE_SESSAO = "vistorin_rastreio_cadastro";

/**
 * Conversões do Google (cadastro e assinatura), em TODAS as páginas do app.
 *
 * Antes ficavam só em "Meus laudos": quem se cadastrava pelo botão de assinar
 * (volta para /planos) ou por um link direto para outra página nunca passava
 * por lá, e o cadastro não chegava ao GA4 nem ao Google Ads — 7 contas novas
 * para 1 evento principal no mês (11/2026).
 */
export function RastreioConversoes() {
  const api = useApi();

  useEffect(() => {
    // Assinatura: o Stripe devolve para a URL com ?upgrade=success.
    const q = new URLSearchParams(window.location.search);
    if (q.get("upgrade") === "success") {
      toast.success("Assinatura ativada! Bem-vindo ao novo plano.");
      const plano = q.get("plano") ?? "";
      const sessao = q.get("sessao");
      eventoUmaVez(`vistorin_purchase_${sessao ?? Date.now()}`, "purchase", {
        currency: "BRL",
        value: PRECO_PLANO[plano] ?? 0,
        transaction_id: sessao ?? undefined,
        items: [{ item_name: plano || "assinatura", price: PRECO_PLANO[plano] ?? 0, quantity: 1 }],
      });
      window.history.replaceState({}, "", window.location.pathname);
    }

    // Cadastro: uma consulta por sessão do navegador basta.
    try {
      if (sessionStorage.getItem(CHAVE_SESSAO)) return;
    } catch {
      /* armazenamento bloqueado: consulta assim mesmo */
    }
    api
      .get<{ id: string; criadoEm?: string }>("/api/usuarios/me")
      .then((me) => {
        try {
          sessionStorage.setItem(CHAVE_SESSAO, "1");
        } catch {
          /* idem */
        }
        if (me.criadoEm && Date.now() - new Date(me.criadoEm).getTime() < JANELA_CADASTRO_MS) {
          eventoUmaVez(`vistorin_signup_${me.id}`, "sign_up", { method: "clerk" });
        }
      })
      .catch(() => {
        /* servidor acordando: tenta na próxima página */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
