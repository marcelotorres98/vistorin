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
import { comSigla, dataHoraFoto, rotuloCriticidade, rotuloDoItem, SIGLA_CREA, type LaudoCompleto } from "./pdf.js";
import { perfilParaRender } from "../lib/modalidade.js";
import { ehNatureza, ehOrigem, ROTULO_NATUREZA, ROTULO_ORIGEM } from "../lib/classificacao.js";
import { montarLimitacoes } from "../lib/limitacoes.js";
import { valorResposta } from "./camposTemplate.js";
import { urlImagemPermitida } from "../lib/urlsImagem.js";
import { semHeic } from "../lib/fotoPdf.js";
import {
  capitulosDoLaudo,
  credencialPericial,
  ehAnexo,
  identificacaoPericial,
  lerQuesitos,
  linhaRelacaoAnexo,
  quesitosPorParte,
  romano,
  textoEncerramento,
  tituloAnexos,
} from "../lib/pericial.js";
import { documentosDoLaudo } from "../lib/anexosPdf.js";
import { ehSubtitulo, renumerada } from "../lib/textoFormatado.js";

interface ObservacaoDocx {
  titulo?: string;
  texto?: string;
  textoEnriquecido?: string;
  diagnostico?: string;
  causa?: string;
  criticidade?: string;
  recomendacao?: string;
  referenciaNBR?: string;
  legenda?: string;
  criticidadeLabel?: string;
  origem?: string;
  natureza?: string;
  imagemUrl?: string;
  dataFoto?: string;
  imagens?: { url: string; legenda?: string; data?: string }[];
}

type ImgType = "png" | "jpg" | "gif" | "bmp";

