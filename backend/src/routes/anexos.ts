import express, { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { limitarUso, TETOS } from "../middleware/limiteUso.js";
import { guardarPdf, storageConfigurado, apagarArquivo } from "../lib/armazenamentoPdf.js";
import { ERRO_PERICIAL_PLANO, ehAnexo, tipoNoPlano } from "../lib/pericial.js";
import { acessoDoLaudo } from "../lib/acesso.js";
import {
  caminhoDoLaudo,
  LIMITE_ANEXO_MB,
  LIMITE_ANEXOS_LAUDO_MB,
  MAX_DOCUMENTOS_LAUDO,
  novoCaminhoAnexo,
  PdfInvalido,
  validarPdf,
  type DocumentoAnexo,
} from "../lib/anexosPdf.js";

/**
 * Documentos em PDF dos anexos do Laudo Pericial (lib/anexosPdf.ts).
 *
 * O arquivo passa pelo servidor — que confere se é um PDF legível, sem senha,
 * dentro dos limites — e vai para o bucket privado. O registro do documento
 * (caminho, nome, páginas) fica no próprio anexo, na etapa 3.
 */
export const anexosRouter = Router();
anexosRouter.use(comUsuario, limitarUso("upload", TETOS.upload));

const MB = 1024 * 1024;

async function laudoDoUsuario(laudoId: string, usuarioId: string) {
  return prisma.laudo.findFirst({
    where: { id: laudoId, usuarioId },
    select: { id: true, tipo: true, observacoes: true, liberacao: true, primeiraEmissaoEm: true, analisesImagem: true },
  });
}

// POST /api/anexos/:laudoId — corpo: o PDF (Content-Type: application/pdf)
anexosRouter.post(
  "/:laudoId",
  express.raw({ type: "application/pdf", limit: `${LIMITE_ANEXO_MB}mb` }),
  async (req, res) => {
    if (!storageConfigurado()) return res.status(503).json({ erro: "Anexar documentos está indisponível no momento." });
    const usuario = req.usuario!;
    const laudo = await laudoDoUsuario(req.params.laudoId, usuario.id);
    if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });
    if (laudo.tipo !== "LAUDO_PERICIAL") return res.status(400).json({ erro: "Documentos em PDF são anexos do Laudo Pericial." });
    if (!tipoNoPlano(laudo.tipo, acessoDoLaudo(usuario, laudo).plano)) return res.status(403).json({ erro: ERRO_PERICIAL_PLANO });

    const buf = Buffer.isBuffer(req.body) ? req.body : null;
    if (!buf?.length) return res.status(400).json({ erro: "Envie o arquivo em PDF." });

    // Limites do laudo: soma dos documentos já anexados.
    const docs = (Array.isArray(laudo.observacoes) ? laudo.observacoes : [])
      .filter(ehAnexo)
      .map((a) => (a as { documento?: DocumentoAnexo }).documento)
      .filter((d): d is DocumentoAnexo => Boolean(d?.caminho));
    if (docs.length >= MAX_DOCUMENTOS_LAUDO) {
      return res.status(400).json({ erro: `O laudo já tem ${MAX_DOCUMENTOS_LAUDO} documentos anexados, o máximo.` });
    }
    const total = docs.reduce((n, d) => n + (Number(d.bytes) || 0), 0) + buf.length;
    if (total > LIMITE_ANEXOS_LAUDO_MB * MB) {
      return res.status(400).json({
        erro: `Os documentos do laudo passariam de ${LIMITE_ANEXOS_LAUDO_MB} MB. Reduza o PDF (Imprimir → Salvar como PDF costuma diminuir) ou remova outro documento.`,
      });
    }

    let paginas: number;
    try {
      paginas = await validarPdf(buf);
    } catch (err) {
      if (err instanceof PdfInvalido) return res.status(400).json({ erro: err.message });
      throw err;
    }

    const caminho = novoCaminhoAnexo(laudo.id);
    await guardarPdf(caminho, buf);
    const nome = String(req.header("x-nome-arquivo") ?? "documento.pdf")
      .slice(0, 160)
      .replace(/[\r\n]/g, " ");
    let nomeLegivel = nome;
    try {
      nomeLegivel = decodeURIComponent(nome);
    } catch {
      // nome mal codificado: fica como veio
    }
    const documento: DocumentoAnexo = { caminho, nome: nomeLegivel, bytes: buf.length, paginas };
    res.json(documento);
  },
);

// DELETE /api/anexos/:laudoId?caminho=... — remove o arquivo do documento.
anexosRouter.delete("/:laudoId", async (req, res) => {
  const usuario = req.usuario!;
  const laudo = await laudoDoUsuario(req.params.laudoId, usuario.id);
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });
  const caminho = req.query.caminho;
  if (!caminhoDoLaudo(caminho, laudo.id)) return res.status(400).json({ erro: "Documento inválido." });
  if (storageConfigurado()) await apagarArquivo(caminho);
  res.status(204).end();
});
