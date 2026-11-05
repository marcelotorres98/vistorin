import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { exigeRecurso } from "../middleware/plano.js";
import { gerarPDF, type LaudoCompleto } from "../services/pdf.js";
import { gerarDOCX } from "../services/docx.js";
import { validarParaExport, type LaudoValidavel } from "../lib/validacaoLaudo.js";
import { dadosParaRender, emissaoDe, planoParaRender, registrarEmissao } from "../lib/emissao.js";

export const pdfRouter = Router();
pdfRouter.use(comUsuario);

const gerarSchema = z.object({
  laudoId: z.string().min(1),
  /**
   * Reemitir um laudo já emitido. Exige ação explícita e cria uma REVISÃO com
   * número próprio — nunca sobrescreve o documento anterior sob a mesma
   * identificação.
   */
  revisar: z.boolean().optional(),
});

const EMITIDOS = new Set(["GERADO", "FINALIZADO"]);

// POST /api/pdf/gerar — gera e devolve o PDF do laudo
pdfRouter.post("/gerar", async (req, res) => {
  const parse = gerarSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "laudoId obrigatório" });

  const usuario = req.usuario!;
  const laudo = await prisma.laudo.findFirst({
    where: { id: parse.data.laudoId, usuarioId: usuario.id },
    include: {
      usuario: {
        select: {
          nome: true,
          crea: true,
          logoUrl: true,
          carimboUrl: true,
          empresaNome: true,
          empresaCnpj: true,
          empresaRegistro: true,
          emitirComoEmpresa: true,
        },
      },
    },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  const jaEmitido = EMITIDOS.has(laudo.status);
  const emissaoAtual = emissaoDe(laudo.conteudoGerado);

  // Laudo já emitido: o download serve o documento congelado, não uma
  // regeração a partir dos dados vivos. Editar depois de emitir não altera o
  // que já circulou.
  if (jaEmitido && !parse.data.revisar) {
    try {
      const congelado = dadosParaRender(
        laudo as unknown as Record<string, unknown>,
        true,
      ) as unknown as LaudoCompleto;
      const pdf = await gerarPDF(congelado, planoParaRender(laudo, usuario.plano));
      const numero = emissaoAtual?.numeroExibido || laudo.numeroLaudo || "laudo";
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${numero}.pdf"`);
      res.setHeader("X-Laudo-Revisao", String(emissaoAtual?.revisao ?? 1));
      return res.send(pdf);
    } catch (err) {
      console.error("Erro ao servir PDF emitido:", err);
      return res.status(500).json({ erro: "Falha ao gerar o PDF" });
    }
  }

  // Guard de consistência: nenhum PDF assinado sai internamente contraditório.
  const problemas = validarParaExport(laudo as unknown as LaudoValidavel, {
    plano: usuario.plano,
  });
  if (problemas.length) {
    return res.status(422).json({
      erro: "O laudo precisa de ajustes antes de ser exportado.",
      problemas,
    });
  }

  try {
    // Congela o que está sendo emitido ANTES de renderizar, para que o
    // documento e o snapshot descrevam exatamente os mesmos dados.
    // Congela também o plano e o perfil do signatário: são eles que decidem
    // o que o documento mostra (causa provável, mapa, logo, marca d'água).
    const emissao = registrarEmissao(
      laudo as unknown as Record<string, unknown>,
      emissaoAtual?.revisao ?? 0,
      usuario.plano,
    );
    const conteudoGerado = {
      ...((laudo.conteudoGerado as object) ?? {}),
      emissao,
    };

    const pdf = await gerarPDF(
      { ...laudo, conteudoGerado } as unknown as LaudoCompleto,
      usuario.plano,
    );

    await prisma.laudo.update({
      where: { id: laudo.id },
      // Prisma tipa Json como InputJsonValue; o objeto é serializável.
      data: {
        status: "GERADO",
        conteudoGerado: conteudoGerado as unknown as Prisma.InputJsonObject,
      },
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${emissao.numeroExibido || "laudo"}.pdf"`,
    );
    res.setHeader("X-Laudo-Revisao", String(emissao.revisao));
    res.send(pdf);
  } catch (err) {
    console.error("Erro ao gerar PDF:", err);
    res.status(500).json({ erro: "Falha ao gerar o PDF" });
  }
});

// POST /api/pdf/gerar-docx — exportação Word (plano Perito)
pdfRouter.post("/gerar-docx", exigeRecurso("exportacaoDOCX"), async (req, res) => {
  const parse = gerarSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "laudoId obrigatório" });

  const usuario = req.usuario!;
  const laudo = await prisma.laudo.findFirst({
    where: { id: parse.data.laudoId, usuarioId: usuario.id },
    include: {
      usuario: {
        select: {
          nome: true,
          crea: true,
          logoUrl: true,
          carimboUrl: true,
          empresaNome: true,
          empresaCnpj: true,
          empresaRegistro: true,
          emitirComoEmpresa: true,
        },
      },
    },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  // Mesma regra do PDF: laudo emitido exporta o snapshot congelado. O DOCX é
  // editável, mas não pode divergir do documento que saiu sob aquele número.
  const jaEmitido = EMITIDOS.has(laudo.status);
  const emissaoAtual = emissaoDe(laudo.conteudoGerado);

  if (!jaEmitido) {
    const problemas = validarParaExport(laudo as unknown as LaudoValidavel, {
      plano: usuario.plano,
    });
    if (problemas.length) {
      return res.status(422).json({
        erro: "O laudo precisa de ajustes antes de ser exportado.",
        problemas,
      });
    }
  }

  try {
    const fonte = jaEmitido
      ? (dadosParaRender(laudo as unknown as Record<string, unknown>, true) as unknown as LaudoCompleto)
      : (laudo as unknown as LaudoCompleto);
    const docx = await gerarDOCX(fonte, jaEmitido ? planoParaRender(laudo, usuario.plano) : usuario.plano);
    const numero = jaEmitido
      ? emissaoAtual?.numeroExibido || laudo.numeroLaudo
      : laudo.numeroLaudo;
    const nomeArquivo = `${numero || "laudo"}.docx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
    res.send(docx);
  } catch (err) {
    console.error("Erro ao gerar DOCX:", err);
    res.status(500).json({ erro: "Falha ao gerar o DOCX" });
  }
});
