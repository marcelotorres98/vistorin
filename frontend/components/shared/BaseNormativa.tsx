import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Base normativa do Vistorin — fonte única para a landing e o blog.
 *
 * O ponto é desfazer a impressão de "jogar as anotações numa IA": a estrutura
 * de cada modelo, os itens mínimos, as classificações e as ressalvas vêm das
 * normas, e a redação assistida trabalha dentro dessas regras. Só listar aqui
 * o que o produto de fato implementa — norma citada sem uso é promessa falsa.
 */
export const NORMAS: { norma: string; titulo: string; uso: string }[] = [
  {
    norma: "ABNT NBR 13752:2024",
    titulo: "Perícias de engenharia na construção civil",
    uso: "Modalidades de cada laudo (constatação, cautelar, entrega e recebimento de obra, causalidade), itens mínimos do documento e classificação das ocorrências por origem e natureza.",
  },
  {
    norma: "ABNT NBR 16747:2020",
    titulo: "Inspeção predial",
    uso: "Diretrizes, conceitos, terminologia e procedimento do laudo de inspeção predial.",
  },
  {
    norma: "Norma de Inspeção Predial do IBAPE (2025)",
    titulo: "Metodologia da inspeção",
    uso: "Patamares de prioridade, documentos solicitados e disponibilizados, avaliação da manutenção e do uso e periodicidade da próxima inspeção.",
  },
  {
    norma: "Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025)",
    titulo: "Vistoria cautelar",
    uso: "Níveis de vistoria, croqui do imóvel e da obra, padrão construtivo, estado de conservação e termo de autorização de acesso.",
  },
  {
    norma: "ABNT NBR 5674 e NBR 14037",
    titulo: "Manutenção e manual de uso",
    uso: "Avaliação do programa de manutenção e verificação do manual de uso, operação e manutenção na entrega de obra.",
  },
  {
    norma: "Lei nº 8.245/1991",
    titulo: "Lei do Inquilinato",
    uso: "Descrição do estado do imóvel na entrada e na saída da locação (arts. 22, V, e 23, III).",
  },
];

/** Regras que a redação assistida não quebra — o que separa o Vistorin de um chat. */
export const REGRAS_IA: string[] = [
  "Na vistoria de constatação, o texto descreve o fato — sem causa, responsabilidade nem solução, como pede a NBR 13752.",
  "A IA nunca classifica risco, prioridade ou origem. Essa decisão é sempre do engenheiro.",
  "Quando falta informação, a IA pergunta em vez de supor — e a pergunta nunca vai para o laudo.",
  "Depois de emitido, o laudo não muda: o PDF assinado fica guardado como saiu.",
];

/** Seção completa (landing). */
export function SecaoBaseNormativa() {
  return (
    <section id="base-normativa" className="mx-auto max-w-[1280px] scroll-mt-20 px-6 py-16 lg:px-gutter-landing lg:py-[84px]">
      <div className="grid gap-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
        <div>
          <p className="kicker mb-4 text-aco-700">Base normativa</p>
          <h2 className="font-display text-[36px] font-semibold leading-[1.02] tracking-[-0.02em] text-tinta lg:text-[48px]">
            Não é um gerador de texto com IA.
          </h2>
          <p className="mt-6 max-w-[48ch] text-[16px] leading-[1.65] text-cinza-800">
            O Vistorin é uma ferramenta completa para a elaboração de laudos técnicos, construída
            sobre as normas que regem cada tipo de vistoria. A estrutura de cada modelo, os itens
            mínimos do documento, as classificações e as ressalvas vêm das normas — a inteligência
            artificial só ajuda a redigir, e dentro dessas regras.
          </p>
          <p className="mt-4 max-w-[48ch] text-[16px] leading-[1.65] text-cinza-800">
            O resultado é um laudo com linguagem técnica e estrutura correta, que você revisa e
            assina.
          </p>

          <div className="mt-8 bg-white p-5 rounded-lg">
            <p className="kicker mb-3 text-aco-700">Regras que a IA não quebra</p>
            <ul className="space-y-2.5 text-[15px] leading-snug text-cinza-800">
              {REGRAS_IA.map((r) => (
                <li key={r} className="flex gap-2.5">
                  <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-aco" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <ol className="grid content-start gap-px border border-fio bg-fio sm:grid-cols-2 rounded-lg overflow-hidden">
          {NORMAS.map((n) => (
            <li key={n.norma} className="flex flex-col gap-2 bg-papel px-5 py-5">
              <p className="font-display text-[17px] font-semibold leading-tight text-aco-900">{n.norma}</p>
              <p className="kicker text-cinza-600">{n.titulo}</p>
              <p className="text-[14px] leading-[1.55] text-cinza-800">{n.uso}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Versão compacta (blog e páginas de conteúdo). */
export function BlocoBaseNormativa({ className }: { className?: string }) {
  return (
    <aside className={cn("blueprint bg-white p-6 sm:p-7", className)}>
      <i className="corner tr" aria-hidden="true" />
      <i className="corner br" aria-hidden="true" />
      <p className="kicker text-aco-700">Sobre o Vistorin</p>
      <p className="mt-2 font-display text-[22px] font-semibold leading-tight text-tinta sm:text-[24px]">
        Não é um gerador de laudos com IA: é uma ferramenta construída sobre as normas.
      </p>
      <p className="mt-3 text-[15px] leading-[1.6] text-cinza-800">
        A estrutura de cada modelo, os itens mínimos, as classificações e as ressalvas seguem as
        normas técnicas; a redação assistida trabalha dentro dessas regras, em linguagem técnica. A
        IA nunca classifica risco nem prioridade, e na vistoria de constatação não atribui causa.
      </p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {NORMAS.map((n) => (
          <li
            key={n.norma}
            className="border border-fio bg-papel px-2.5 py-1 font-display text-[12.5px] font-semibold tracking-[0.02em] text-aco-800 rounded-md"
          >
            {n.norma}
          </li>
        ))}
      </ul>
      <Link
        href="/#base-normativa"
        className="mt-4 inline-flex items-center gap-1.5 font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-aco hover:text-aco-700"
      >
        Como cada norma é aplicada
        <ArrowRight className="h-4 w-4" />
      </Link>
    </aside>
  );
}