async function fetchImg(urlOriginal: string): Promise<{ data: Buffer; type: ImgType } | null> {
  // Só o Cloudinary da conta: o conteúdo baixado vai dentro do DOCX, então
  // uma URL qualquer viraria leitura de endereços internos (SSRF).
  if (!urlImagemPermitida(urlOriginal)) return null;
  // HEIC não entra no Word: pede a versão JPG ao Cloudinary.
  const url = semHeic(urlOriginal);
  try {
    const { data, headers } = await axios.get<ArrayBuffer>(url, {
      responseType: "arraybuffer",
      maxRedirects: 0,
      maxContentLength: 15 * 1024 * 1024,
      timeout: 20_000,
    });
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

/** Texto do perito no Word: subtítulos em negrito, listas e parágrafos. */
function textoDocx(texto: string, renumerar?: { de: string; para: string }): Paragraph[] {
  return String(texto ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => renumerada(l, renumerar).trim())
    .filter(Boolean)
    .map((l) => {
      const semTab = l.replace(/\t+/g, " — ");
      if (/^[•\-–*·▪◦]\s+/.test(l))
        return new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: [new TextRun({ text: semTab.replace(/^[•\-–*·▪◦]\s+/, ""), size: 22 })] });
      if (ehSubtitulo(l))
        return new Paragraph({ spacing: { before: 160, after: 60 }, children: [new TextRun({ text: semTab, bold: true, size: 22, color: "1B2A4A" })] });
      return paragrafo(semTab);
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
  const respostas = (laudo.respostasTemplate as Record<string, unknown> | null) ?? null;
  const gerado = (laudo.conteudoGerado as { conclusao?: string; limitacoes?: string } | null) ?? null;
  // Mesmos textos fixos do PDF (a metodologia de patologias depende de
  // ensaios e anamnese).
  const textos = textosDoLaudo(laudo.tipo, versao, {
    temFotos: observacoes.some((o) => o.imagemUrl || o.imagens?.length),
    ensaios: (Array.isArray(respostas?.ensaiosRealizados) ? respostas!.ensaiosRealizados : []).some(
      (m) => typeof m === "string" && !/inspe[cç][aã]o visual/i.test(m),
    ),
    anamnese: Boolean(valorResposta(respostas, "anamnese")),
  });
  // Mesmo perfil do PDF: na constatação não há diagnóstico, causa nem recomendação.
  const perfil = perfilParaRender(laudo.tipo, versao);
  // Laudo pericial: ocorrências e anexos fotográficos são itens distintos.
  const pericial = laudo.tipo === "LAUDO_PERICIAL";
  const itens = pericial ? observacoes.filter((o) => !ehAnexo(o)) : observacoes;
  const anexos = pericial ? observacoes.filter(ehAnexo) : [];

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
        new TableRow({
          children: [celula(pericial ? "Local do objeto" : versao >= 7 ? "Objeto da vistoria" : "Endereço", true), celula(laudo.endereco)],
        }),
        ...(valorResposta(respostas, "complemento")
          ? [new TableRow({ children: [celula("Complemento", true), celula(valorResposta(respostas, "complemento"))] })]
          : []),
        ...(pericial
          ? identificacaoPericial((id) => valorResposta(respostas, id)).map(
              ([rotulo, valor]) => new TableRow({ children: [celula(rotulo, true), celula(valor)] }),
            )
          : []),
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

  // Ficha de um item (ocorrência, constatação, anexo...) — a mesma em todos os tipos.
  const itemDocx = async (o: ObservacaoDocx, rotulo: string) => {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 80 },
        children: [
          new TextRun({
            text: rotulo,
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
      if (o.causa)
        children.push(linhaRotulada(perfil.escalaRisco === "prioridade" ? "Hipótese de causa" : "Causa provável", o.causa));
      if (o.recomendacao) children.push(linhaRotulada("Recomendação", o.recomendacao));
    }
    // Classificação do perito, na escala do tipo (prioridade na inspeção
    // predial a partir da v11; grau de risco nos demais).
    const classe = rotuloCriticidade(o, perfil);
    if (classe) {
      const prioridade = perfil.escalaRisco === "prioridade";
      // "Prioridade: 1", não "Prioridade: PRIORIDADE 1".
      children.push(linhaRotulada(prioridade ? "Prioridade" : "Grau de risco", prioridade ? classe.replace(/^PRIORIDADE\s*/, "") : classe));
    }
    if (perfil.classificaOrigem && ehOrigem(o.origem)) children.push(linhaRotulada("Origem", ROTULO_ORIGEM[o.origem]));
    if (perfil.classificaNatureza && ehNatureza(o.natureza))
      children.push(linhaRotulada("Natureza", ROTULO_NATUREZA[o.natureza]));
    if (o.referenciaNBR) children.push(linhaRotulada("Norma aplicável", o.referenciaNBR));
    const fotos = [
      ...(o.imagemUrl ? [{ url: o.imagemUrl, legenda: o.legenda, data: o.dataFoto }] : []),
      ...(o.imagens ?? []).filter((f) => f?.url),
    ];
    for (const foto of fotos) {
      const img = await fetchImg(foto.url);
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
      const quando = versao >= 9 ? dataHoraFoto(foto.data) : null;
      if (foto.legenda || quando) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: [foto.legenda, quando ? `(foto de ${quando})` : ""].filter(Boolean).join(" "),
                italics: true,
                size: 18,
                color: "475569",
              }),
            ],
          }),
        );
      }
    }
  };

  // Ressalvas: as mesmas do PDF (no pericial, quando o perito não escreve as suas).
  const { itens: ressalvas } = montarLimitacoes({
    textoDoPerito: gerado?.limitacoes,
    areasNaoAcessadas: valorResposta(respostas, "areasNaoAcessadas") || null,
    tipo: laudo.tipo,
    respostas,
    versao,
  });
  const lista = (linhas: string[]) =>
    linhas.map((r) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 80 }, children: [new TextRun({ text: r, size: 22 })] }));

  if (pericial) {
    // Laudo pericial: a mesma estrutura do PDF (lib/pericial.ts) — capítulos,
    // numeração, relação de anexos e encerramento.
    const quesitos = lerQuesitos(respostas);
    const documentos = new Map(
      documentosDoLaudo(laudo.observacoes, String((laudo as { id?: unknown }).id ?? "")).map((d) => [d.rotulo, d.documento]),
    );
    let n = 0;
    let figuras = 0;
    const contaFotos = (o: ObservacaoDocx) => (o.imagemUrl ? 1 : 0) + (o.imagens ?? []).filter((f) => f?.url).length;
    for (const c of capitulosDoLaudo(respostas, { temOcorrencias: itens.length > 0, temQuesitos: quesitos.length > 0 })) {
      const temFichas = c.chave === "ocorrencias" && itens.length > 0;
      const temQuesitos = c.chave === "quesitos" && quesitos.length > 0;
      const ressalvasPadrao = c.chave === "pressupostos" && !c.texto.trim() && ressalvas.length > 0;
      if (!c.texto.trim() && !temFichas && !temQuesitos && !ressalvasPadrao) continue;
      const numero = String(++n);
      children.push(
        titulo(`${numero}. ${c.titulo}`),
        ...textoDocx(c.texto, c.numeroOriginal ? { de: c.numeroOriginal, para: numero } : undefined),
      );
      if (ressalvasPadrao) children.push(...lista(ressalvas));
      if (temFichas)
        for (let i = 0; i < itens.length; i++) {
          figuras += contaFotos(itens[i]);
          await itemDocx(itens[i], rotuloDoItem(perfil, i, itens[i].origem, versao));
        }
      if (temQuesitos)
        for (const g of quesitosPorParte(quesitos)) {
          children.push(
            new Paragraph({ spacing: { before: 160, after: 60 }, children: [new TextRun({ text: g.titulo, bold: true, size: 22, color: "1B2A4A" })] }),
          );
          g.quesitos.forEach((q, k) => {
            children.push(linhaRotulada(`Quesito ${k + 1}`, q.quesito));
            children.push(linhaRotulada("Resposta", q.resposta || "Sem resposta."));
          });
        }
    }
    if (anexos.length) {
      children.push(titulo(`${++n}. ${tituloAnexos(documentos.size > 0)}`));
      for (let i = 0; i < anexos.length; i++) {
        figuras += contaFotos(anexos[i]);
        await itemDocx(anexos[i], `Anexo ${romano(i + 1)} — ${anexos[i].titulo?.trim() || "Registro fotográfico"}`);
        const doc = documentos.get(romano(i + 1));
        if (doc)
          children.push(
            paragrafo(`Documento em PDF juntado ao final do laudo emitido em PDF: ${doc.nome} (${doc.paginas} ${doc.paginas === 1 ? "página" : "páginas"}).`),
          );
      }
    }
    const artRrt = (laudo.conteudoGerado as { artRrt?: string } | null)?.artRrt?.trim();
    const relacao = [
      ...anexos.map((a, i) => linhaRelacaoAnexo(a, i, documentos.get(romano(i + 1))?.paginas)),
      artRrt ? `Anotação ou Registro de Responsabilidade Técnica nº ${artRrt}.` : "",
    ].filter(Boolean);
    if (relacao.length) children.push(titulo(`${++n}. Relação de Anexos`), ...lista(relacao));
    children.push(
      titulo(`${++n}. Encerramento`),
      paragrafo(textoEncerramento({ capitulos: n, figuras, anexos: anexos.length, temDocumento: documentos.size > 0 })),
    );
  } else {
  // Seções fixas
  children.push(titulo("1. Introdução"), paragrafo(textos.introducao));
  children.push(titulo("2. Objetivo"), paragrafo(textos.objetivo));
  children.push(titulo("3. Metodologia"), paragrafo(textos.metodologia));

  // Itens: nome próprio de cada tipo (v12), como no PDF.
  children.push(titulo(`4. ${perfil.tituloItens}`));
  if (!observacoes.length) {
    children.push(paragrafo("Nenhuma observação registrada."));
  }
  for (let i = 0; i < observacoes.length; i++) {
    await itemDocx(observacoes[i], versao >= 6 ? rotuloDoItem(perfil, i, observacoes[i].origem, versao) : `Observação ${i + 1}`);
  }

  // Conclusão e ressalvas: as mesmas do PDF.
  let secao = 5;
  const conclusao = gerado?.conclusao?.trim();
  if (conclusao) {
    children.push(titulo(`${secao++}. Conclusão`));
    for (const p of conclusao.split(/\n+/).filter((l) => l.trim())) children.push(paragrafo(p.trim()));
  }
  if (ressalvas.length) {
    children.push(titulo(`${secao++}. ${versao >= 7 ? "Ressalvas e Condições Limitantes" : "Limitações e Ressalvas"}`));
    children.push(...lista(ressalvas));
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
    ...(pericial
      ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: credencialPericial(valorResposta(respostas, "papelPerito")), size: 20 })] })]
      : []),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: comSigla(laudo.usuario.crea ?? "—", SIGLA_CREA, "CREA/CAU nº", versao), size: 20 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Emitido em ${dataBR(dataDaEmissao(laudo.conteudoGerado))}`, size: 18, color: "475569" })] }),
  );

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  return Packer.toBuffer(doc);
}
