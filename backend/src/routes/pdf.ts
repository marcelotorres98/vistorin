import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { exigeRecurso } from "../middleware/plano.js";
import { gerarPDF, type LaudoCompleto } from "../services/pdf.js";
import { gerarDOCX } from "../services/docx.js";
import { validarParaExport, type LaudoValidavel } from "../lib/validacaoLaudo.js";

export const pdfRouter = Router();
pdfRouter.use(comUsuario);

const gerarSchema = z.object({ laudoId: z.string().min(1) });

// POST /api/pdf/gerar — gera e devolve o PDF do laudo
pdfRouter.post("/gerar", async (req, res) => {
  const parse = gerarSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "laudoId obrigatório" });

  const usuario = req.usuario!;
  const laudo = await prisma.laudo.findFirst({
    where: { id: parse.data.laudoId, usuarioId: usuario.id },
    include: { usuario: { select: { nome: true, crea: true, logoUrl: true, carimboUrl: true } } },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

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
    const pdf = await gerarPDF(laudo as unknown as LaudoCompleto, usuario.plano);

    await prisma.laudo.update({
      where: { id: laudo.id },
      data: { status: "GERADO" },
    });

    const nomeArquivo = `${laudo.numeroLaudo || "laudo"}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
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
    include: { usuario: { select: { nome: true, crea: true, logoUrl: true, carimboUrl: true } } },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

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
    const docx = await gerarDOCX(laudo as unknown as LaudoCompleto, usuario.plano);
    const nomeArquivo = `${laudo.numeroLaudo || "laudo"}.docx`;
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
