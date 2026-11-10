import Image from "next/image";
import Link from "next/link";
import { templates } from "@/lib/templates";
import { IconeLaudo } from "@/components/laudo/IconesLaudo";
import { LockupVistorin, MarcaVistorin } from "@/components/shared/Marca";
import { Blueprint } from "@/components/ui/blueprint";
import { ContatoRodape, REDES } from "@/components/shared/PublicoHeader";
import { TabelaPlanos } from "@/components/shared/TabelaPlanos";
import { PARA_QUEM, RECURSOS_PLANO } from "@/lib/planos";
import { VideoYoutube } from "@/components/shared/VideoYoutube";

/* Vídeo de demonstração no YouTube (canal do Vistorin). A capa é local para a
 * landing não chamar o YouTube antes do clique. */
const VIDEO = {
  id: "N8Yp4jgOYlM",
  titulo: "Como fazer laudo de inspeção predial com IA, do campo ao PDF | Vistorin",
  capa: "/video/vistorin-video-capa.webp",
};

/**
 * Landing — direção 1B / campo de aço.
 *
 * Conteúdo conferido contra o produto real antes de publicar. Onde a
 * referência de design descrevia recursos que o Vistorin não tem mais, o texto
 * daqui segue o produto, não o protótipo — ver comentários nos pontos
 * afetados. Uma landing que promete o que o documento não entrega custa mais
 * caro do que uma landing feia.
 */

/*
 * Telas REAIS do app, capturadas em produção com um laudo de demonstração
 * (cliente e responsável fictícios). Os quatro passos seguem a MESMA anomalia,
 * da anotação de campo até a ficha do PDF — o visitante vê o antes e o depois.
 * Ao mudar a interface, recapturar: imagem velha é promessa falsa.
 */
const PASSOS = [
  {
    n: "01",
    t: "Preencha os dados da vistoria",
    d: "Solicitante, endereço com mapa de localização, data e os campos técnicos do tipo de laudo — na inspeção predial, o nível de inspeção, os sistemas inspecionados e os documentos solicitados e disponibilizados.",
    img: { src: "/como-funciona/como-funciona-dados.webp", w: 836, h: 869, alt: "Etapa de dados gerais do laudo: solicitante, endereço do imóvel com complemento e a localização no mapa" },
  },
  {
    n: "02",
    t: "Anote em campo, do seu jeito",
    d: "Descreva a anomalia como você falaria, informe o local e anexe a foto. Funciona no navegador do celular, durante a vistoria.",
    img: { src: "/como-funciona/como-funciona-anotacao.webp", w: 836, h: 836, alt: "Ficha de anomalia com a anotação de campo informal, o local, o sistema, a extensão e a foto anexada com data e hora" },
  },
  {
    n: "03",
    t: "A assistência redige. Você revisa.",
    d: "Na inspeção predial e no laudo de patologias, o texto volta com diagnóstico e recomendação — e, no plano Perito, a hipótese de causa, lendo também a foto. Nas vistorias de constatação, só o fato, sem causa nem reparo. Quando falta informação, a IA pergunta em vez de supor. A classificação (prioridade ou grau de risco) é sempre sua.",
    img: { src: "/como-funciona/como-funciona-redacao.webp", w: 836, h: 1100, alt: "Redação técnica de uma anomalia de inspeção predial: constatação, diagnóstico, hipótese de causa, recomendação, e a prioridade e a origem definidas pelo engenheiro" },
  },
  {
    n: "04",
    t: "O PDF sai pronto para assinar",
    d: "Cada anomalia vira uma ficha numerada com foto e legenda. O documento traz quadro-resumo, plano de prioridades, conclusão, ressalvas e condições limitantes e o seu registro CREA/CAU.",
    img: { src: "/como-funciona/como-funciona-pdf.webp", w: 700, h: 693, alt: "Ficha da anomalia no PDF, com constatação, diagnóstico, hipótese de causa, origem, recomendação, prioridade e a foto com legenda numerada e data" },
  },
];

const RESPONSABILIDADE = [
  { t: "Assinatura do profissional", d: "O documento é assinado com o seu nome." },
  { t: "Registro CREA/CAU", d: "Seu registro consta em todas as páginas." },
  { t: "Compatível com ART", d: "Pronto para acompanhar a sua ART." },
  { t: "Revisão item por item", d: "Nada entra no laudo sem sua aprovação." },
];

