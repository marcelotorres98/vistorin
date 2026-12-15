import Link from "next/link";
import type { Plano } from "@/types/laudo";
import type { PerfilConta } from "@/types/oferta";
import { cn } from "@/lib/utils";

/**
 * Selo da conta na barra superior: o que a pessoa tem agora.
 *
 * - Perito (com "Fundador" para quem assinou no lançamento) ou Profissional
 *   (legado, fora de venda);
 * - sem assinatura: os créditos avulsos, o teste grátis ainda disponível ou
 *   "Sem créditos" — nesses casos o selo leva a /planos.
 *
 * Fica sobre campo escuro, então usa os tons claros da rampa. O roxo é cor de
 * ESTADO reservada ao plano — não aparece em botão, link ou decoração.
 * Ponto quadrado 6×6, como todo indicador de status do sistema.
 */
type Tom = "perito" | "profissional" | "neutro" | "credito";

const TOM: Record<Tom, { texto: string; ponto: string }> = {
  perito: { texto: "text-estado-plano-texto", ponto: "bg-estado-plano" },
  profissional: { texto: "text-aco-300", ponto: "bg-aco" },
  credito: { texto: "text-papel", ponto: "bg-aco-300" },
  neutro: { texto: "text-aco-200", ponto: "bg-aco-300" },
};

const NOME_PLANO: Record<Plano, string> = { GRATUITO: "Gratuito", PROFISSIONAL: "Profissional", PERITO: "Perito" };

export function seloDaConta(perfil: PerfilConta): { label: string; detalhe?: string; tom: Tom; link: boolean } {
  const { plano, oferta } = perfil;
  if (plano === "PERITO") return { label: "Perito", detalhe: oferta?.fundador ? "Fundador" : undefined, tom: "perito", link: false };
  if (plano === "PROFISSIONAL") return { label: "Profissional", tom: "profissional", link: false };
  // Backend sem a oferta nova (deploy em andamento): o nome do plano, como antes.
  if (!oferta) return { label: NOME_PLANO[plano], tom: "neutro", link: false };
  const n = oferta.creditos.disponiveis;
  if (n > 0) return { label: "Avulso", detalhe: `${n} ${n === 1 ? "crédito" : "créditos"}`, tom: "credito", link: true };
  if (oferta.testeDisponivel) return { label: "Teste grátis", tom: "neutro", link: true };
  return { label: "Sem créditos", tom: "neutro", link: true };
}

export function PlanoBadge({ perfil, className }: { perfil: PerfilConta; className?: string }) {
  const s = seloDaConta(perfil);
  const tom = TOM[s.tom];
  const classe = cn(
    "inline-flex items-center gap-2 rounded-full border border-papel/25 bg-papel/[0.06] px-3 py-1",
    "text-[12.5px] font-medium leading-none",
    tom.texto,
    s.link && "transition-colors hover:border-papel/60",
    className,
  );
  const conteudo = (
    <>
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", tom.ponto)} />
      {s.label}
      {s.detalhe && <span className="text-aco-300">· {s.detalhe}</span>}
    </>
  );
  return s.link ? (
    <Link href="/planos" className={classe} title="Ver opções: laudo avulso e Perito">
      {conteudo}
    </Link>
  ) : (
    <span className={classe}>{conteudo}</span>
  );
}
