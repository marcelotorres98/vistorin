"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import type { PerfilConta } from "@/types/oferta";
import { usePerfil } from "@/lib/usePerfil";
import { useCompra } from "@/lib/useCompra";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TabelaPlanos } from "@/components/shared/TabelaPlanos";
import { brl, CARTOES, DESTAQUE_PLANO, PARA_QUEM, PRECOS, RECURSOS_PLANO, type CartaoId } from "@/lib/planos";
import { FAQ_OFERTA } from "@/lib/faqOferta";

export default function PlanosPage() {
  const { perfil } = usePerfil<PerfilConta>();
  const { comprar, assinar, portal, redirecionando } = useCompra();
  const oferta = perfil?.oferta;
  const d = oferta?.disponiveis;
  const fundador = Boolean(oferta?.fundador);

  function preco(id: CartaoId, padrao: string) {
    if (id === "PERITO" && fundador) return brl(PRECOS.peritoFundador);
    return padrao;
  }

  function acao(id: CartaoId) {
    if (!perfil) return null;
    const plano = perfil.plano;

    if (id === "TESTE") {
      if (plano !== "GRATUITO") return <span className="text-sm text-cinza-700">Incluído na sua assinatura</span>;
      if (oferta?.testeDisponivel)
        return (
          <Button asChild variant="outline" className="w-full">
            <Link href="/novo-laudo">Começar o teste</Link>
          </Button>
        );
      return <span className="text-sm text-cinza-700">Teste já usado nesta conta</span>;
    }

    if (id === "AVULSO") {
      if (plano !== "GRATUITO") return <span className="text-sm text-cinza-700">Sua assinatura já cobre os laudos</span>;
      if (!d?.avulso && !d?.pacote3) return <span className="text-sm text-cinza-700">Em breve</span>;
      return (
        <div className="flex w-full flex-col gap-2">
          {d?.avulso && (
            <Button variant="accent" className="w-full" onClick={() => comprar("AVULSO")} disabled={redirecionando}>
              Comprar 1 laudo — {brl(PRECOS.avulso)}
            </Button>
          )}
          {d?.pacote3 && (
            <Button variant="outline" className="w-full" onClick={() => comprar("PACOTE3")} disabled={redirecionando}>
              3 laudos — {brl(PRECOS.pacote3)}
            </Button>
          )}
        </div>
      );
    }

    // PERITO
    if (plano === "PERITO")
      return (
        <div className="flex w-full flex-col items-center gap-2">
          <span className="text-sm font-medium text-cinza-700">Plano atual{fundador ? " · Fundador" : ""}</span>
          {perfil.stripeSubscriptionId && (
            <Button variant="outline" className="w-full" onClick={portal} disabled={redirecionando}>
              Gerenciar assinatura
            </Button>
          )}
        </div>
      );
    if (plano === "PROFISSIONAL")
      return (
        <span className="text-center text-sm text-cinza-700">
          Para mudar do Profissional para o Perito, fale com contato@vistorin.com.br.
        </span>
      );
    if (!d?.peritoMensal && !d?.peritoAnual) return <span className="text-sm text-cinza-700">Em breve</span>;
    return (
      <div className="flex w-full flex-col gap-2">
        {d?.peritoMensal && (
          <Button className="w-full" onClick={() => assinar("mensal")} disabled={redirecionando}>
            Assinar mensal — {brl(d.peritoMensalCentavos / 100)}/mês
          </Button>
        )}
        {d?.peritoAnual && (
          <Button variant="outline" className="w-full" onClick={() => assinar("anual")} disabled={redirecionando}>
            Assinar anual — {brl(PRECOS.peritoAnual)}
          </Button>
        )}
      </div>
    );
  }

  const creditos = oferta?.creditos.disponiveis ?? 0;

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div>
        <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-tinta">
          Teste, laudo avulso ou Perito
        </h1>
        <p className="text-cinza-700">
          Comece com um laudo de teste. Depois, pague por laudo ou assine o Perito.
        </p>
        {creditos > 0 && (
          <p className="mt-3 border-l-4 border-l-aco bg-aco-100 px-3 py-2 text-sm text-aco-900">
            Você tem {creditos} {creditos === 1 ? "crédito de laudo disponível" : "créditos de laudo disponíveis"}
            {oferta?.creditos.proximoVencimento &&
              ` (${creditos === 1 ? "vale" : "o primeiro vence"} até ${new Date(oferta.creditos.proximoVencimento).toLocaleDateString("pt-BR")})`}
            . <Link href="/novo-laudo" className="font-medium underline">Criar um laudo</Link>
          </p>
        )}
      </div>

      {/* Cartões */}
      <div className="grid gap-5 md:grid-cols-3">
        {CARTOES.map((p, idx) => (
          <div
            key={p.id}
            className={cn(
              "relative flex flex-col rounded-md border bg-white p-6",
              p.id === "PERITO" ? "border-accent ring-1 ring-accent" : "border-fio",
            )}
          >
            {p.id === "PERITO" && (
              <span className="absolute -top-3 left-6 rounded-sm bg-accent px-2 py-0.5 font-tech text-[10px] uppercase tracking-wider text-white">
                {fundador ? "Preço de fundador" : "Mais completo"}
              </span>
            )}
            <h3 className="font-display font-semibold text-tinta">{p.nome}</h3>
            <p className="mt-3 font-tech text-3xl font-medium text-tinta">
              {preco(p.id, p.preco)}
              <span className="text-base text-cinza-600">{p.periodo}</span>
            </p>
            <p className="mt-1 text-[12.5px] text-cinza-600">{p.nota}</p>
            <p className="mt-2 text-[13px] leading-snug text-cinza-700">{PARA_QUEM[idx]}</p>
            {DESTAQUE_PLANO[idx] && (
              <p className="mt-4 border-l-4 border-l-aco bg-aco-100 px-3 py-2.5 text-[13.5px] font-medium leading-snug text-aco-900">
                {DESTAQUE_PLANO[idx]}
              </p>
            )}
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-cinza-700">
              {RECURSOS_PLANO[idx].map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  {r}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex min-h-10 items-center justify-center">{acao(p.id)}</div>
          </div>
        ))}
      </div>

      {/* Comparativo */}
      <div>
        <h2 className="font-display text-[21px] font-semibold text-tinta">Comparativo completo</h2>
        <div className="mt-4">
          <TabelaPlanos />
        </div>
      </div>

      {/* FAQ */}
      <div>
        <h2 className="font-display text-[21px] font-semibold text-tinta">Dúvidas frequentes</h2>
        <div className="mt-4 space-y-4">
          {FAQ_OFERTA.map((f) => (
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
