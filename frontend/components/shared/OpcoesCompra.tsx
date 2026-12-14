"use client";

import { Button } from "@/components/ui/button";
import type { OfertaConta } from "@/types/oferta";
import { brl, PRECOS } from "@/lib/planos";
import { useCompra } from "@/lib/useCompra";

/**
 * Botões de compra: laudo avulso, pacote de 3 e Perito (mensal e anual).
 *
 * Só aparece o que o servidor tem configurado (`oferta.disponiveis`): sem o
 * preço no Stripe, o botão some em vez de falhar no clique. Com `laudoId`, o
 * crédito comprado já libera esse laudo.
 */
export function OpcoesCompra({
  oferta,
  laudoId,
  semAssinatura = false,
  className,
}: {
  oferta: OfertaConta | undefined;
  laudoId?: string;
  /** Esconde a assinatura (ex.: quem já assina). */
  semAssinatura?: boolean;
  className?: string;
}) {
  const { comprar, assinar, redirecionando } = useCompra();
  const d = oferta?.disponiveis;
  if (!d) return null;

  const mensal = d.peritoMensalCentavos / 100;
  const algum = d.avulso || d.pacote3 || (!semAssinatura && (d.peritoMensal || d.peritoAnual));
  if (!algum) {
    return (
      <p className={className ?? "text-sm text-cinza-700"}>
        A compra pelo site estará disponível em breve. Enquanto isso, fale com a gente em
        contato@vistorin.com.br.
      </p>
    );
  }

  return (
    <div className={className ?? "flex flex-col gap-2 sm:flex-row sm:flex-wrap"}>
      {d.avulso && (
        <Button variant="accent" onClick={() => comprar("AVULSO", laudoId)} disabled={redirecionando}>
          {laudoId ? "Desbloquear este laudo" : "Comprar 1 laudo"} — {brl(PRECOS.avulso)}
        </Button>
      )}
      {d.pacote3 && (
        <Button variant="outline" onClick={() => comprar("PACOTE3", laudoId)} disabled={redirecionando}>
          3 laudos — {brl(PRECOS.pacote3)}
        </Button>
      )}
      {!semAssinatura && d.peritoMensal && (
        <Button variant="outline" onClick={() => assinar("mensal")} disabled={redirecionando}>
          Assinar Perito — {brl(mensal)}/mês
        </Button>
      )}
      {!semAssinatura && d.peritoAnual && (
        <Button variant="outline" onClick={() => assinar("anual")} disabled={redirecionando}>
          Perito anual — {brl(PRECOS.peritoAnual)}
        </Button>
      )}
    </div>
  );
}