/**
 * Recursos por plano.
 *
 * Corrigido em relação à referência de design, que listava no Perito
 * "Classificação de criticidade" e "Referência normativa (NBR)":
 *  - a classificação de risco está disponível em TODOS os planos desde que
 *    deixou de ser sugerida pela IA — é ato do responsável técnico, não
 *    recurso pago;
 *  - o campo de norma por anomalia foi retirado do formulário e do documento.
 * O que de fato distingue o Perito hoje é a hipótese/causa provável (só na
 * inspeção predial e no laudo de patologias), DOCX e o modelo de linguagem
 * premium.
 */
const PLANOS = [
  {
    nome: "Gratuito",
    preco: "R$0",
    periodo: "",
    destaque: false,
    recursos: RECURSOS_PLANO[0],
    cta: "Começar grátis",
    href: "/sign-up",
  },
  {
    nome: "Profissional",
    preco: "R$49",
    periodo: "/mês",
    destaque: true,
    recursos: RECURSOS_PLANO[1],
    cta: "Assinar Profissional",
    href: "/planos",
  },
  {
    nome: "Perito",
    preco: "R$99",
    periodo: "/mês",
    destaque: false,
    recursos: RECURSOS_PLANO[2],
    cta: "Assinar Perito",
    href: "/planos",
  },
];

