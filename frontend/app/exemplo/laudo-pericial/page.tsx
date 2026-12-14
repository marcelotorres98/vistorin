import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Exemplo de laudo pericial — Vistorin",
  description:
    "Veja um laudo pericial de engenharia gerado pelo Vistorin, conforme a ABNT NBR 13752:2024 e o art. 473 do CPC: capítulos, nexo causal, quesitos e anexos, com dados fictícios.",
  alternates: { canonical: "https://vistorin.com.br/exemplo/laudo-pericial" },
};

/*
 * Fac-símile RESUMIDO de um Laudo Pericial no layout atual do PDF
 * (backend/src/services/pdf.ts, secoesPericial — layoutVersion 19). Se o
 * documento mudar, esta página muda junto: ela é o "Ver um laudo de exemplo"
 * da página de modelo do laudo pericial.
 *
 * Caso e dados FICTÍCIOS: infiltração entre unidades de um condomínio, perícia
 * judicial. Não reproduz nenhum laudo de cliente.
 */

const td = "border border-slate-200 p-1.5";
const th = `${td} bg-slate-50 font-semibold`;

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h3 className="border-b border-slate-300 pb-1 font-sans text-[13px] font-semibold text-tinta">
        {titulo}
      </h3>
      <div className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-800">{children}</div>
    </div>
  );
}

