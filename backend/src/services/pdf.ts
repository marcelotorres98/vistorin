import puppeteer from "puppeteer";
import axios from "axios";
import type { Plano, TipoLaudo } from "@prisma/client";
import { NOME_LAUDO, textosFixos } from "./textosFixos.js";
import { camposPreenchidos, valorResposta } from "./camposTemplate.js";
import { grauRiscoGeral, ROTULO as ROTULO_CRITICIDADE } from "../lib/criticidade.js";

/**
 * Feature flag (padrão: ligado) — permite rollback sem deploy.
 * Unifica o vocabulário de risco no PDF: imprime a maior criticidade
 * classificada nas anomalias em vez do "Grau" preenchido à mão, e mostra o
 * badge de criticidade em todos os planos (a classificação é ato profissional
 * do perito, não recurso pago).
 */
export const FLAG_CRITICIDADE_UNIFICADA =
  (process.env.FLAG_PDF_CRITICIDADE_UNIFICADA ?? "true") !== "false";

/**
 * Feature flag (padrão: ligado) — nomeia as fichas como "Anomalia NN" e
 * acrescenta sistema/ambiente ao título.
 *
 * A conclusão passou a referenciar "Anomalia 01" (Fase 1); manter "Observação 1"
 * na ficha deixaria o documento se referindo a si mesmo com dois nomes.
 */
export const FLAG_ANOMALIA_NUMERADA =
  (process.env.FLAG_PDF_ANOMALIA_NUMERADA ?? "true") !== "false";

interface ObservacaoPdf {
  id?: string;
  texto?: string;
  textoEnriquecido?: string;
  diagnostico?: string;
  causa?: string;
  criticidade?: string;
  recomendacao?: string;
  referenciaNBR?: string;
  imagemUrl?: string;
  legenda?: string;
  sistema?: string;
  ambiente?: string;
}

export interface LaudoCompleto {
  numeroLaudo: string | null;
  tipo: TipoLaudo;
  cliente: string;
  cpfCnpj: string | null;
  endereco: string;
  dataVistoria: Date;
  latitude: number | null;
  longitude: number | null;
  respostasTemplate: unknown;
  conteudoGerado: unknown;
  observacoes: unknown;
  usuario: {
    nome: string | null;
    crea: string | null;
    logoUrl?: string | null;
    carimboUrl?: string | null;
  };
}

const RANK: Record<Plano, number> = { GRATUITO: 0, PROFISSIONAL: 1, PERITO: 2 };

const CRIT: Record<string, { label: string; bg: string; cor: string }> = {
  baixa: { label: "BAIXA", bg: "#d1fae5", cor: "#065f46" },
  media: { label: "MÉDIA", bg: "#fef3c7", cor: "#92400e" },
  alta: { label: "ALTA", bg: "#ffedd5", cor: "#9a3412" },
  critica: { label: "CRÍTICA", bg: "#fee2e2", cor: "#991b1b" },
};

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dataBR(d: Date): string {
  return new Date(d).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

async function mapaBase64(lat: number, lng: number): Promise<string | null> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  try {
    const { data } = await axios.get("https://maps.googleapis.com/maps/api/staticmap", {
      params: {
        center: `${lat},${lng}`,
        zoom: 17,
        size: "600x300",
        maptype: "roadmap",
        markers: `color:red|${lat},${lng}`,
        key,
      },
      responseType: "arraybuffer",
    });
    return `data:image/png;base64,${Buffer.from(data).toString("base64")}`;
  } catch {
    return null;
  }
}