const FAQ = [
  {
    q: "O laudo é gerado por inteligência artificial?",
    a: "Não. Você descreve o que observou em campo; a ferramenta eleva a redação técnica e organiza o documento. A classificação — prioridade na inspeção predial, grau de risco no laudo de patologias — é sempre sua; a assistência automática não classifica risco nem prioridade. Cada item é revisado e aprovado por você antes de entrar no laudo.",
  },
  {
    q: "De quem é a responsabilidade técnica pelo documento?",
    a: "Integralmente sua. O laudo é assinado com o seu nome e o seu registro CREA/CAU, e pode ser acompanhado da ART correspondente.",
  },
  {
    q: "Os modelos seguem normas técnicas?",
    a: "Sim. Cada tipo de laudo segue a estrutura e as normas aplicáveis ao seu escopo — a inspeção predial, por exemplo, segue a ABNT NBR 16747:2020 e a Norma de Inspeção Predial do IBAPE (2025), com classificação de origem, patamares de prioridade e avaliação da manutenção e do uso; as perícias seguem a ABNT NBR 13752:2024.",
  },
  {
    q: "Funciona no celular, em campo?",
    a: "Sim. O registro de observações e fotos foi feito para ser usado durante a vistoria, direto do navegador do celular.",
  },
  {
    q: "Posso usar em um escritório com vários engenheiros?",
    a: "Sim. Cada engenheiro usa a própria conta e assina com o seu registro; no plano Profissional, o laudo pode sair em nome da empresa (razão social e CNPJ).",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://vistorin.com.br/#organization",
      name: "Vistorin",
      url: "https://vistorin.com.br",
      logo: "https://vistorin.com.br/og.png",
      sameAs: REDES.map((r) => r.href),
    },
    {
      "@type": "SoftwareApplication",
      name: "Vistorin",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: "https://vistorin.com.br",
      description:
        "Ferramenta para engenheiros civis, arquitetos e peritos criarem laudos técnicos profissionais em minutos e exportarem PDFs prontos para assinar.",
      offers: [
        { "@type": "Offer", name: "Gratuito", price: "0", priceCurrency: "BRL" },
        { "@type": "Offer", name: "Profissional", price: "49", priceCurrency: "BRL" },
        { "@type": "Offer", name: "Perito", price: "99", priceCurrency: "BRL" },
      ],
    },
    {
      "@type": "VideoObject",
      name: VIDEO.titulo,
      description:
        "Como fazer um laudo de inspeção predial com assistência de IA no Vistorin, do preenchimento em campo ao PDF pronto para assinar.",
      thumbnailUrl: `https://vistorin.com.br${VIDEO.capa}`,
      uploadDate: "2026-11-07",
      embedUrl: `https://www.youtube.com/embed/${VIDEO.id}`,
      contentUrl: `https://www.youtube.com/watch?v=${VIDEO.id}`,
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

const NAV = [
  { href: "#tipos", label: "Tipos de laudo" },
  { href: "#planos", label: "Planos" },
  { href: "/modelo-de-laudo", label: "Modelos de laudo" },
  { href: "/blog", label: "Blog" },
  { href: "/sign-in", label: "Entrar" },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-papel">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ── 1. Header ────────────────────────────────────────────────── */}
      <header className="border-b border-papel/[0.16] bg-aco-900">
        <div className="mx-auto flex max-w-[1280px] items-center gap-6 px-6 py-[22px] lg:px-gutter-landing">
          <Link href="/" aria-label="Vistorin" className="mr-auto flex min-h-11 items-center">
            <LockupVistorin tom="claro" />
          </Link>
          <nav className="hidden items-center gap-[30px] md:flex">
            {NAV.map((l) => (
              <Link key={l.href} href={l.href} className="text-[14px] text-aco-200 hover:text-papel">
                {l.label}
              </Link>
            ))}
            <Link
              href="/sign-up"
              className="bg-papel px-[18px] py-2 font-display text-[14px] font-semibold tracking-[0.04em] text-aco-900 hover:bg-aco-100"
            >
              Criar conta
            </Link>
          </nav>
          <Link
            href="/sign-up"
            className="flex min-h-11 items-center bg-papel px-4 font-display text-[14px] font-semibold text-aco-900 md:hidden"
          >
            Criar conta
          </Link>
        </div>
      </header>

      {/* ── 2. Hero ──────────────────────────────────────────────────── */}
      <section className="bg-aco-900">
        <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 pb-16 pt-14 lg:grid-cols-[1fr_.86fr] lg:gap-16 lg:px-gutter-landing lg:pb-24 lg:pt-[88px]">
          <div>
            <p className="mb-[26px] flex items-center gap-3 font-display text-[12px] uppercase leading-none tracking-[0.2em] text-aco-300">
              <span aria-hidden className="h-px w-[26px] bg-aco-300" />
              Engenheiros civis · escritórios de engenharia
            </p>
            <h1 className="font-display text-[44px] font-semibold leading-[0.95] tracking-[-0.025em] text-papel sm:text-[56px] lg:text-[80px]">
              Da vistoria ao
              <br />
              laudo assinado
              <br />
              em 15 minutos.
            </h1>
            <p className="mt-6 max-w-[42ch] text-[16px] leading-[1.6] text-aco-200 lg:text-[18px]">
              Estrutura técnica, linguagem correta e um PDF pronto para assinar — com registro
              fotográfico nas fichas, mapa de localização e o seu registro CREA/CAU no documento.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/sign-up"
                className="bg-papel px-7 py-3.5 font-display text-[15px] font-semibold tracking-[0.04em] text-aco-900 hover:bg-aco-100"
              >
                Criar conta grátis
              </Link>
              <Link
                href="/exemplo"
                className="border border-papel/40 px-7 py-3.5 font-display text-[15px] font-semibold tracking-[0.04em] text-papel hover:bg-papel/10"
              >
                Ver exemplo de laudo
              </Link>
            </div>

            {/* Régua de especificação */}
            <dl className="mt-[26px] flex flex-wrap gap-9 border-t border-papel/20 pt-[26px]">
              {[
                ["Normas", "NBR 13752 · 16747"],
                ["Registro", "CREA / CAU"],
                ["Saída", "PDF e DOCX"],
              ].map(([r, v]) => (
                <div key={r}>
                  <dt className="font-display text-[11px] uppercase leading-none tracking-[0.16em] text-aco-300">
                    {r}
                  </dt>
                  <dd className="mt-2 font-display text-[19px] font-semibold text-papel">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <PecaDocumento />
        </div>
      </section>

      {/* ── 3. Responsabilidade técnica ──────────────────────────────── */}
      <section className="mx-auto grid max-w-[1280px] items-start gap-12 px-6 py-16 lg:grid-cols-2 lg:gap-16 lg:px-gutter-landing lg:py-[84px]">
        <div>
          <p className="kicker mb-4 text-aco-700">Responsabilidade técnica</p>
          <h2 className="font-display text-[36px] font-semibold tracking-[-0.02em] text-tinta lg:text-[48px]">
            A ferramenta estrutura.
            <br />
            Você assina.
          </h2>
          <p className="mt-6 max-w-[46ch] text-[16px] leading-[1.65] text-cinza-800">
            O Vistorin não emite laudos automáticos. Ele organiza o processo de vistoria, eleva a
            linguagem técnica das suas observações e monta o documento no formato correto.
          </p>
          <p className="mt-4 max-w-[46ch] text-[16px] leading-[1.65] text-cinza-800">
            O conteúdo, a análise técnica e a responsabilidade pelo laudo são integralmente seus —
            como deve ser.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {RESPONSABILIDADE.map((r) => (
            <Blueprint key={r.t} cantos="todos" className="bg-transparent px-5 py-[22px]">
              <h3 className="font-display text-[19px] font-semibold text-tinta">{r.t}</h3>
              <p className="mt-1.5 text-[14px] text-cinza-700">{r.d}</p>
            </Blueprint>
          ))}
        </div>
      </section>

      {/* ── 4. Tipos de laudo ────────────────────────────────────────── */}
      <section id="tipos" className="mx-auto max-w-[1280px] px-6 pb-16 lg:px-gutter-landing lg:pb-[84px]">
        <div className="fio-secao mb-8 flex flex-wrap items-end justify-between gap-4 pb-[18px]">
          <h2 className="font-display text-[36px] font-semibold tracking-[-0.02em] text-tinta lg:text-[48px]">
            Sete tipos de laudo
          </h2>
          <p className="max-w-[36ch] text-[15px] text-cinza-700 lg:text-right">
            Cada modelo segue a estrutura técnica e as normas aplicáveis ao seu escopo.
          </p>
        </div>
        <div className="grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <Blueprint key={t.tipo} cantos="todos" className="flex flex-col gap-3 px-6 py-[26px]">
              <span className="flex h-10 w-10 items-center justify-center border border-aco font-display text-[13px] font-semibold tracking-[0.06em] text-aco-700">
                {SIGLA[t.tipo] ?? "—"}
              </span>
              <h3 className="font-display text-[23px] font-semibold leading-[1.15] text-tinta">
                {t.nome}
              </h3>
              <p className="text-[14px] leading-[1.55] text-cinza-700">{t.descricao}</p>
            </Blueprint>
          ))}
        </div>
      </section>

      {/* ── 4b. Preencher pela foto (Perito) ─────────────────────────── */}
      <section className="mx-auto max-w-[1280px] px-6 pb-16 lg:px-gutter-landing lg:pb-[84px]">
        <Blueprint
          cantos="todos"
          faixa
          className="grid gap-8 bg-white px-7 py-9 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-10 lg:py-11"
        >
          <div>
            <p className="mb-4 flex flex-wrap items-center gap-2.5">
              <span className="kicker text-aco-700">Exclusivo do plano Perito</span>
              <span className="inline-flex items-center gap-1.5 border border-estado-plano/50 bg-estado-plano/[0.1] px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] text-aco-900">
                <span aria-hidden className="h-1.5 w-1.5 bg-estado-plano" />
                Novo
              </span>
            </p>
            <h2 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-tinta lg:text-[42px]">
              Fotografe a anomalia.
              <br />
              A ficha vem preenchida.
            </h2>
            <p className="mt-5 max-w-[52ch] text-[16px] leading-[1.65] text-cinza-800">
              No plano Perito, a foto da vistoria é lida e devolve a ficha preenchida: título,
              legenda, constatação e sistema — e, na inspeção predial e no laudo de patologias,
              também diagnóstico, hipótese/causa provável e recomendação. Você revisa, corrige o
              que for preciso e define a prioridade ou o grau de risco — que continua sendo
              decisão sua, em qualquer plano.
            </p>
          </div>

          {/* Anatomia do que a leitura devolve — os campos, não uma foto. */}
          <ul className="grid gap-px border border-fio bg-fio sm:grid-cols-2">
            {[
              "Título",
              "Legenda da figura",
              "Constatação",
              "Diagnóstico",
              "Hipótese de causa / causa provável",
              "Recomendação",
              "Sistema e ambiente",
              "Extensão",
            ].map((c) => (
              <li key={c} className="bg-papel px-4 py-3 text-[14px] text-cinza-800">
                {c}
              </li>
            ))}
            <li className="bg-superficie px-4 py-3 text-[13px] text-cinza-700 sm:col-span-2">
              <strong className="font-semibold text-tinta">Prioridade ou grau de risco:</strong>{" "}
              sempre seu. A leitura da imagem não classifica risco nem prioridade.
            </li>
          </ul>
        </Blueprint>
      </section>

      {/* ── 5. Como funciona ─────────────────────────────────────────── */}
      <section className="bg-aco-900">
        <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-gutter-landing lg:py-[84px]">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-[36px] font-semibold tracking-[-0.02em] text-papel lg:text-[48px]">
              Como funciona
            </h2>
            <p className="max-w-[40ch] text-[14px] text-aco-300 lg:text-right">
              Telas reais do Vistorin, com um laudo de demonstração. A mesma anomalia, do campo ao
              PDF.
            </p>
          </div>
          <div className="mx-auto mb-16 max-w-[960px] lg:mb-24">
            <VideoYoutube id={VIDEO.id} titulo={VIDEO.titulo} capa={VIDEO.capa} />
            <p className="mt-3 text-center text-[13px] text-aco-300">
              O fluxo completo em pouco mais de um minuto.
            </p>
          </div>
          <ol className="space-y-16 lg:space-y-24">
            {PASSOS.map((p, i) => (
              <li
                key={p.n}
                className={`grid items-center gap-8 lg:gap-16 ${
                  i % 2 === 1 ? "lg:grid-cols-[1.2fr_.8fr]" : "lg:grid-cols-[.8fr_1.2fr]"
                }`}
              >
                <div className={i % 2 === 1 ? "lg:order-2" : ""}>
                  <p className="font-display text-[56px] font-semibold leading-none text-aco-300">
                    {p.n}
                  </p>
                  <h3 className="mt-3 font-display text-[25px] font-semibold text-papel lg:text-[30px]">
                    {p.t}
                  </h3>
                  <p className="mt-3 max-w-[46ch] text-[15px] leading-[1.65] text-aco-200 lg:text-[16px]">
                    {p.d}
                  </p>
                </div>
                <div className={i % 2 === 1 ? "lg:order-1" : ""}>
                  <Image
                    src={p.img.src}
                    width={p.img.w}
                    height={p.img.h}
                    alt={p.img.alt}
                    sizes="(min-width: 1024px) 640px, 100vw"
                    className="mx-auto h-auto w-full max-w-[640px] border border-papel/20 bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,.55)]"
                  />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── 6. Documento emitido ─────────────────────────────────────── */}
      <section className="mx-auto grid max-w-[1280px] items-start gap-12 px-6 py-16 lg:grid-cols-[.9fr_1.1fr] lg:gap-14 lg:px-gutter-landing lg:py-[84px]">
        <div>
          <p className="kicker mb-4 text-aco-700">Exemplo de laudo</p>
          <h2 className="font-display text-[36px] font-semibold tracking-[-0.02em] text-tinta lg:text-[48px]">
            O documento que sai daqui
          </h2>
          {/*
            A referência descrevia "seis páginas … nível de vistoria e grau de
            risco … e anexo fotográfico". Duas coisas mudaram no produto: a
            seção virou duas (contextualização normativa e classificação de
            grau de risco) e o anexo fotográfico foi removido — as fotos ficam
            na ficha da anomalia. O texto abaixo descreve o documento atual.
          */}
          <p className="mt-6 max-w-[52ch] text-[16px] leading-[1.65] text-cinza-800">
            Estrutura fixa e numerada: introdução, objetivo e metodologia; a contextualização
            normativa com o nível de inspeção adotado; os patamares de prioridade; caracterização
            da edificação; os documentos solicitados e disponibilizados; o quadro-resumo; uma ficha
            por anomalia, com foto, legenda e origem; o plano de prioridades; a avaliação da
            manutenção e do uso; conclusão; e as ressalvas.
          </p>
          <Link
            href="/exemplo"
            className="mt-7 inline-flex border border-aco bg-aco px-7 py-3.5 font-display text-[15px] font-semibold tracking-[0.04em] text-papel hover:bg-aco-600"
          >
            Ver exemplo de laudo
          </Link>
        </div>
        <FiguraDocumento />
      </section>

      {/* ── 7. Planos ────────────────────────────────────────────────── */}
      <section id="planos" className="bg-superficie">
        <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-gutter-landing lg:py-[84px]">
          <div className="fio-secao mb-8 flex flex-wrap items-end justify-between gap-4 pb-[18px]">
            <h2 className="font-display text-[36px] font-semibold tracking-[-0.02em] text-tinta lg:text-[48px]">
              Planos
            </h2>
            <p className="max-w-[36ch] text-[15px] text-cinza-700 lg:text-right">
              Comece grátis. Faça upgrade quando precisar.
            </p>
          </div>
          <div className="grid gap-[22px] lg:grid-cols-3">
            {PLANOS.map((p, idx) =>
              p.destaque ? (
                <div key={p.nome} className="flex flex-col gap-[18px] bg-aco-900 px-[26px] py-7">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-display text-[12px] uppercase leading-none tracking-[0.18em] text-aco-300">
                      {p.nome}
                    </p>
                    <span className="border border-papel/50 px-2.5 py-1 font-display text-[11px] uppercase tracking-[0.14em] text-papel">
                      Mais popular
                    </span>
                  </div>
                  <p className="font-display text-[48px] font-semibold leading-[1.1] text-papel">
                    {p.preco}
                    <span className="ml-1 text-[16px] font-normal text-aco-300">{p.periodo}</span>
                  </p>
                  <p className="-mt-2 text-[14px] leading-snug text-papel/80">{PARA_QUEM[idx]}</p>
                  <ul className="flex-1 space-y-2.5 text-[15px] text-aco-200">
                    {p.recursos.map((r) => (
                      <li key={r} className="flex gap-2.5">
                        <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-aco-300" />
                        {r}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={p.href}
                    className="mt-2 block bg-papel px-5 py-3 text-center font-display text-[15px] font-semibold tracking-[0.04em] text-aco-900 hover:bg-aco-100"
                  >
                    {p.cta}
                  </Link>
                </div>
              ) : (
                <Blueprint
                  key={p.nome}
                  cantos="todos"
                  className="flex flex-col gap-[18px] bg-papel px-[26px] py-7"
                >
                  <p className="font-display text-[12px] uppercase leading-none tracking-[0.18em] text-aco-700">
                    {p.nome}
                  </p>
                  <p className="font-display text-[48px] font-semibold leading-[1.1] text-tinta">
                    {p.preco}
                    <span className="ml-1 text-[16px] font-normal text-cinza-600">{p.periodo}</span>
                  </p>
                  <p className="-mt-2 text-[14px] leading-snug text-cinza-700">{PARA_QUEM[idx]}</p>
                  <ul className="flex-1 space-y-2.5 text-[15px] text-cinza-800">
                    {p.recursos.map((r) => (
                      <li key={r} className="flex gap-2.5">
                        <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-aco" />
                        {r}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={p.href}
                    className="mt-2 block border border-fio px-5 py-3 text-center font-display text-[15px] font-semibold tracking-[0.04em] text-tinta hover:bg-tinta/[0.07]"
                  >
                    {p.cta}
                  </Link>
                </Blueprint>
              ),
            )}
          </div>

          <h3 className="mb-4 mt-14 font-display text-[25px] font-semibold text-tinta lg:text-[30px]">
            O que cada plano faz
          </h3>
          <TabelaPlanos />
        </div>
      </section>

      {/* ── 8. FAQ ───────────────────────────────────────────────────── */}
      <section className="mx-auto grid max-w-[1280px] gap-12 px-6 py-16 lg:grid-cols-[.7fr_1.3fr] lg:gap-14 lg:px-gutter-landing lg:py-[84px]">
        <h2 className="font-display text-[36px] font-semibold tracking-[-0.02em] text-tinta lg:text-[48px]">
          Perguntas
          <br className="hidden lg:block" /> frequentes
        </h2>
        <div>
          {FAQ.map((f, i) => (
            <details
              key={f.q}
              className={`group py-5 ${i < FAQ.length - 1 ? "border-b border-fio" : ""}`}
            >
              {/* min-h-11 = 44px: alvo de toque mínimo em campo. */}
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4">
                <span className="font-display text-[19px] font-semibold text-tinta lg:text-[21px]">
                  {f.q}
                </span>
                <span
                  aria-hidden
                  className="shrink-0 text-[20px] leading-none text-aco transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-[70ch] text-[15px] leading-[1.65] text-cinza-700">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── 9. CTA final ─────────────────────────────────────────────── */}
      <div className="mx-auto w-full max-w-[1280px] px-6 pb-16 lg:px-gutter-landing lg:pb-[84px]">
        <Blueprint
          cantos="todos"
          className="flex flex-wrap items-end justify-between gap-8 px-8 py-12 lg:px-12 lg:py-14"
        >
          <div>
            <p className="kicker mb-4 text-aco-700">Comece pelo plano gratuito</p>
            <h2 className="font-display text-[36px] font-semibold tracking-[-0.02em] text-tinta lg:text-[52px]">
              Seu próximo laudo
              <br />
              pode sair hoje.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/sign-up"
              className="border border-aco bg-aco px-7 py-3.5 font-display text-[15px] font-semibold tracking-[0.04em] text-papel hover:bg-aco-600"
            >
              Criar conta grátis
            </Link>
            <Link
              href="/exemplo"
              className="border border-fio px-7 py-3.5 font-display text-[15px] font-semibold tracking-[0.04em] text-tinta hover:bg-tinta/[0.07]"
            >
              Ver exemplo
            </Link>
          </div>
        </Blueprint>
      </div>

      {/* ── 10. Rodapé ───────────────────────────────────────────────── */}
      <footer className="mt-auto bg-aco-900">
        <div className="mx-auto max-w-[1280px] px-6 pb-10 pt-11 lg:px-gutter-landing">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-papel/[0.16] pb-6">
            <span className="flex items-center gap-2.5">
              <MarcaVistorin tom="claro" largura={27} />
              <span className="font-display text-[19px] font-semibold tracking-[0.08em] text-papel">
                VISTORIN
              </span>
            </span>
            <nav className="flex flex-wrap items-center gap-[22px] font-display text-[13px] uppercase tracking-[0.1em]">
              <Link
                href="/modelo-de-laudo"
                className="flex min-h-11 items-center text-aco-200 hover:text-papel"
              >
                Modelos de laudo
              </Link>
              <Link href="/blog" className="flex min-h-11 items-center text-aco-200 hover:text-papel">
                Blog
              </Link>
              <Link href="/termos" className="flex min-h-11 items-center text-aco-200 hover:text-papel">
                Termos
              </Link>
              <Link href="/privacidade" className="flex min-h-11 items-center text-aco-200 hover:text-papel">
                Privacidade
              </Link>
              <span className="text-papel/45">© 2026 Vistorin</span>
            </nav>
          </div>
          <p className="mt-[22px] max-w-[76ch] text-[14px] leading-[1.65] text-aco-200">
            O Vistorin é uma ferramenta de apoio à elaboração de laudos técnicos. O conteúdo, a
            análise e a responsabilidade técnica pelo documento são integralmente do profissional
            habilitado que o assina.
          </p>
          <ContatoRodape />
        </div>
      </footer>
    </div>
  );
}

/** Siglas dos tipos de laudo. */
const SIGLA: Record<string, string> = {
  "laudo-constatacao": "LC",
  "vistoria-cautelar": "VC",
  "inspecao-predial": "IP",
  "entrega-imovel": "EI",
  "vistoria-locacao": "VL",
  "entrega-obra": "EO",
  "relatorio-fotografico": "RF",
  "laudo-patologias": "LP",
};

/**
 * Peça de documento do hero — a imagem-chave da página.
 *
 * O conteúdo é fictício e existe para mostrar a ANATOMIA do laudo. Retrata uma
 * inspeção predial (NBR 16747 + Norma de Inspeção Predial do IBAPE 2025) e
 * segue o vocabulário atual do produto: "Anomalia 02" na ficha, "Solicitante",
 * "Hipótese de causa", classificação de origem e patamar de prioridade
 * (1/2/3, definido pelo engenheiro), sem etiqueta de norma por anomalia. Grau
 * de risco Crítico/Médio/Mínimo é do laudo de patologias, não da inspeção.
 */
function PecaDocumento() {
  return (
    <Blueprint
      as="figure"
      cantos="todos"
      tom="escuro"
      className="m-0 bg-white text-tinta shadow-documento"
    >
      <div className="flex items-start justify-between gap-4 border-b border-fio px-[26px] pb-[18px] pt-6">
        <div>
          <p className="font-display text-[21px] font-semibold tracking-[0.05em] text-aco-900">
            LAUDO Nº IP-2026-002
          </p>
          <p className="mt-1 text-[12px] text-cinza-700">Inspeção Predial · NBR 16747 · IBAPE 2025</p>
        </div>
        <span className="shrink-0 border border-aco px-2.5 py-1 font-display text-[11px] uppercase tracking-[0.12em] text-aco">
          Nível 2
        </span>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-[7px] border-b border-fio px-[26px] py-5 text-[12.5px]">
        {[
          ["Solicitante", "João Gabriel"],
          ["Endereço", "Rua das Palmeiras, 7859"],
          ["Data", "03/07/2026"],
          ["Responsável", "Eng. Carlos Ribeiro · CREA 12345/D-DF"],
        ].map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-display text-[11px] uppercase tracking-[0.14em] text-cinza-600">
              {k}
            </dt>
            <dd className="text-tinta">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="border-b border-fio px-[26px] py-5">
        <p className="font-display text-[11px] uppercase tracking-[0.16em] text-aco-700">
          10. Constatações — Anomalia 02
        </p>
        <p className="mt-3 text-[12.5px] leading-[1.6] text-tinta">
          Constatação de eflorescências na superfície externa do revestimento da fachada,
          concentradas no perímetro da edificação.
        </p>
        <p className="mt-2.5 text-[12.5px] leading-[1.6] text-tinta">
          <strong className="font-bold">Hipótese de causa:</strong> migração de umidade através da
          alvenaria carregando sais solúveis — falha de impermeabilização na base da parede ou
          drenagem inadequada do terreno.
        </p>
        <p className="mt-2.5 text-[12.5px] leading-[1.6] text-tinta">
          <strong className="font-bold">Origem:</strong> anomalia endógena
        </p>
        <span className="mt-3.5 inline-flex items-center gap-1.5 bg-estado-rascunho/[0.08] px-2.5 py-1 font-display text-[11px] uppercase tracking-[0.12em] text-estado-rascunho">
          <span aria-hidden className="h-1.5 w-1.5 bg-current" />
          Prioridade 2
        </span>
      </div>

      <div className="grid grid-cols-2 items-end gap-6 px-[26px] py-6">
        <div>
          <span aria-hidden className="block border-t border-tinta" />
          <p className="mt-1.5 text-[11px] text-cinza-700">Assinatura do responsável técnico</p>
        </div>
        <div className="text-right text-[12.5px]">
          <p className="font-medium text-tinta">Eng. Carlos Ribeiro</p>
          <p className="text-cinza-700">CREA 12345/D-DF</p>
        </div>
      </div>
    </Blueprint>
  );
}

/**
 * Espaço da figura do anexo. Sem fotografia por decisão de produto — em vez de
 * uma imagem genérica de banco, fica a moldura com a marcação de enquadramento,
 * que é honesta sobre o que é: um lugar reservado.
 */
function FiguraDocumento() {
  return (
    <figure className="m-0">
      <Blueprint cantos="todos" className="relative h-[320px] overflow-hidden bg-superficie">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.5]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(89,128,166,.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(89,128,166,.18) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="relative flex h-full flex-col items-center justify-center gap-3 text-center">
          <IconeLaudo tipo="relatorio-fotografico" className="h-9 w-9 text-aco" />
          <p className="kicker text-aco-700">Registro fotográfico da vistoria</p>
        </div>
      </Blueprint>
      <figcaption className="mt-3 text-[12px] text-cinza-600">
        Figura 2 — Eflorescências no revestimento da fachada. Legenda gerada e editável.
      </figcaption>
    </figure>
  );
}
