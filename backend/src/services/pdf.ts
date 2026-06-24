import puppeteer from "puppeteer";
import axios from "axios";
import type { Plano, TipoLaudo } from "@prisma/client";
import { NOME_LAUDO, textosFixos } from "./textosFixos.js";
import { camposPreenchidos } from "./camposTemplate.js";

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

function obsHtml(obs: ObservacaoPdf, i: number, plano: Plano): string {
  const prof = RANK[plano] >= RANK.PROFISSIONAL;
  const perito = RANK[plano] >= RANK.PERITO;
  const crit = obs.criticidade ? CRIT[obs.criticidade.toLowerCase()] : null;

  return `
  <div class="obs">
    <h4>Observação ${i + 1}</h4>
    <p>${esc(obs.textoEnriquecido || obs.texto)}</p>
    ${prof && obs.diagnostico ? `<p><strong>Diagnóstico:</strong> ${esc(obs.diagnostico)}</p>` : ""}
    ${perito && obs.causa ? `<p><strong>Causa provável:</strong> ${esc(obs.causa)}</p>` : ""}
    ${prof && obs.recomendacao ? `<p><strong>Recomendação:</strong> ${esc(obs.recomendacao)}</p>` : ""}
    ${perito && crit ? `<p><strong>Criticidade:</strong> <span class="badge" style="background:${crit.bg};color:${crit.cor}">${crit.label}</span></p>` : ""}
    ${perito && obs.referenciaNBR ? `<p><strong>Norma aplicável:</strong> ${esc(obs.referenciaNBR)}</p>` : ""}
    ${obs.imagemUrl ? `<div class="obs-foto"><img src="${esc(obs.imagemUrl)}" /><span>${esc(obs.legenda || "")}</span></div>` : ""}
  </div>`;
}

export function montarHTML(laudo: LaudoCompleto, plano: Plano, mapa: string | null): string {
  const textos = textosFixos[laudo.tipo];
  const nome = NOME_LAUDO[laudo.tipo];
  const observacoes: ObservacaoPdf[] = Array.isArray(laudo.observacoes)
    ? (laudo.observacoes as ObservacaoPdf[])
    : [];
  const fotos = observacoes.filter((o) => o.imagemUrl);
  const marcaDagua = plano === "GRATUITO";

  // Caracterização da Edificação — campos preenchidos da Etapa 2
  const caracter = camposPreenchidos(
    laudo.tipo,
    (laudo.respostasTemplate as Record<string, unknown> | null) ?? null,
  );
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

  // Numeração automática de seções
  let n = 0;
  const sec = (titulo: string, conteudo: string) => `<h2>${++n}. ${titulo}</h2>${conteudo}`;
  const corpo = [
    sec("Introdução", `<p class="texto">${esc(textos.introducao)}</p>`),
    sec("Objetivo", `<p class="texto">${esc(textos.objetivo)}</p>`),
    sec("Metodologia", `<p class="texto">${esc(textos.metodologia)}</p>`),
    caracterizacaoTabela ? sec("Caracterização da Edificação", caracterizacaoTabela) : "",
    sec(
      "Constatações",
      observacoes.length
        ? observacoes.map((o, i) => obsHtml(o, i, plano)).join("")
        : `<p class="texto">Nenhuma observação registrada.</p>`,
    ),
  ].join("\n");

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
  .obs { border: 1px solid #e2e8f0; border-left: 4px solid #2B6CB0; border-radius: 4px; padding: 10px 14px; margin-bottom: 12px; page-break-inside: avoid; }
  .obs h4 { font-family: Helvetica, Arial, sans-serif; margin: 0 0 6px; font-size: 10.5pt; color: #1B2A4A; }
  .obs p { margin: 4px 0; text-align: justify; }
  .badge { display: inline-block; padding: 1px 8px; border-radius: 10px; font-size: 8.5pt; font-weight: bold; font-family: Helvetica, Arial, sans-serif; }
  .obs-foto { margin-top: 8px; }
  .obs-foto img { max-width: 260px; max-height: 200px; border: 1px solid #cbd5e0; border-radius: 4px; display:block; }
  .obs-foto span { font-size: 8.5pt; color: #4a5568; font-style: italic; }
  .anexo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .anexo-grid figure { margin: 0; page-break-inside: avoid; }
  .anexo-grid img { width: 100%; height: 180px; object-fit: cover; border: 1px solid #cbd5e0; border-radius: 4px; }
  .anexo-grid figcaption { font-size: 8.5pt; color: #4a5568; font-style: italic; margin-top: 4px; }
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

  ${mapa ? `<h2>Localização</h2><div class="mapa"><img src="${mapa}" /></div>` : ""}

  ${corpo}

  ${
    fotos.length
      ? `<h2>Anexo Fotográfico</h2><div class="anexo-grid">${fotos
          .map(
            (f, i) =>
              `<figure><img src="${esc(f.imagemUrl)}" /><figcaption>Figura ${i + 1} — ${esc(f.legenda || "Registro fotográfico")}</figcaption></figure>`,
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
