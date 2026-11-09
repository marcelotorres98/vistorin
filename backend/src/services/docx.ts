import axios from "axios";
import { dataDaEmissao, emissaoDe, LAYOUT_VERSION } from "../lib/emissao.js";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  ImageRun,
  HeadingLevel,
  AlignmentType,
  WidthType,
  BorderStyle,
} from "docx";
import type { Plano } from "@prisma/client";
import { NOME_LAUDO, textosDoLaudo } from "./textosFixos.js";
import { dataHoraFoto, type LaudoCompleto } from "./pdf.js";
import { perfilParaRender, rotuloNumerado } from "../lib/modalidade.js";

interface ObservacaoDocx {
  texto?: string;
  textoEnriquecido?: string;
  diagnostico?: string;
  causa?: string;
  criticidade?: string;
  recomendacao?: string;
  referenciaNBR?: string;
  legenda?: string;
  imagemUrl?: string;
  dataFoto?: string;
}

type ImgType = "png" | "jpg" | "gif" | "bmp";

async function fetchImg(url: string): Promise<{ data: Buffer; type: ImgType } | null> {
  try {
    const { data, headers } = await axios.get<ArrayBuffer>(url, { responseType: "arraybuffer" });
    const ct = String(headers["content-type"] ?? "");
    const type: ImgType = ct.includes("png")
      ? "png"
      : ct.includes("gif")
        ? "gif"
        : ct.includes("bmp")
          ? "bmp"
          : "jpg";
    return { data: Buffer.from(data), type };
  } catch {
    return null;
  }
}

function dataBR(d: Date): string {
  return new Date(d).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

function paragrafo(texto: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 160 },
    children: [new TextRun({ text: texto, size: 22 })],
  });
}

function titulo(texto: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120 },
    children: [new TextRun({ text: texto, bold: true, color: "1B2A4A", size: 26 })],
  });
}

function linhaRotulada(rotulo: string, valor: string): Paragraph {
  return new Paragraph({
    spacing: { after: 80 },
    children: [
      new TextRun({ text: `${rotulo}: `, bold: true, size: 22 }),
      new TextRun({ text: valor, size: 22 }),
    ],
  });
}

function celula(texto: string, negrito = false): TableCell {
  return new TableCell({
    width: { size: 50, type: WidthType.PERCENTAGE },
    children: [
      new Paragraph({ children: [new TextRun({ text: texto, bold: negrito, size: 20 })] }),
    ],
  });
}

