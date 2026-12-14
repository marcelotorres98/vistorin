"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useApi } from "@/lib/useApi";
import { eventoUmaVez, PRECO_PLANO } from "@/lib/analytics";
import { avisarPerfilAtualizado } from "@/lib/usePerfil";

/** Consulta do pagamento avulso: rápida no começo; o Pix pode levar minutos. */
const ESPERA_COMPRA_MS = (tentativa: number) => (tentativa < 15 ? 2_000 : 6_000);
const TENTATIVAS_COMPRA = 15 + 95; // ~30 s + ~9,5 min

function limparUrl() {
  window.history.replaceState({}, "", window.location.pathname);
}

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
    let parado = false;
    if (q.get("upgrade") === "success") {
      toast.success("Assinatura ativada! Bem-vindo ao Perito.");
      const plano = q.get("plano") ?? "";
      const item = plano === "PERITO" && q.get("ciclo") === "anual" ? "PERITO_ANUAL" : plano;
      const sessao = q.get("sessao");
      eventoUmaVez(`vistorin_purchase_${sessao ?? Date.now()}`, "purchase", {
        currency: "BRL",
        value: PRECO_PLANO[item] ?? 0,
        transaction_id: sessao ?? undefined,
        items: [{ item_name: item || "assinatura", price: PRECO_PLANO[item] ?? 0, quantity: 1 }],
      });
      limparUrl();
      avisarPerfilAtualizado();
    }

    // Compra avulsa: o Stripe volta com ?compra=ok. Cartão confirma na hora;
    // Pix pode levar alguns instantes — a tela acompanha até confirmar.
    if (q.get("compra") === "cancelada") {
      toast("Compra cancelada. Nada foi cobrado.");
      limparUrl();
    }
    const sessaoCompra = q.get("compra") === "ok" ? q.get("sessao") : null;
    if (sessaoCompra) {
      const item = q.get("item") ?? "AVULSO";
      const doLaudo = window.location.pathname.startsWith("/laudo/");
      limparUrl();
      const aviso = toast.loading("Confirmando o pagamento…");
      let tentativa = 0;
      const consultar = () => {
        if (parado) return;
        api
          .get<{ status: "pago" | "pendente" | "expirado" }>(`/api/stripe/compra/${encodeURIComponent(sessaoCompra)}`)
          .then((r) => {
            if (r.status === "pago") {
              toast.success(
                doLaudo
                  ? "Pagamento confirmado. O laudo está liberado para emitir."
                  : item === "PACOTE3"
                    ? "Pagamento confirmado. Você tem 3 créditos de laudo."
                    : "Pagamento confirmado. Seu crédito de laudo está disponível.",
                { id: aviso },
              );
              eventoUmaVez(`vistorin_purchase_${sessaoCompra}`, "purchase", {
                currency: "BRL",
                value: PRECO_PLANO[item] ?? 0,
                transaction_id: sessaoCompra,
                items: [{ item_name: item, price: PRECO_PLANO[item] ?? 0, quantity: 1 }],
              });
              avisarPerfilAtualizado();
              return;
            }
            if (r.status === "expirado") {
              toast.error("O pagamento não foi concluído. Nada foi cobrado.", { id: aviso });
              return;
            }
            throw new Error("pendente");
          })
          .catch(() => {
            tentativa++;
            if (tentativa >= TENTATIVAS_COMPRA) {
              toast("Ainda aguardando a confirmação do pagamento. Assim que o Pix for confirmado, o crédito aparece na sua conta.", {
                id: aviso,
                duration: 15_000,
              });
              return;
            }
            if (tentativa === 15) toast.loading("Aguardando a confirmação do Pix…", { id: aviso });
            setTimeout(consultar, ESPERA_COMPRA_MS(tentativa));
          });
      };
      consultar();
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
    return () => {
      parado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