function Subtitulo({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 font-semibold text-tinta">{children}</p>;
}

function Grade({ cabecalho, linhas }: { cabecalho: string[]; linhas: string[][] }) {
  return (
    <table className="w-full border-collapse text-[12px]">
      <thead>
        <tr>
          {cabecalho.map((c) => (
            <th key={c} className={`${th} text-left`}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.join("|")}>
            {l.map((c, i) => (
              <td key={i} className={td}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Omitido({ texto }: { texto: string }) {
  return <p className="mt-5 text-center font-sans text-[11px] italic text-slate-400">[ {texto} ]</p>;
}

function Foto({ legenda }: { legenda: string }) {
  return (
    <figure className="flex flex-col items-center">
      <div className="flex h-32 w-full items-center justify-center rounded border border-slate-200 bg-slate-100 font-sans text-[11px] text-slate-400">
        [ Foto ]
      </div>
      <figcaption className="mt-1 text-center text-[11px] italic text-slate-500">{legenda}</figcaption>
    </figure>
  );
}

function Quesito({ n, pergunta, resposta }: { n: number; pergunta: string; resposta: string }) {
  return (
    <div className="border-l-2 border-slate-300 py-1 pl-3">
      <p>
        <strong>Quesito {n}:</strong> {pergunta}
      </p>
      <p className="mt-1">
        <strong>Resposta:</strong> {resposta}
      </p>
    </div>
  );
}

export default function ExemploLaudoPericialPage() {
  return (
    <div className="min-h-screen bg-superficie">
      <header className="border-b border-fio bg-white">
        <div className="container flex h-14 items-center justify-between">
          <Link
            href="/modelo-de-laudo/laudo-pericial"
            className="inline-flex items-center gap-1.5 text-sm text-cinza-700 hover:text-tinta"
          >
            <ArrowLeft className="h-4 w-4" />
            Modelo de laudo pericial
          </Link>
          <Link href="/sign-up" className="rounded-sm bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
            Criar conta
          </Link>
        </div>
      </header>

      <main className="container max-w-3xl py-10">
        <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-tinta">
          Exemplo de laudo pericial gerado pelo Vistorin
        </h1>
        <p className="mt-1 text-cinza-700">
          Perícia judicial de infiltração entre apartamentos, resumida — dados fictícios para
          demonstração. Estrutura conforme a ABNT NBR 13752:2024 (7.3.3.4.8) e o art. 473 do CPC. Veja
          a estrutura completa no{" "}
          <Link href="/modelo-de-laudo/laudo-pericial" className="text-accent underline">
            modelo de laudo pericial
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
              <div className="font-tech text-sm font-bold text-tinta">LAUDO Nº PE-2026-003</div>
              <div className="text-[11px] text-slate-600">Laudo Pericial</div>
            </div>
          </div>

          <Secao titulo="Identificação">
            <table className="w-full border-collapse text-[12px]">
              <tbody>
                <tr>
                  <td className={th}>Solicitante</td>
                  <td className={td}>1ª Vara Cível do Foro Central</td>
                  <td className={th}>CPF/CNPJ</td>
                  <td className={td}>—</td>
                </tr>
                <tr>
                  <td className={th}>Local do objeto</td>
                  <td className={td} colSpan={3}>
                    Rua das Acácias, 123, apartamentos 51 e 61 — Centro, São Paulo - SP
                  </td>
                </tr>
                <tr>
                  <td className={th}>Descrição do objeto</td>
                  <td className={td} colSpan={3}>
                    Teto do banheiro social do apartamento 51 e área do box do apartamento 61
                  </td>
                </tr>
                <tr>
                  <td className={th}>Atuação</td>
                  <td className={td}>Perito do juízo</td>
                  <td className={th}>Finalidade</td>
                  <td className={td}>Judicial</td>
                </tr>
                <tr>
                  <td className={th}>Processo</td>
                  <td className={td} colSpan={3}>
                    0000000-00.2026.8.26.0000
                  </td>
                </tr>
                <tr>
                  <td className={th}>Partes</td>
                  <td className={td} colSpan={3}>
                    Autora: Maria Exemplo (apto 51) · Réu: José Exemplo (apto 61)
                  </td>
                </tr>
                <tr>
                  <td className={th}>Data(s) dos eventos</td>
                  <td className={td} colSpan={3}>
                    Manchas observadas desde janeiro de 2026
                  </td>
                </tr>
                <tr>
                  <td className={th}>Data da vistoria</td>
                  <td className={td}>12/03/2026</td>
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
          </Secao>

          <Secao titulo="Sumário">
            <ol className="list-decimal space-y-0.5 pl-5 text-[12px]">
              <li>Objeto, Objetivo e Finalidade</li>
              <li>Pressupostos, Ressalvas e Condições Limitantes</li>
              <li>Vistorias e Diligências</li>
              <li>Documentos Considerados</li>
              <li>Histórico (Anamnese)</li>
              <li>Metodologia Investigativa</li>
              <li>Descrição das Ocorrências</li>
              <li>Análise do Nexo Causal</li>
              <li>Respostas aos Quesitos</li>
              <li>Conclusão</li>
              <li>Anexos</li>
              <li>Relação de Anexos</li>
              <li>Encerramento</li>
            </ol>
          </Secao>

          <Secao titulo="1. Objeto, Objetivo e Finalidade">
            <p className="text-justify">
              O objeto da perícia é o teto do banheiro social do apartamento 51 e a área do box do
              apartamento 61, imediatamente acima. O objetivo é apurar a origem das manchas de umidade
              no apartamento 51 e a existência de nexo causal com o apartamento 61, para instruir o
              processo em epígrafe.
            </p>
          </Secao>

          <Omitido texto="2. Pressupostos, Ressalvas e Condições Limitantes" />

          <Secao titulo="3. Vistorias e Diligências">
            <Grade
              cabecalho={["Data", "Presentes", "Atividade"]}
              linhas={[
                ["12/03/2026", "Autora, réu e assistentes técnicos das partes", "Vistoria dos dois apartamentos; medição de umidade; teste de estanqueidade no box do apto 61"],
                ["15/03/2026", "Réu e assistente técnico", "Leitura do teste de estanqueidade (72 h)"],
              ]}
            />
            <p className="text-[12px] text-slate-600">
              Os assistentes técnicos foram comunicados das diligências com antecedência (CPC, art.
              466, § 2º).
            </p>
          </Secao>

          <Secao titulo="4. Documentos Considerados">
            <ul className="list-disc space-y-0.5 pl-5">
              <li>Petição inicial, contestação e quesitos das partes (autos);</li>
              <li>Fotos das manchas feitas pela autora em janeiro e fevereiro de 2026;</li>
              <li>Orçamento de reparo apresentado pela autora.</li>
            </ul>
          </Secao>

          <Secao titulo="5. Histórico (Anamnese)">
            <Grade
              cabecalho={["Data", "Evento"]}
              linhas={[
                ["11/2025", "Reforma do banheiro do apartamento 61, com troca do revestimento do box"],
                ["01/2026", "Primeiras manchas no teto do banheiro do apartamento 51"],
                ["02/2026", "Comunicação ao réu e à administração do condomínio"],
              ]}
            />
          </Secao>

          <Omitido texto="6. Metodologia Investigativa" />

          <Secao titulo="7. Descrição das Ocorrências">
            <div className="overflow-hidden rounded border border-slate-200">
              <div className="bg-navy-900 px-3.5 py-2 font-sans text-white">
                <div className="text-[12px] font-bold">Ocorrência 01 — Manchas de umidade no teto do banheiro</div>
                <div className="text-[10px] text-white/75">Impermeabilização · Apartamento 51, banheiro social</div>
              </div>
              <div className="space-y-2 p-3.5">
                <p className="text-justify">
                  No teto do banheiro social do apartamento 51, na projeção do box do apartamento 61,
                  observaram-se manchas de umidade com cerca de 0,8&nbsp;m², eflorescências e
                  desagregação pontual da pintura. O medidor de umidade indicou teor elevado na região
                  das manchas e normal no restante do forro.
                </p>
                <div className="grid gap-1 border-l-[3px] border-slate-300 bg-slate-50 px-3 py-1.5 text-[12px] sm:grid-cols-[110px_1fr]">
                  <span className="font-sans text-[10px] font-bold uppercase text-tinta">Diagnóstico</span>
                  <span>Percolação de água através da laje, a partir do pavimento superior.</span>
                </div>
                <div className="grid gap-1 border-l-[3px] border-slate-300 bg-slate-50 px-3 py-1.5 text-[12px] sm:grid-cols-[110px_1fr]">
                  <span className="font-sans text-[10px] font-bold uppercase text-tinta">Classificação</span>
                  <span>Origem: Anomalia endógena · Natureza: Vício oculto</span>
                </div>
                <div className="mx-auto w-[65%]">
                  <Foto legenda="Figura 1 — Manchas no teto do banheiro do apartamento 51 (foto de 12/03/2026, 10:15)" />
                </div>
              </div>
            </div>
          </Secao>

          <Secao titulo="8. Análise do Nexo Causal">
            <Subtitulo>8.1. Hipótese de vazamento na tubulação de água fria</Subtitulo>
            <p className="text-justify">
              Descartada: com os registros do apartamento 61 fechados por 24 horas, a umidade medida no
              teto do apartamento 51 não se alterou, e o hidrômetro não registrou consumo.
            </p>
            <Subtitulo>8.2. Hipótese de falha da impermeabilização do box</Subtitulo>
            <p className="text-justify">
              Confirmada: o teste de estanqueidade da área do box do apartamento 61 resultou em
              umidade progressiva no teto do apartamento 51, na mesma projeção das manchas, a partir
              de 24 horas. A cronologia é compatível com a reforma de novembro de 2025.
            </p>
          </Secao>

          <Secao titulo="9. Respostas aos Quesitos">
            <Subtitulo>Quesitos — Autora</Subtitulo>
            <Quesito
              n={1}
              pergunta="As manchas no teto do banheiro do apartamento 51 têm origem no apartamento 61?"
              resposta="Sim. O teste de estanqueidade da área do box do apartamento 61 reproduziu a umidade na mesma região do teto do apartamento 51 (capítulo 8.2)."
            />
            <Subtitulo>Quesitos — Réu</Subtitulo>
            <Quesito
              n={1}
              pergunta="As manchas podem decorrer de condensação no próprio banheiro do apartamento 51?"
              resposta="Não. A umidade está restrita à projeção do box do pavimento superior e aumentou durante o teste de estanqueidade; a condensação produziria umidade distribuída pelo forro, o que não foi observado."
            />
          </Secao>

          <Secao titulo="10. Conclusão">
            <p className="text-justify">
              As manchas de umidade no teto do banheiro social do apartamento 51 decorrem da
              percolação de água pela laje a partir da área do box do apartamento 61, por falha da
              impermeabilização, havendo nexo causal entre as duas unidades.
            </p>
          </Secao>

          <Secao titulo="11. Anexos">
            <Subtitulo>Anexo I — Fotos da autora (janeiro e fevereiro de 2026)</Subtitulo>
            <div className="grid grid-cols-2 gap-3">
              <Foto legenda="Figura I.1 — Primeiras manchas (foto de 08/01/2026)" />
              <Foto legenda="Figura I.2 — Manchas ampliadas (foto de 20/02/2026)" />
            </div>
            <Subtitulo>Anexo II — Orçamento de reparo apresentado pela autora</Subtitulo>
            <p className="italic">
              Documento em PDF juntado ao final deste laudo, após a assinatura: orcamento-reparo.pdf
              (2 páginas).
            </p>
          </Secao>

          <Secao titulo="12. Relação de Anexos">
            <ul className="list-disc space-y-0.5 pl-5">
              <li>Anexo I — Fotos da autora (janeiro e fevereiro de 2026) (2 fotos).</li>
              <li>Anexo II — Orçamento de reparo apresentado pela autora (documento em PDF, 2 páginas).</li>
              <li>Anotação ou Registro de Responsabilidade Técnica nº 0000000000000.</li>
            </ul>
          </Secao>

          <Secao titulo="13. Encerramento">
            <p className="text-justify">
              Nada mais havendo a esclarecer, encerra-se o presente laudo, composto de 13 capítulos, 3
              figuras e 2 anexos, assinado pelo profissional responsável.
            </p>
          </Secao>

          <div className="mt-12 text-center text-[12px]">
            <div>São Paulo - SP, 30 de março de 2026.</div>
            <div className="mx-auto mt-8 w-64 border-t border-slate-800 pt-1.5 font-bold">João da Silva</div>
            <div>Engenheiro Civil</div>
            <div>Perito do Juízo</div>
            <div>CREA/CAU nº 0000000000 · ART/RRT nº 0000000000000</div>
          </div>

          <div className="mt-10 rounded border border-dashed border-slate-300 p-6 text-center font-sans">
            <div className="text-[18px] font-bold tracking-wide text-tinta">ANEXO II</div>
            <div className="mt-1 text-[13px] text-slate-600">Orçamento de reparo apresentado pela autora</div>
            <div className="mt-4 text-[10px] text-slate-400">
              Laudo nº PE-2026-003 — documento anexo (2 páginas)
            </div>
          </div>
          <Omitido texto="as 2 páginas do orçamento, como enviadas em PDF" />
        </div>

        <p className="mt-4 text-center text-[13px] text-cinza-700">
          No PDF, a ficha da ocorrência traz também causa provável e recomendação, e os capítulos
          omitidos aqui saem completos.
        </p>

        {/* CTA */}
        <div className="mt-8 rounded-md border border-accent/30 bg-accent/5 p-6 text-center">
          <p className="font-display text-[21px] font-semibold text-tinta">Faça o seu laudo pericial</p>
          <p className="mt-1 text-sm text-cinza-700">
            Capítulos na ordem da norma, quesitos, anexos e importação do seu laudo do Word. Teste grátis
            com um laudo completo.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link
              href="/sign-up"
              data-tipo="laudo-pericial"
              className="inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 font-medium text-white hover:bg-accent-hover"
            >
              Criar conta
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/#planos"
              className="inline-flex items-center gap-2 rounded-sm border border-fio bg-white px-6 py-3 font-medium text-tinta hover:bg-superficie"
            >
              Ver os planos
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