function obsHtml(obs: ObservacaoPdf, i: number, plano: Plano, numeroFigura: number): string {
  const prof = RANK[plano] >= RANK.PROFISSIONAL;
  const perito = RANK[plano] >= RANK.PERITO;
  const nivel = obs.criticidade?.toLowerCase();
  const crit = nivel ? CRIT[nivel] : null;

  const item = (label: string, texto: string) =>
    `<div class="obs-item"><span class="obs-label">${label}:</span> <span class="obs-texto">${esc(texto)}</span></div>`;

  const contexto = [obs.sistema, obs.ambiente].filter(Boolean).join(" · ");
  const titulo = FLAG_ANOMALIA_NUMERADA
    ? `Anomalia ${String(i + 1).padStart(2, "0")}${contexto ? ` — ${esc(contexto)}` : ""}`
    : `Observação ${i + 1}`;

  return `
  <div class="obs">
    <div class="obs-numero">${titulo}</div>
    <div class="obs-constatacao"><p>${esc(obs.textoEnriquecido || obs.texto)}</p></div>
    ${prof && obs.diagnostico ? item("Diagnóstico", obs.diagnostico) : ""}
    ${perito && obs.causa ? item("Causa provável", obs.causa) : ""}
    ${prof && obs.recomendacao ? item("Recomendação", obs.recomendacao) : ""}
    ${(FLAG_CRITICIDADE_UNIFICADA ? crit : perito && crit) ? `<div class="obs-criticidade criticidade-${nivel}">Criticidade: ${crit!.label}</div>` : ""}
    ${perito && obs.referenciaNBR ? item("Norma aplicável", obs.referenciaNBR) : ""}
    ${
      obs.imagemUrl
        ? `<div class="obs-foto"><img src="${esc(obs.imagemUrl)}" /><p class="foto-legenda">Figura ${numeroFigura} — ${esc(obs.legenda || "Registro fotográfico")}</p></div>`
        : ""
    }
  </div>`;
}

