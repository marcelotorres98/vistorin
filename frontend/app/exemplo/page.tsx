import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Exemplo de laudo — Vistorin",
  description:
    "Veja um laudo de Vistoria Cautelar gerado pelo Vistorin, conforme a ABNT NBR 13752:2024 e a norma do IBAPE/SP, com dados fictícios.",
};

/*
 * Fac-símile RESUMIDO de uma Vistoria Cautelar no layout atual do PDF
 * (backend/src/services/pdf.ts, layoutVersion 12). Se o documento mudar, esta
 * página muda junto: ela é o link "Ver exemplo de laudo" da landing e das
 * páginas de modelo.
 *
 * A cautelar é vistoria de constatação (NBR 13752:2024, 6.4.1 e 7.3.3.2): a
 * ficha não tem diagnóstico, causa nem recomendação.
 */

const td = "border border-slate-200 p-1.5";
const th = `${td} bg-slate-50 font-semibold`;

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h3 className="border-b border-slate-300 pb-1 font-sans text-[13px] font-semibold text-tinta">
        {titulo}
      </h3>
      <div className="mt-2 text-[13px] leading-relaxed text-slate-800">{children}</div>
    </div>
  );
}

function Tabela({ linhas }: { linhas: [string, string][] }) {
  return (
    <table className="w-full border-collapse text-[12px]">
      <tbody>
        {linhas.map(([k, v]) => (
          <tr key={k}>
            <td className={`w-2/5 ${th}`}>{k}</td>
            <td className={td}>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Omitido({ texto }: { texto: string }) {
  return <p className="mt-5 text-center font-sans text-[11px] italic text-slate-400">[ {texto} ]</p>;
}

export default function ExemploPage() {
  return (
    <div className="min-h-screen bg-superficie">
      <header className="border-b border-fio bg-white">
        <div className="container flex h-14 items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-cinza-700 hover:text-tinta">
            <ArrowLeft className="h-4 w-4" />
            Voltar para o início
          </Link>
          <Link href="/sign-up" className="rounded-sm bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
            Criar conta
          </Link>
        </div>
      </header>

      <main className="container max-w-3xl py-10">
        <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-tinta">
          Exemplo de laudo gerado pelo Vistorin
        </h1>
        <p className="mt-1 text-cinza-700">
          Vistoria Cautelar, resumida — dados fictícios para demonstração. Cada tipo de laudo tem a
          sua própria estrutura; veja todos em{" "}
          <Link href="/modelo-de-laudo" className="text-accent underline">
            modelos de laudo
          </Link>{" "}
          e o{" "}
          <Link href="/exemplo/laudo-pericial" className="text-accent underline">
            exemplo de laudo pericial
          </Link>
          .
        </p>

        {/* Documento (fac-símile do PDF) */}
        <div
          className="mx-auto mt-6 rounded-md border border-slate-300 bg-white p-8"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          <div className="flex items-start justify-between border-b-[3px] border-navy-900 pb-3">
            <div className="font-sans text-lg font-bold text-tinta">
              Vistorin
              <span className="block text-[8px] font-normal tracking-wider text-accent">
                LAUDO TÉCNICO DE ENGENHARIA
              </span>
            </div>
            <div className="text-right">
              <div className="font-tech text-sm font-bold text-tinta">LAUDO Nº VC-2026-001</div>
              <div className="text-[11px] text-slate-600">Vistoria Cautelar</div>
            </div>
          </div>

          <Secao titulo="Identificação">
            <table className="w-full border-collapse text-[12px]">
              <tbody>
                <tr>
                  <td className={th}>Solicitante</td>
                  <td className={td}>Construtora Exemplo Ltda.</td>
                  <td className={th}>CNPJ</td>
                  <td className={td}>00.000.000/0001-00</td>
                </tr>
                <tr>
                  <td className={th}>Objeto da vistoria</td>
                  <td className={td} colSpan={3}>
                    Rua das Acácias, 123 — Centro, São Paulo - SP
                  </td>
                </tr>
                <tr>
                  <td className={th}>Data da vistoria</td>
                  <td className={td}>15/06/2026</td>
                  <td className={th}>ART/RRT</td>
                  <td className={td}>0000000000000</td>
                </tr>
                <tr>
                  <td className={th}>Responsável técnico</td>
                  <td className={td}>João da Silva, Engenheiro Civil</td>
                  <td className={th}>CREA/CAU</td>
                  <td className={td}>0000000000</td>
                </tr>
              </tbody>
            </table>
            <div className="mt-2 flex h-28 items-center justify-center rounded border border-slate-200 bg-slate-100 font-sans text-[11px] text-slate-400">
              [ Mapa: imóvel vistoriado (V) e obra (O) ]
            </div>
            <p className="mt-1 text-center text-[11px] italic text-slate-500">
              Croqui de localização — V: imóvel vistoriado · O: obra geradora da vistoria
            </p>
          </Secao>

          <Secao titulo="2. Objetivo">
            Este laudo tem por objetivo perpetuar a memória do estado do imóvel vistoriado antes das
            obras indicadas, identificando anomalias, manifestações patológicas e falhas e
            caracterizando tipologia, padrão construtivo, estado de conservação e idade, conforme a
            ABNT NBR 13752:2024 (item 7.3.3.2) e a Norma de Vistoria Cautelar de Vizinhança do
            IBAPE/SP (2025). Como vistoria de constatação, não determina causas, responsabilidades
            nem soluções.
          </Secao>

          <Omitido texto="1. Introdução e 3. Metodologia" />

          <Secao titulo="4. Nível de Vistoria">
            <p>
              <span className="font-bold text-tinta">Nível 2 — adotado neste laudo.</span>{" "}
              Caracterizações externas e internas: tipologia, padrão construtivo (revestimentos de
              piso, parede e forro, esquadrias e fachadas), estado de conservação, anomalias e falhas
              existentes e elementos aderidos relevantes. O laudo apresenta também os níveis 1 e 3,
              conforme a norma do IBAPE/SP.
            </p>
          </Secao>

          <Secao titulo="5. Caracterização do Imóvel e da Obra">
            <Tabela
              linhas={[
                ["Relação do imóvel com a obra", "Imóvel vizinho (lindeiro)"],
                ["Tipo de edificação", "Residencial unifamiliar"],
                ["Número de pavimentos", "2"],
                ["Obra que motivou a vistoria", "Edifício residencial de 12 pavimentos com dois subsolos"],
                ["Padrão construtivo (IBAPE/SP)", "Médio"],
                ["Uso e ocupação", "Ocupado — uso residencial"],
                ["Autorização de acesso ao imóvel", "Termo de autorização assinado"],
              ]}
            />
          </Secao>

          <Secao titulo="6. Condições Pré-Existentes">
            <Tabela
              linhas={[
                ["Estado de conservação (IBAPE/SP)", "Regular"],
                ["Fissuras/trincas pré-existentes", "Sim — sem expressão"],
                ["Infiltrações/umidade", "Não observado"],
                ["Recalques/movimentações", "Não observado"],
              ]}
            />
          </Secao>

          <Omitido texto="7. Quadro-Resumo das Constatações" />

          <Secao titulo="8. Constatações">
            <div className="overflow-hidden rounded border border-slate-200">
              <div className="bg-navy-900 px-3.5 py-2 font-sans text-white">
                <div className="text-[12px] font-bold">Constatação 01 — Fissura vertical na fachada frontal</div>
                <div className="text-[10px] text-white/75">Vedações verticais · Fachada frontal</div>
              </div>
              <div className="p-3.5">
                <p className="text-justify">
                  Na fachada frontal, junto ao canto superior esquerdo do vão da janela da sala, foi
                  observada fissura vertical com abertura aproximada de 1&nbsp;mm e cerca de 60&nbsp;cm
                  de extensão, acompanhada de discreto descolamento do reboco no trecho adjacente.
                </p>
                <div className="mt-3 flex flex-col items-center">
                  <div className="flex h-40 w-[65%] items-center justify-center rounded border border-slate-200 bg-slate-100 font-sans text-[11px] text-slate-400">
                    [ Foto ]
                  </div>
                  <p className="mt-1 text-center text-[11px] italic text-slate-500">
                    Figura 1 — Fissura vertical junto ao vão da janela da sala (foto de 15/06/2026, 09:42)
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-2 font-sans text-[11px] text-slate-500">
              Na cautelar, a ficha descreve o fato — local, características, extensão. Sem causa e
              sem recomendação de reparo, como pede a NBR 13752 para a vistoria de constatação.
            </p>
          </Secao>

          <Omitido texto="9. Conclusão" />

          <Secao titulo="10. Ressalvas e Condições Limitantes">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                A vistoria teve caráter não destrutivo e baseou-se em inspeção visual, sem remoção de
                revestimentos, aberturas ou intervenções na edificação.
              </li>
              <li>
                A área de abrangência da vistoria, e portanto os imóveis vistoriados, foi definida
                pelo contratante. Imóveis não vistoriados não estão cobertos por este laudo.
              </li>
              <li>
                O documento retrata as condições existentes na data da vistoria. Manifestações
                patológicas podem evoluir, e alterações posteriores não estão cobertas por ele.
              </li>
            </ul>
          </Secao>

          <div className="mt-12 text-center text-[12px]">
            <div className="mx-auto w-64 border-t border-slate-800 pt-1.5 font-bold">João da Silva</div>
            <div>Engenheiro Civil</div>
            <div>Responsável Técnico</div>
            <div>CREA/CAU nº 0000000000 · ART/RRT nº 0000000000000</div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-8 rounded-md border border-accent/30 bg-accent/5 p-6 text-center">
          <p className="font-display text-[21px] font-semibold text-tinta">Gostou? Faça o seu.</p>
          <p className="mt-1 text-sm text-cinza-700">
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