export async function gerarDOCX(laudo: LaudoCompleto, _plano: Plano): Promise<Buffer> {
  const observacoes: ObservacaoDocx[] = Array.isArray(laudo.observacoes)
    ? (laudo.observacoes as ObservacaoDocx[])
    : [];
  const versao = emissaoDe(laudo.conteudoGerado)?.layoutVersion ?? LAYOUT_VERSION;
  const textos = textosDoLaudo(laudo.tipo, versao, { temFotos: observacoes.some((o) => o.imagemUrl) });
  // Mesmo perfil do PDF: na constatação não há diagnóstico, causa nem recomendação.
  const perfil = perfilParaRender(laudo.tipo, versao);

  const children: (Paragraph | Table)[] = [];

  // Logo (se houver)
  if (laudo.usuario.logoUrl) {
    const img = await fetchImg(laudo.usuario.logoUrl);
    if (img) {
      children.push(
        new Paragraph({
          children: [
            new ImageRun({ type: img.type, data: img.data, transformation: { width: 150, height: 54 } }),
          ],
        }),
      );
    }
  }

  // Cabeçalho textual
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 80 },
      children: [new TextRun({ text: NOME_LAUDO[laudo.tipo], bold: true, color: "1B2A4A", size: 32 })],
    }),
    new Paragraph({
      spacing: { after: 200 },
      children: [
        new TextRun({ text: `Laudo nº ${laudo.numeroLaudo ?? "—"}`, size: 22, color: "475569" }),
      ],
    }),
  );

  // Dados do solicitante
  children.push(titulo("Dados do Solicitante"));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        // v7: rótulos da NBR 13752:2024 (solicitante e objeto distintos).
        new TableRow({ children: [celula(versao >= 7 ? "Solicitante" : "Cliente", true), celula(laudo.cliente)] }),
        new TableRow({ children: [celula("CPF/CNPJ", true), celula(laudo.cpfCnpj ?? "—")] }),
        new TableRow({ children: [celula(versao >= 7 ? "Objeto da vistoria" : "Endereço", true), celula(laudo.endereco)] }),
        new TableRow({ children: [celula("Data da vistoria", true), celula(dataBR(laudo.dataVistoria))] }),
        new TableRow({
          children: [
            celula(versao >= 7 ? "Responsável técnico" : "Responsável", true),
            celula(
              versao >= 7
                ? [laudo.usuario.nome, laudo.usuario.formacao?.trim()].filter(Boolean).join(", ") || "—"
                : laudo.usuario.nome ?? "—",
            ),
          ],
        }),
        new TableRow({ children: [celula("CREA/CAU", true), celula(laudo.usuario.crea ?? "—")] }),
      ],
    }),
  );

  // Seções fixas
  children.push(titulo("1. Introdução"), paragrafo(textos.introducao));
  children.push(titulo("2. Objetivo"), paragrafo(textos.objetivo));
  children.push(titulo("3. Metodologia"), paragrafo(textos.metodologia));

  // Constatações
  children.push(titulo("4. Constatações"));
  if (!observacoes.length) {
    children.push(paragrafo("Nenhuma observação registrada."));
  }
  for (let i = 0; i < observacoes.length; i++) {
    const o = observacoes[i];
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 80 },
        children: [
          new TextRun({
            text: versao >= 6 ? rotuloNumerado(perfil, i) : `Observação ${i + 1}`,
            bold: true,
            size: 24,
            color: "2563EB",
          }),
        ],
      }),
      paragrafo(o.textoEnriquecido || o.texto || ""),
    );
    if (perfil.analiseCausal) {
      if (o.diagnostico) children.push(linhaRotulada("Diagnóstico", o.diagnostico));
      if (o.causa) children.push(linhaRotulada("Causa provável", o.causa));
      if (o.recomendacao) children.push(linhaRotulada("Recomendação", o.recomendacao));
    }
    if (o.criticidade) children.push(linhaRotulada("Criticidade", o.criticidade.toUpperCase()));
    if (o.referenciaNBR) children.push(linhaRotulada("Norma aplicável", o.referenciaNBR));
    if (o.imagemUrl) {
      const img = await fetchImg(o.imagemUrl);
      if (img) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 40 },
            children: [
              new ImageRun({ type: img.type, data: img.data, transformation: { width: 280, height: 200 } }),
            ],
          }),
        );
      }
      // v9: a data da foto acompanha a legenda, como no PDF.
      const quando = versao >= 9 ? dataHoraFoto(o.dataFoto) : null;
      if (o.legenda || quando) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: [o.legenda, quando ? `(foto de ${quando})` : ""].filter(Boolean).join(" "),
                italics: true,
                size: 18,
                color: "475569",
              }),
            ],
          }),
        );
      }
    }
  }

  // Disclaimer de responsabilidade
  children.push(
    new Paragraph({
      spacing: { before: 320, after: 80 },
      border: { top: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1", space: 8 } },
      children: [
        new TextRun({
          text: "O conteúdo, a análise e a responsabilidade técnica por este documento são integralmente do profissional habilitado que o assina.",
          italics: true,
          size: 18,
          color: "475569",
        }),
      ],
    }),
  );

  // Assinatura
  children.push(
    new Paragraph({ spacing: { before: 600 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "__________________________________", size: 22 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: laudo.usuario.nome ?? "Responsável Técnico", bold: true, size: 22 })] }),
    ...(versao >= 7 && laudo.usuario.formacao?.trim()
      ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: laudo.usuario.formacao.trim(), size: 20 })] })]
      : []),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `CREA/CAU nº ${laudo.usuario.crea ?? "—"}`, size: 20 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Emitido em ${dataBR(dataDaEmissao(laudo.conteudoGerado))}`, size: 18, color: "475569" })] }),
  );

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  return Packer.toBuffer(doc);
}
