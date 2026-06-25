import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Exemplo de laudo — Vistorin",
  description: "Veja um laudo de Vistoria Cautelar gerado pelo Vistorin, com dados fictícios.",
};

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h3 className="border-b border-slate-300 pb-1 font-sans text-[13px] font-semibold text-navy-900">
        {titulo}
      </h3>
      <div className="mt-2 text-[13px] leading-relaxed text-slate-800">{children}</div>
    </div>
  );
}

export default function ExemploPage() {
  return (
    <div className="min-h-screen bg-navy-100">
      <header className="border-b border-border bg-white">
        <div className="container flex h-14 items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-navy-900">
            <ArrowLeft className="h-4 w-4" />
            Voltar para o início
          </Link>
          <Link href="/sign-up" className="rounded-sm bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
            Criar conta
          </Link>
        </div>
      </header>

      <main className="container max-w-3xl py-10">
        <h1 className="font-display text-2xl font-semibold text-navy-900">
          Exemplo de laudo gerado pelo Vistorin
        </h1>
        <p className="mt-1 text-ink-secondary">Vistoria Cautelar — dados fictícios para demonstração.</p>

        {/* Documento (fac-símile do PDF) */}
        <div
          className="mx-auto mt-6 rounded-md border border-slate-300 bg-white p-8 shadow-card"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          <div className="flex items-start justify-between border-b-[3px] border-navy-900 pb-3">
            <div className="font-sans text-lg font-bold text-navy-900">
              Vistorin
              <span className="block text-[8px] font-normal tracking-wider text-accent">
                LAUDO TÉCNICO DE ENGENHARIA
              </span>
            </div>
            <div className="text-right">
              <div className="font-tech text-sm font-bold text-navy-900">LAUDO Nº VC-2026-001</div>
              <div className="text-[11px] text-slate-600">Vistoria Cautelar</div>
            </div>
          </div>

          <Secao titulo="Dados do Solicitante">
            <table className="w-full border-collapse text-[12px]">
              <tbody>
                <tr>
                  <td className="border border-slate-200 bg-slate-50 p-1.5 font-semibold">Cliente</td>
                  <td className="border border-slate-200 p-1.5">Construtora Exemplo Ltda.</td>
                  <td className="border border-slate-200 bg-slate-50 p-1.5 font-semibold">CNPJ</td>
                  <td className="border border-slate-200 p-1.5">00.000.000/0001-00</td>
                </tr>
                <tr>
                  <td className="border border-slate-200 bg-slate-50 p-1.5 font-semibold">Endereço</td>
                  <td className="border border-slate-200 p-1.5" colSpan={3}>
                    Rua das Acácias, 123 — Centro, São Paulo - SP
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-200 bg-slate-50 p-1.5 font-semibold">Data</td>
                  <td className="border border-slate-200 p-1.5">15/06/2026</td>
                  <td className="border border-slate-200 bg-slate-50 p-1.5 font-semibold">Responsável</td>
                  <td className="border border-slate-200 p-1.5">Eng. João da Silva</td>
                </tr>
              </tbody>
            </table>
          </Secao>

          <Secao titulo="1. Introdução">
            O presente laudo de Vistoria Cautelar foi elaborado a pedido do solicitante, com o objetivo
            de registrar as condições físicas e o estado de conservação do imóvel vizinho previamente
            ao início das obras indicadas, em conformidade com as normas técnicas brasileiras.
          </Secao>

          <Secao titulo="4. Caracterização da Edificação">
            <table className="w-full border-collapse text-[12px]">
              <tbody>
                {[
                  ["Relação do imóvel com a obra", "Imóvel vizinho (lindeiro)"],
                  ["Tipo de edificação", "Residencial unifamiliar"],
                  ["Número de pavimentos", "2"],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <td className="w-2/5 border border-slate-200 bg-slate-50 p-1.5 font-semibold">{k}</td>
                    <td className="border border-slate-200 p-1.5">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Secao>

          <Secao titulo="6. Constatações">
            <div className="rounded border border-slate-200 p-3.5">
              <div className="font-sans text-[12px] font-bold text-navy-900">Observação 1</div>
              <p className="mt-1.5 text-justify">
                Constatou-se fissura vertical de aproximadamente 1&nbsp;mm na alvenaria da fachada
                frontal, próxima ao vão da janela, acompanhada de discreto descolamento do reboco.
              </p>
              <p className="mt-2">
                <span className="font-bold text-navy-900">Diagnóstico:</span> manifestação patológica
                de origem provável em movimentação térmica do revestimento.
              </p>
              <p className="mt-1.5">
                <span className="font-bold text-navy-900">Recomendação:</span> tratamento da fissura
                com selante flexível e monitoramento por fissurômetro.
              </p>
              <span className="mt-2 inline-block rounded bg-[#FEF9C3] px-2 py-0.5 font-sans text-[10px] font-bold text-[#854D0E]">
                Criticidade: MÉDIA
              </span>
              <div className="mt-3 flex flex-col items-center">
                <div className="flex h-40 w-[65%] items-center justify-center rounded border border-slate-200 bg-slate-100 text-[11px] text-slate-400">
                  [ Foto da observação ]
                </div>
                <p className="mt-1 text-center text-[11px] italic text-slate-500">
                  Figura 1 — Fissura na fachada frontal
                </p>
              </div>
            </div>
          </Secao>

          <div className="mt-12 text-center text-[12px]">
            <div className="mx-auto w-64 border-t border-slate-800 pt-1.5 font-bold">Eng. João da Silva</div>
            <div>CREA/CAU nº 0000000000</div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-8 rounded-md border border-accent/30 bg-accent/5 p-6 text-center">
          <p className="font-display text-lg font-semibold text-navy-900">Gostou? Faça o seu.</p>
          <p className="mt-1 text-sm text-ink-secondary">
            Crie sua conta grátis e gere laudos técnicos profissionais em minutos.
          </p>
          <Link
            href="/sign-up"
            className="mt-4 inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 font-medium text-white hover:bg-accent-hover"
          >
            Criar conta grátis
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
