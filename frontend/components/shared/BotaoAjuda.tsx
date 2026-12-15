"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, LifeBuoy, Lightbulb, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { canaisSuporte, type MotivoContato } from "@/lib/suporte";
import { cn } from "@/lib/utils";

const CONFIG: Record<
  MotivoContato,
  { rotulo: string; rotuloMenu: string; icone: typeof LifeBuoy; intro: React.ReactNode }
> = {
  ajuda: {
    rotulo: "Ajuda",
    rotuloMenu: "Ajuda — fale com a gente",
    icone: LifeBuoy,
    intro: "Dúvida ou problema? Fale com a equipe Vistorin.",
  },
  sugestao: {
    rotulo: "Sugestões",
    rotuloMenu: "Sugestões de melhoria",
    icone: Lightbulb,
    intro: (
      <>
        Tem uma ideia ou viu algo que pode melhorar? Conte para a gente — lemos todas as
        mensagens.
      </>
    ),
  },
};

/**
 * Botão de contato do cabeçalho: abre um painel com os canais (Gmail, Outlook,
 * app de e-mail e o endereço para copiar).
 *
 * `motivo` separa Ajuda de Sugestões (assunto do e-mail diferente).
 * `variante="menu"` é a versão do menu mobile (painel inline, sem flutuar).
 */
export function BotaoContato({
  motivo,
  variante = "barra",
}: {
  motivo: MotivoContato;
  variante?: "barra" | "menu";
}) {
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const canais = canaisSuporte(motivo);
  const cfg = CONFIG[motivo];
  const Icone = cfg.icone;

  // Fecha ao clicar fora ou com Esc.
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(canais.email);
      setCopiado(true);
      toast.success("E-mail copiado.");
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error(`Não foi possível copiar. O endereço é ${canais.email}`);
    }
  }

  const opcao =
    "flex min-h-[44px] w-full items-center gap-2.5 px-3 text-left text-[14px] text-tinta hover:bg-superficie";

  const painel = (
    <div
      role="menu"
      className={cn(
        "border border-fio bg-white py-2 shadow-lg rounded-md",
        variante === "barra" ? "absolute right-0 top-full z-50 mt-2 w-72" : "mt-2",
      )}
    >
      <p className="px-3 pb-2 text-[13px] text-cinza-600">{cfg.intro}</p>

      {canais.whatsapp && (
        <a href={canais.whatsapp} target="_blank" rel="noopener noreferrer" className={opcao}>
          <MessageCircle className="h-4 w-4 text-success" />
          WhatsApp
        </a>
      )}

      <a href={canais.gmail} target="_blank" rel="noopener noreferrer" className={opcao}>
        <Mail className="h-4 w-4 text-aco" />
        Escrever pelo Gmail
      </a>
      <a href={canais.outlook} target="_blank" rel="noopener noreferrer" className={opcao}>
        <Mail className="h-4 w-4 text-aco" />
        Escrever pelo Outlook
      </a>
      <a href={canais.mailto} className={opcao}>
        <Mail className="h-4 w-4 text-cinza-600" />
        Abrir no app de e-mail
      </a>

      <div className="mt-1 border-t border-fio px-3 pt-2">
        <p className="text-[12px] text-cinza-600">Ou escreva para</p>
        <button
          type="button"
          onClick={copiar}
          className="mt-1 flex w-full items-center justify-between gap-2 border border-fio px-2.5 py-2 font-tech text-[13px] text-tinta hover:bg-superficie rounded-md"
        >
          <span className="truncate">{canais.email}</span>
          {copiado ? (
            <Check className="h-4 w-4 shrink-0 text-success" />
          ) : (
            <Copy className="h-4 w-4 shrink-0 text-cinza-600" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div ref={raiz} className={cn(variante === "barra" && "relative ml-2")}>
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-haspopup="menu"
        className={
          variante === "barra"
            ? "flex items-center gap-1.5 border border-papel/30 px-3 py-1.5 text-[14px] text-papel transition-colors hover:bg-papel/10 rounded-md"
            : "flex min-h-[44px] w-full items-center gap-2 border-l-2 border-transparent pl-3 text-[15px] text-papel"
        }
      >
        <Icone className="h-4 w-4" />
        {variante === "barra" ? cfg.rotulo : cfg.rotuloMenu}
      </button>
      {aberto && painel}
    </div>
  );
}

/** Atalhos usados no cabeçalho. */
export function BotaoAjuda({ variante = "barra" }: { variante?: "barra" | "menu" }) {
  return <BotaoContato motivo="ajuda" variante={variante} />;
}

export function BotaoSugestao({ variante = "barra" }: { variante?: "barra" | "menu" }) {
  return <BotaoContato motivo="sugestao" variante={variante} />;
}
