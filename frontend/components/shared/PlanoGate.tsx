"use client";

import { Lock, Sparkles } from "lucide-react";
import type { Plano } from "@/types/laudo";
import { cn } from "@/lib/utils";

const RANK: Record<Plano, number> = {
  GRATUITO: 0,
  PROFISSIONAL: 1,
  PERITO: 2,
};

/**
 * Como o recurso bloqueado é oferecido. Desde a oferta de 12/2026 o
 * Profissional não é vendido: tudo o que ele tinha vem no Perito e no laudo
 * avulso (o teste também tem, mas só uma vez por conta).
 */
const ROTULO: Record<Plano, string> = {
  GRATUITO: "Gratuito",
  PROFISSIONAL: "Perito ou avulso",
  PERITO: "Perito ou avulso",
};

export function temPlano(atual: Plano, necessario: Plano): boolean {
  return RANK[atual] >= RANK[necessario];
}

/**
 * Link para os planos que NÃO tira o usuário de onde ele está.
 *
 * Antes ia para /configuracoes na mesma aba: quem clicasse no cadeado no meio
 * do laudo perdia a tela e o contexto. Abre em aba nova, sempre.
 */
export function LinkPlanos({
  children,
  className,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <a
      href="/planos"
      target="_blank"
      rel="noopener noreferrer"
      title={title}
      className={className}
    >
      {children}
    </a>
  );
}

/**
 * Selo discreto ao lado de um campo: a REDAÇÃO automática exige plano superior,
 * mas o campo continua aberto para escrever à mão.
 *
 * Essa é a regra do produto: o plano limita a assistência, nunca o documento.
 * Bloquear o campo impediria o profissional de escrever o laudo dele.
 */
export function SeloPlano({
  planoNecessario,
  texto,
  className,
}: {
  planoNecessario: Plano;
  /** Sobrescreve o texto padrão ("Redação automática no plano X"). */
  texto?: string;
  className?: string;
}) {
  return (
    <LinkPlanos
      title="Disponível no Perito e no laudo avulso"
      className={cn(
        "inline-flex items-center gap-1.5 border border-aco/40 bg-aco-100 px-2 py-0.5",
        "font-display text-[10px] uppercase leading-none tracking-[0.12em] text-aco-800",
        "transition-colors hover:border-aco hover:bg-aco hover:text-papel",
        className,
      )}
    >
      <Sparkles className="h-3 w-3 shrink-0" strokeWidth={1.5} />
      {texto ?? `Redação automática · ${ROTULO[planoNecessario]}`}
    </LinkPlanos>
  );
}

interface Props {
  planoNecessario: Plano;
  planoAtual: Plano;
  children: React.ReactNode;
  className?: string;
}

/**
 * Bloqueio real de funcionalidade — usar apenas onde não existe alternativa
 * manual (ex.: exportação DOCX). Para campos de texto, use `SeloPlano`: o
 * profissional precisa poder escrever o próprio laudo.
 */
export function PlanoGate({ planoNecessario, planoAtual, children, className }: Props) {
  if (temPlano(planoAtual, planoNecessario)) return <>{children}</>;

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div className="pointer-events-none select-none opacity-40 blur-[4px]" aria-hidden>
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-papel/60">
        <LinkPlanos
          title="Disponível no Perito e no laudo avulso"
          className="inline-flex items-center gap-1.5 border border-aco bg-white px-3 py-1.5 font-display text-[11px] uppercase tracking-[0.12em] text-aco hover:bg-aco hover:text-papel"
        >
          <Lock className="h-3 w-3" />
          {ROTULO[planoNecessario]}
        </LinkPlanos>
      </div>
    </div>
  );
}