export function montarHTML(laudo: LaudoCompleto, plano: Plano, mapa: string | null): string {
  const textos = textosFixos[laudo.tipo];
  const nome = NOME_LAUDO[laudo.tipo];
  const observacoes: ObservacaoPdf[] = Array.isArray(laudo.observacoes)
    ? (laudo.observacoes as ObservacaoPdf[])
    : [];
  const respostas = (laudo.respostasTemplate as Record<string, unknown> | null) ?? null;
  const marcaDagua = plano === "GRATUITO";

  // Índice global de figuras (mesma numeração no corpo e no anexo)
  const numeroFiguraDe: number[] = [];
  let figura = 0;
  observacoes.forEach((o, i) => {
    numeroFiguraDe[i] = o.imagemUrl ? ++figura : 0;
  });
  const temFotos = figura > 0;

  // Campos que ganham seção própria (não repetir na Caracterização)
  const idsVcCondicoes = [
    "estadoGeral",
    "existeFissuras",
    "existeInfiltracoes",
    "existeRecalques",
    "existeOxidacao",
    "existeEflorescencia",
  ];
  const idsIpNivel = ["grauRisco", "sistemasInspecionados", "anomaliasUrgentes"];
  const excluir =
    laudo.tipo === "VISTORIA_CAUTELAR"
      ? idsVcCondicoes
      : laudo.tipo === "INSPECAO_PREDIAL"
        ? idsIpNivel
        : [];

  // Caracterização da Edificação
  const caracter = camposPreenchidos(laudo.tipo, respostas, excluir);
  const caracterizacaoTabela = caracter.length
    ? `<table class="tabela-caracterizacao">${caracter
        .map(
          (c) =>
            `<tr><td class="label">${esc(c.label)}</td><td class="valor">${
              c.multiline ? esc(c.valor).replace(/\n/g, "<br>") : esc(c.valor)
            }</td></tr>`,
        )
        .join("")}</table>`
    : "";

  // Nível de Vistoria e Grau de Risco (Inspeção Predial)
  //
  // Com CRITICIDADE_UNIFICADA ligado, o "Grau de risco" preenchido à mão no
  // formulário deixa de ser impresso: ele usa um vocabulário ("Grau 1 — Baixo")
  // diferente do das anomalias e podia contradizê-las. No lugar entra a maior
  // criticidade efetivamente classificada, no MESMO vocabulário das fichas.
  // O campo manual continua salvo no banco e no formulário — nada se perde.
  let nivelVistoria = "";
  if (laudo.tipo === "INSPECAO_PREDIAL") {
    const grauManual = valorResposta(respostas, "grauRisco");
    const sistemas = valorResposta(respostas, "sistemasInspecionados");
    const anomalias = valorResposta(respostas, "anomaliasUrgentes");
    const maior = grauRiscoGeral(observacoes);

    const linhaRisco = FLAG_CRITICIDADE_UNIFICADA
      ? maior
        ? `<p><strong>Criticidade máxima identificada:</strong> ${ROTULO_CRITICIDADE[maior]}</p>`
        : "" // sem anomalia classificada, não se afirma grau algum
      : grauManual
        ? `<p><strong>Grau de risco geral da edificação:</strong> ${esc(grauManual)}</p>`
        : "";

    if (linhaRisco || sistemas || anomalias) {
      nivelVistoria = `
        <p class="texto">A presente inspeção foi classificada conforme os critérios da NBR 16747:2020 e da Norma de Inspeção Predial Nacional do IBAPE (2012).</p>
        ${linhaRisco}
        ${sistemas ? `<p><strong>Sistemas inspecionados:</strong> ${esc(sistemas)}</p>` : ""}
        ${anomalias ? `<div class="alerta-urgente"><strong>⚠ Anomalias de atendimento urgente identificadas:</strong><p>${esc(anomalias).replace(/\n/g, "<br>")}</p></div>` : ""}`;
    }
  }

  // Condições Pré-Existentes (Vistoria Cautelar)
  let condicoes = "";
  if (laudo.tipo === "VISTORIA_CAUTELAR") {
    const linhas = [
      ["Estado geral de conservação", "estadoGeral"],
      ["Fissuras/trincas pré-existentes", "existeFissuras"],
      ["Infiltrações/umidade", "existeInfiltracoes"],
      ["Recalques/movimentações", "existeRecalques"],
      ["Oxidação/corrosão", "existeOxidacao"],
      ["Eflorescências/manchas", "existeEflorescencia"],
    ]
      .map(([rotulo, id]) => {
        const v = valorResposta(respostas, id);
        return v ? `<tr><td>${esc(rotulo)}</td><td>${esc(v)}</td></tr>` : "";
      })
      .filter(Boolean)
      .join("");
    if (linhas) {
      condicoes = `<table class="tabela-condicoes"><thead><tr><th>Elemento</th><th>Condição Observada</th></tr></thead><tbody>${linhas}</tbody></table>`;
    }
  }

  // Conclusão gerada (se existir)
  const conclusao = (laudo.conteudoGerado as { conclusao?: string } | null)?.conclusao?.trim();

  // Monta as seções na ordem correta (numeração derivada do índice)
  const secoes: { titulo: string; html: string }[] = [
    { titulo: "Introdução", html: `<p class="texto">${esc(textos.introducao)}</p>` },
    { titulo: "Objetivo", html: `<p class="texto">${esc(textos.objetivo)}</p>` },
    { titulo: "Metodologia", html: `<p class="texto">${esc(textos.metodologia)}</p>` },
  ];
  if (nivelVistoria) secoes.push({ titulo: "Nível de Vistoria e Grau de Risco", html: nivelVistoria });
  if (caracterizacaoTabela) secoes.push({ titulo: "Caracterização da Edificação", html: caracterizacaoTabela });
  if (condicoes) secoes.push({ titulo: "Condições Pré-Existentes", html: condicoes });
  secoes.push({
    titulo: "Constatações",
    html: observacoes.length
      ? observacoes.map((o, i) => obsHtml(o, i, plano, numeroFiguraDe[i])).join("")
      : `<p class="texto">Nenhuma observação registrada.</p>`,
  });
  if (conclusao) secoes.push({ titulo: "Conclusão", html: `<p class="texto">${esc(conclusao).replace(/\n/g, "<br>")}</p>` });

  const corpo = secoes.map((s, i) => `<h2>${i + 1}. ${s.titulo}</h2>${s.html}`).join("\n");

  // Sumário automático (laudos com 5+ observações)
  const constatNum = secoes.findIndex((s) => s.titulo === "Constatações") + 1;
  const sumario =
    observacoes.length >= 5
      ? `<h2>Sumário</h2><table class="tabela-sumario">${secoes
          .map((s, i) => {
            const linha = `<tr><td>${i + 1}. ${esc(s.titulo)}</td><td class="pagina">—</td></tr>`;
            if (s.titulo !== "Constatações") return linha;
            const subs = observacoes
              .map((o, j) => {
                const resumo = (o.textoEnriquecido || o.texto || "").slice(0, 40);
                return `<tr><td class="sub">${constatNum}.${j + 1} Observação ${j + 1} — ${esc(resumo)}</td><td class="pagina">—</td></tr>`;
              })
              .join("");
            return linha + subs;
          })
          .join("")}${
          temFotos ? `<tr><td>Anexo Fotográfico</td><td class="pagina">—</td></tr>` : ""
        }</table><p class="sumario-nota">* Numeração de páginas disponível na versão impressa.</p>`
      : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: Georgia, "Times New Roman", serif; color: #1a202c; font-size: 11pt; line-height: 1.5; margin: 0; }
  .wm { position: fixed; top: 45%; left: 50%; transform: translate(-50%,-50%) rotate(-35deg); font-size: 60pt; color: rgba(43,108,176,.08); font-weight: bold; z-index: 0; white-space: nowrap; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1B2A4A; padding-bottom: 12px; margin-bottom: 18px; }
  .logo { font-size: 18pt; font-weight: bold; color: #1B2A4A; font-family: Helvetica, Arial, sans-serif; }
  .logo small { display:block; font-size: 8pt; color:#2563EB; font-weight: normal; letter-spacing: 1px; }
  .logo-img { max-height: 56px; max-width: 220px; object-fit: contain; }
  .carimbo { max-height: 90px; max-width: 200px; object-fit: contain; display: block; margin: 0 auto 8px; }
  .doc-id { text-align: right; }
  .doc-id .num { font-size: 13pt; font-weight: bold; color: #1B2A4A; }
  .doc-id .tipo { font-size: 10pt; color: #4a5568; }
  h2 { font-family: Helvetica, Arial, sans-serif; font-size: 12pt; color: #1B2A4A; border-bottom: 1px solid #cbd5e0; padding-bottom: 4px; margin: 22px 0 10px; }
  table.dados { width: 100%; border-collapse: collapse; font-size: 10pt; }
  table.dados td { padding: 5px 8px; border: 1px solid #e2e8f0; vertical-align: top; }
  table.dados td.k { background: #f7fafc; font-weight: bold; width: 22%; color: #4a5568; }
  table.tabela-caracterizacao { width: 100%; border-collapse: collapse; font-size: 10pt; margin-bottom: 8px; }
  table.tabela-caracterizacao td { padding: 5px 8px; border: 1px solid #e2e8f0; vertical-align: top; }
  table.tabela-caracterizacao td.label { background: #f7fafc; font-weight: bold; width: 40%; color: #4a5568; }
  .mapa img { width: 100%; max-height: 300px; object-fit: cover; border: 1px solid #cbd5e0; border-radius: 4px; }
  .obs { border: 1px solid #e2e8f0; border-radius: 4px; padding: 14px 16px; margin-bottom: 16px; page-break-inside: avoid; }
  .obs-numero { font-family: Helvetica, Arial, sans-serif; font-weight: bold; font-size: 10.5pt; color: #1B2A4A; margin-bottom: 6px; }
  .obs-constatacao p { margin: 0 0 6px; text-align: justify; }
  .obs-item { margin: 6px 0; font-size: 10pt; line-height: 1.5; text-align: justify; }
  .obs-label { font-weight: bold; color: #1B2A4A; }
  .obs-criticidade { display: inline-block; padding: 2px 8px; border-radius: 3px; font-size: 9pt; font-weight: bold; margin: 6px 0; font-family: Helvetica, Arial, sans-serif; }
  .criticidade-baixa { background: #DCFCE7; color: #166534; }
  .criticidade-media { background: #FEF9C3; color: #854D0E; }
  .criticidade-alta { background: #FFEDD5; color: #9A3412; }
  .criticidade-critica { background: #FCE7F3; color: #9D174D; }
  .obs-foto { margin-top: 8px; }
  .obs-foto img { width: 65%; max-width: 380px; height: auto; display: block; margin: 10px auto 0; border: 1px solid #e2e8f0; border-radius: 4px; }
  .foto-legenda { text-align: center; font-style: italic; font-size: 9pt; color: #64748b; margin: 4px 0 0; }
  table.tabela-condicoes { width: 100%; border-collapse: collapse; font-size: 10pt; margin-bottom: 8px; }
  table.tabela-condicoes th, table.tabela-condicoes td { padding: 5px 8px; border: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
  table.tabela-condicoes th { background: #1B2A4A; color: #fff; font-family: Helvetica, Arial, sans-serif; font-size: 9.5pt; }
  .alerta-urgente { background: #FFF5F5; border-left: 4px solid #DC2626; padding: 10px 14px; margin: 10px 0; border-radius: 0 4px 4px 0; }
  table.tabela-sumario { width: 100%; border-collapse: collapse; font-size: 10pt; }
  table.tabela-sumario td { padding: 3px 4px; }
  table.tabela-sumario td.sub { padding-left: 20px; color: #4a5568; }
  table.tabela-sumario td.pagina { text-align: right; color: #94a3b8; width: 40px; }
  .sumario-nota { font-size: 8pt; color: #94a3b8; margin-top: 6px; }
  .anexo-grid { display: block; }
  .anexo-grid figure { margin: 0 0 18px; page-break-inside: avoid; text-align: center; }
  .anexo-grid img { width: 80%; max-width: 460px; height: auto; margin: 0 auto; display: block; border: 1px solid #e2e8f0; border-radius: 4px; }
  .anexo-grid figcaption { text-align: center; font-size: 9pt; color: #64748b; font-style: italic; margin-top: 6px; }
  .assinatura { margin-top: 50px; text-align: center; page-break-inside: avoid; }
  .assinatura .linha { border-top: 1px solid #1a202c; width: 280px; margin: 0 auto 6px; }
  .assinatura .nome { font-weight: bold; }
  p.texto { text-align: justify; margin: 0 0 8px; }
</style>
</head>
<body>
  ${marcaDagua ? `<div class="wm">RASCUNHO · Vistorin</div>` : ""}

  <header>
    ${
      laudo.usuario.logoUrl
        ? `<img class="logo-img" src="${esc(laudo.usuario.logoUrl)}" alt="Logo" />`
        : `<div class="logo">Vistorin<small>LAUDO TÉCNICO DE ENGENHARIA</small></div>`
    }
    <div class="doc-id">
      <div class="num">LAUDO Nº ${esc(laudo.numeroLaudo || "—")}</div>
      <div class="tipo">${esc(nome)}</div>
    </div>
  </header>

  <h2>Dados do Solicitante</h2>
  <table class="dados">
    <tr><td class="k">Cliente</td><td>${esc(laudo.cliente)}</td><td class="k">CPF/CNPJ</td><td>${esc(laudo.cpfCnpj || "—")}</td></tr>
    <tr><td class="k">Endereço</td><td colspan="3">${esc(laudo.endereco)}</td></tr>
    <tr><td class="k">Data da vistoria</td><td>${dataBR(laudo.dataVistoria)}</td><td class="k">Responsável</td><td>${esc(laudo.usuario.nome || "—")}</td></tr>
    <tr><td class="k">CREA/CAU</td><td colspan="3">${esc(laudo.usuario.crea || "—")}</td></tr>
  </table>

  ${sumario}

  ${mapa ? `<h2>Localização</h2><div class="mapa"><img src="${mapa}" /></div>` : ""}

  ${corpo}

  ${
    temFotos
      ? `<h2>Anexo Fotográfico</h2><div class="anexo-grid">${observacoes
          .map((o, i) =>
            o.imagemUrl
              ? `<figure><img src="${esc(o.imagemUrl)}" /><figcaption>Figura ${numeroFiguraDe[i]} — ${esc(o.legenda || "Registro fotográfico")}</figcaption></figure>`
              : "",
          )
          .join("")}</div>`
      : ""
  }

  <div class="assinatura">
    ${laudo.usuario.carimboUrl ? `<img class="carimbo" src="${esc(laudo.usuario.carimboUrl)}" alt="Carimbo" />` : ""}
    <div class="linha"></div>
    <div class="nome">${esc(laudo.usuario.nome || "Responsável Técnico")}</div>
    <div>CREA/CAU nº ${esc(laudo.usuario.crea || "—")}</div>
    <div>Emitido em ${dataBR(new Date())}</div>
  </div>
</body>
</html>`;
}

export async function gerarPDF(laudo: LaudoCompleto, plano: Plano): Promise<Buffer> {
  const mapa =
    RANK[plano] >= RANK.PROFISSIONAL && laudo.latitude != null && laudo.longitude != null
      ? await mapaBase64(laudo.latitude, laudo.longitude)
      : null;

  const html = montarHTML(laudo, plano, mapa);

  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
    ],
    // Em produção, defina PUPPETEER_EXECUTABLE_PATH se o Chrome não for
    // resolvido automaticamente; localmente o puppeteer encontra sozinho.
    ...(process.env.PUPPETEER_EXECUTABLE_PATH
      ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH }
      : {}),
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({
      format: "A4",
      margin: { top: "2.5cm", right: "2cm", bottom: "2.5cm", left: "2.5cm" },
      printBackground: true,
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
