import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ScanEye } from "lucide-react";
import { LIMITE_ANALISES_FOTO } from "@/lib/planos";

/**
 * "Preencher pela foto" — o recurso que mais economiza tempo na elaboração do
 * laudo, em destaque logo depois do hero.
 *
 * A ficha à direita é a resposta real da leitura da foto do laudo de
 * demonstração (IP-2026-009, dados fictícios), a mesma anomalia do "Como
 * funciona". A foto fica em /public: a original, no Cloudinary, é apagada no
 * prazo de guarda das fotos.
 */
const CAMPOS: { rotulo: string; texto: string }[] = [
  { rotulo: "Título", texto: "Descascamento de pintura em marquise" },
  { rotulo: "Local · Sistema · Extensão", texto: "Marquise da entrada principal · Fachadas e revestimentos · Localizada" },
  {
    rotulo: "Constatação",
    texto:
      "No teto da marquise da entrada principal, observa-se descascamento e estufamento da pintura em faixas, junto à borda revestida com pastilhas.",
  },
  {
    rotulo: "Diagnóstico",
    texto: "Perda de aderência da película de pintura ao substrato, associada à presença de umidade no elemento.",
  },
  {
    rotulo: "Hipótese de causa",
    texto: "Ingresso de água pela face superior da marquise, com migração de umidade através do elemento.",
  },
  {
    rotulo: "Recomendação",
    texto: "Recompor a impermeabilização da face superior e refazer a pintura após a secagem da base.",
  },
];

const PASSOS = [
  ["Fotografe a anomalia", "Pelo celular, durante a vistoria, ou enviando a foto depois."],
  ["A ficha volta preenchida", "Título, local, sistema, extensão, legenda e a constatação em linguagem técnica."],
  ["Você revisa e classifica", "Corrige o que for preciso e define a prioridade ou o grau de risco."],
] as const;

export function DestaqueFoto() {
  return (
    <section className="border-b border-fio bg-white">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-16 lg:grid-cols-[.95fr_1.05fr] lg:gap-16 lg:px-gutter-landing lg:py-[84px]">
        <div>
          <p className="mb-4 flex flex-wrap items-center gap-2.5">
            <span className="kicker text-aco-700">O que mais economiza tempo</span>
            <span className="inline-flex items-center gap-1.5 border border-estado-plano/50 bg-estado-plano/[0.1] px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] text-aco-900">
              <span aria-hidden className="h-1.5 w-1.5 bg-estado-plano" />
              Plano Perito
            </span>
          </p>
          <h2 className="font-display text-[36px] font-semibold leading-[1.02] tracking-[-0.02em] text-tinta lg:text-[52px]">
            Fotografe a anomalia.
            <br />
            A ficha vem preenchida.
          </h2>
          <p className="mt-6 max-w-[50ch] text-[16px] leading-[1.65] text-cinza-800 lg:text-[17px]">
            A inteligência artificial lê a foto da vistoria e preenche a ficha inteira — na
            inspeção predial e no laudo de patologias, também o diagnóstico, a hipótese de causa e a
            recomendação. Em vez de redigir cada anomalia do zero, você revisa um texto técnico que
            já está pronto.
          </p>

          <ol className="mt-8 space-y-4">
            {PASSOS.map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-aco-900 font-display text-[15px] font-semibold text-papel">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-display text-[19px] font-semibold leading-tight text-tinta">{t}</span>
                  <span className="mt-0.5 block text-[14.5px] leading-snug text-cinza-700">{d}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href="#planos"
              className="inline-flex items-center gap-2 bg-aco-900 px-6 py-3.5 font-display text-[15px] font-semibold tracking-[0.04em] text-papel hover:bg-aco-800"
            >
              Conhecer o plano Perito
              <ArrowRight className="h-4 w-4" />
            </Link>
            <span className="text-[14px] text-cinza-700">
              Até {LIMITE_ANALISES_FOTO} fotos lidas por mês no Perito; também no laudo avulso e no teste grátis. A classificação é sempre sua.
            </span>
          </div>
        </div>

        {/* Foto → ficha. */}
        <div className="grid gap-3 sm:grid-cols-[.8fr_1.2fr] sm:items-center">
          <figure className="border border-fio bg-papel p-2">
            <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[3/4]">
              <Image
                src="/como-funciona/foto-marquise.webp"
                alt="Foto da vistoria: teto de marquise com pintura descascada junto à borda com pastilhas"
                fill
                sizes="(min-width: 1024px) 260px, (min-width: 640px) 40vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="kicker px-1 pb-0.5 pt-2.5 text-cinza-600">Foto da vistoria</figcaption>
          </figure>

          <div className="flex justify-center sm:hidden" aria-hidden>
            <ArrowDown className="h-5 w-5 text-aco" />
          </div>

          <div className="border border-fio border-l-4 border-l-aco bg-white shadow-documento">
            <div className="flex items-center justify-between gap-3 bg-aco-900 px-4 py-2.5">
              <span className="font-display text-[14px] font-semibold text-papel">Anomalia 01</span>
              <span className="flex items-center gap-1.5 font-display text-[10.5px] uppercase tracking-[0.14em] text-aco-300">
                <ScanEye className="h-3.5 w-3.5" />
                Preenchida pela foto
              </span>
            </div>
            <dl className="divide-y divide-fio">
              {CAMPOS.map((c) => (
                <div key={c.rotulo} className="px-4 py-2.5">
                  <dt className="kicker text-aco-700">{c.rotulo}</dt>
                  <dd className="mt-1 text-[13px] leading-snug text-cinza-800">{c.texto}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 bg-papel px-4 py-2.5">
                <dt className="kicker text-cinza-600">Prioridade</dt>
                <dd className="border border-dashed border-tinta/30 px-2 py-0.5 text-[12px] text-cinza-700">
                  definida por você
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
