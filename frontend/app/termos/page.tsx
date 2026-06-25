import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = { title: "Termos de Uso — Vistorin" };

export default function TermosPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="container max-w-2xl py-12">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-navy-900">
          <ArrowLeft className="h-4 w-4" />
          Voltar para o início
        </Link>

        <h1 className="mt-6 font-display text-2xl font-semibold text-navy-900">Termos de Uso</h1>
        <p className="mt-1 text-sm text-ink-muted">Última atualização: junho de 2026</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-ink">
          <section>
            <h2 className="font-display font-semibold text-navy-900">1. Sobre o serviço</h2>
            <p className="mt-2">
              O Vistorin é uma ferramenta de apoio técnico à elaboração de laudos de engenharia. A
              plataforma organiza o processo de vistoria, eleva a linguagem técnica das observações e
              monta o documento no formato adequado.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-navy-900">2. Responsabilidade técnica</h2>
            <p className="mt-2">
              O conteúdo, a análise técnica e a responsabilidade pelo laudo são integralmente do
              profissional habilitado que o assina. O Vistorin não substitui o julgamento técnico do
              engenheiro ou arquiteto, não emite ART e não se responsabiliza pelo conteúdo dos
              documentos gerados pelos usuários.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-navy-900">3. Planos e cancelamento</h2>
            <p className="mt-2">
              O plano Gratuito permite até 2 laudos por mês. Os planos Profissional e Perito são
              assinaturas mensais recorrentes, sem fidelidade. O cancelamento pode ser feito a
              qualquer momento pelo portal de assinatura em Configurações, com acesso mantido até o
              fim do período já pago. Laudos já criados continuam disponíveis para download após o
              cancelamento.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-navy-900">4. Limitação de responsabilidade</h2>
            <p className="mt-2">
              O Vistorin é fornecido &quot;como está&quot;. Não nos responsabilizamos por decisões
              tomadas com base nos documentos gerados, nem por eventuais imprecisões no conteúdo
              produzido com auxílio de inteligência artificial, cuja revisão é responsabilidade do
              profissional usuário.
            </p>
          </section>
        </div>

        <p className="mt-10 border-t border-border pt-6 text-sm text-ink-secondary">
          Veja também nossa{" "}
          <Link href="/privacidade" className="text-accent underline">
            Política de Privacidade
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
