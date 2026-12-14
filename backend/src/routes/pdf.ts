import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { limitarUso, TETOS } from "../middleware/limiteUso.js";
import { acessoDoLaudo, type Acesso } from "../lib/acesso.js";
import { FotosIndisponiveis, gerarPDF, type LaudoCompleto } from "../services/pdf.js";
import { gerarDOCX } from "../services/docx.js";
import { validarParaExport, type LaudoValidavel } from "../lib/validacaoLaudo.js";
import { ERRO_PERICIAL_PLANO, tipoNoPlano } from "../lib/pericial.js";
import { AnexoIndisponivel } from "../lib/anexosPdf.js";
import { registrarEvento, type AcaoLaudo } from "../lib/eventos.js";
import { dadosParaRender, emissaoDe, planoParaRender, registrarEmissao } from "../lib/emissao.js";
import { RETENCAO_FOTOS_MESES, retencaoDe, type Retencao } from "../lib/retencao.js";
import {
  guardarArquivoEmitido,
  obterPdfEmitido,
  PdfIndisponivel,
  type LaudoParaPdf,
} from "../services/pdfEmitido.js";

/** Por que este laudo não pode ser emitido (ou revisado) agora. */
function motivoSemEmissao(a: Acesso): { erro: string; codigo: string } {
  if (a.fonte === "AVULSO" && a.revisarAte) {
    const data = a.revisarAte.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    return {
      erro: `O prazo de revisões deste laudo avulso terminou em ${data} (6 meses após a emissão). O PDF emitido continua disponível para download.`,
      codigo: "REVISAO_EXPIRADA",
    };
  }
  return {
    erro: "Este laudo aguarda liberação. Use um crédito avulso ou assine o Perito para emitir.",
    codigo: "LIBERACAO_NECESSARIA",
  };
}

function avisoFotosRemovidas(r: Retencao, consequencia: string): string {
  const data = new Date(r.fotosRemovidasEm).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return `As fotos originais deste laudo foram removidas em ${data}, ${RETENCAO_FOTOS_MESES} meses após a emissão. ${consequencia} O PDF emitido continua disponível para download.`;
}

export const pdfRouter = Router();
pdfRouter.use(comUsuario, limitarUso("pdf", TETOS.pdf));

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
          formacao: true,
          logoUrl: true,
          carimboUrl: true,
          empresaNome: true,
          empresaCnpj: true,
          empresaRegistro: true,
          corMarca: true,
          contatoTelefone: true,
          contatoEmail: true,
          contatoSite: true,
          contatoEndereco: true,
          emitirComoEmpresa: true,
        },
      },
    },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  const evento = (acao: AcaoLaudo, detalhe?: Record<string, unknown>) =>
    registrarEvento({ usuarioId: usuario.id, laudoId: laudo.id, numeroLaudo: laudo.numeroLaudo, tipo: laudo.tipo, plano: usuario.plano, acao, detalhe });
  const jaEmitido = EMITIDOS.has(laudo.status);
  const emissaoAtual = emissaoDe(laudo.conteudoGerado);
  // O que este laudo permite (docs/nova-oferta.md): assinatura, teste ou avulso.
  const acesso = acessoDoLaudo(usuario, laudo);

  // Laudo já emitido: o download entrega o arquivo guardado na emissão — os
  // mesmos bytes, sempre. Editar depois de emitir não altera o que circulou.
  if (jaEmitido && !parse.data.revisar) {
    try {
      const { pdf, numero, revisao } = await obterPdfEmitido(
        laudo as unknown as LaudoParaPdf,
        acesso.plano,
      );
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${numero}.pdf"`);
      res.setHeader("X-Laudo-Revisao", String(revisao));
      evento("pdf_baixado", { revisao });
      return res.send(pdf);
    } catch (err) {
      evento("falha_exportacao", { formato: "pdf", etapa: "download", erro: (err as Error)?.name ?? "Error" });
      if (err instanceof PdfIndisponivel) return res.status(err.temporario ? 503 : 410).json({ erro: err.message });
      if (err instanceof FotosIndisponiveis || err instanceof AnexoIndisponivel) return res.status(503).json({ erro: err.message });
      console.error("Erro ao servir PDF emitido:", err);
      return res.status(500).json({ erro: "Falha ao gerar o PDF" });
    }
  }

  // Laudo de teste: prévia com a marca "PRÉVIA". Não é emissão — nada é
  // congelado nem guardado, e o laudo continua rascunho.
  if (acesso.previa && !jaEmitido) {
    try {
      const pdf = await gerarPDF(laudo as unknown as LaudoCompleto, acesso.plano, { previa: true });
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${laudo.numeroLaudo || "laudo"}-PREVIA.pdf"`);
      res.setHeader("X-Laudo-Previa", "1");
      evento("previa_gerada", { kb: Math.round(pdf.length / 1024) });
      return res.send(pdf);
    } catch (err) {
      evento("falha_exportacao", { formato: "pdf", etapa: "previa", erro: (err as Error)?.name ?? "Error" });
      if (err instanceof FotosIndisponiveis || err instanceof AnexoIndisponivel) return res.status(503).json({ erro: err.message });
      console.error("Erro ao gerar prévia:", err);
      return res.status(500).json({ erro: "Falha ao gerar a prévia" });
    }
  }

  if (!acesso.emitir) {
    evento("aguardando_liberacao", { formato: "pdf", fonte: acesso.fonte, revisao: jaEmitido });
    return res.status(402).json(motivoSemEmissao(acesso));
  }

  // A revisão é renderizada das fotos originais; depois do prazo de guarda
  // elas não existem mais e a revisão sairia sem fotos.
  const retencao = retencaoDe(laudo.conteudoGerado);
  if (jaEmitido && retencao) {
    return res.status(409).json({
      erro: avisoFotosRemovidas(retencao, "Não é mais possível emitir revisão."),
    });
  }

  // Laudo Pericial é dos planos pagos: emitir (ou revisar) exige o plano. O
  // download do que já foi emitido, acima, continua liberado.
  if (!tipoNoPlano(laudo.tipo, acesso.plano)) {
    evento("fora_do_plano", { formato: "pdf" });
    return res.status(403).json({ erro: ERRO_PERICIAL_PLANO });
  }

  // Guard de consistência: nenhum PDF assinado sai internamente contraditório.
  // A revisão é uma NOVA emissão: valida como rascunho. ("Laudo emitido não é
  // revalidado" vale para o download do documento que já circulou — antes, a
  // revisão escapava da verificação inteira.)
  const problemas = validarParaExport(
    { ...(laudo as unknown as LaudoValidavel), status: jaEmitido ? "RASCUNHO" : laudo.status },
    { plano: acesso.plano },
  );
  if (problemas.length) {
    evento("exportacao_bloqueada", { formato: "pdf", revisao: jaEmitido, codigos: [...new Set(problemas.map((p) => p.codigo))], problemas: problemas.length });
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
      acesso.plano,
    );
    const conteudoGerado = {
      ...((laudo.conteudoGerado as object) ?? {}),
      emissao,
    };

    const inicio = Date.now();
    const pdf = await gerarPDF(
      { ...laudo, conteudoGerado } as unknown as LaudoCompleto,
      acesso.plano,
    );

    // Guarda o arquivo ANTES de marcar como emitido, para o registro já sair
    // com ele. Se o storage falhar, a emissão segue e o primeiro download
    // guarda (ver obterPdfEmitido).
    const arquivo = await guardarArquivoEmitido(laudo.id, emissao, pdf);
    if (arquivo) emissao.pdf = arquivo;

    await prisma.laudo.update({
      where: { id: laudo.id },
      // Prisma tipa Json como InputJsonValue; o objeto é serializável.
      data: {
        status: "GERADO",
        conteudoGerado: conteudoGerado as unknown as Prisma.InputJsonObject,
        // Início da janela de revisões do laudo avulso (lib/acesso.ts).
        ...(laudo.primeiraEmissaoEm ? {} : { primeiraEmissaoEm: new Date(emissao.emitidoEm) }),
      },
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${emissao.numeroExibido || "laudo"}.pdf"`,
    );
    res.setHeader("X-Laudo-Revisao", String(emissao.revisao));
    evento(jaEmitido ? "revisado" : "emitido", { revisao: emissao.revisao, layoutVersion: emissao.layoutVersion, kb: Math.round(pdf.length / 1024), segundos: Math.round((Date.now() - inicio) / 100) / 10 });
    res.send(pdf);
  } catch (err) {
    evento("falha_exportacao", { formato: "pdf", etapa: jaEmitido ? "revisao" : "emissao", erro: (err as Error)?.name ?? "Error" });
    if (err instanceof FotosIndisponiveis || err instanceof AnexoIndisponivel) return res.status(503).json({ erro: err.message });
    console.error("Erro ao gerar PDF:", err);
    res.status(500).json({ erro: "Falha ao gerar o PDF" });
  }
});

// POST /api/pdf/gerar-docx — exportação Word (Perito e laudo avulso)
pdfRouter.post("/gerar-docx", async (req, res) => {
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
          formacao: true,
          logoUrl: true,
          carimboUrl: true,
          empresaNome: true,
          empresaCnpj: true,
          empresaRegistro: true,
          corMarca: true,
          contatoTelefone: true,
          contatoEmail: true,
          contatoSite: true,
          contatoEndereco: true,
          emitirComoEmpresa: true,
        },
      },
    },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  const evento = (acao: AcaoLaudo, detalhe?: Record<string, unknown>) =>
    registrarEvento({ usuarioId: usuario.id, laudoId: laudo.id, numeroLaudo: laudo.numeroLaudo, tipo: laudo.tipo, plano: usuario.plano, acao, detalhe });

  const acesso = acessoDoLaudo(usuario, laudo);
  if (!acesso.docx) {
    return res.status(403).json({
      erro:
        acesso.fonte === "TESTE"
          ? "A exportação em DOCX fica disponível depois de desbloquear o laudo."
          : "A exportação em DOCX está disponível no Perito e no laudo avulso.",
      recurso: "exportacaoDOCX",
      plano: acesso.plano,
    });
  }

  // Mesma regra do PDF: laudo emitido exporta o snapshot congelado. O DOCX é
  // editável, mas não pode divergir do documento que saiu sob aquele número.
  const jaEmitido = EMITIDOS.has(laudo.status);
  const emissaoAtual = emissaoDe(laudo.conteudoGerado);

  // Sem as fotos originais o DOCX sairia sem elas, diferente do documento emitido.
  const retencao = retencaoDe(laudo.conteudoGerado);
  if (jaEmitido && retencao) {
    return res.status(410).json({
      erro: avisoFotosRemovidas(retencao, "O DOCX não pode mais ser gerado."),
    });
  }

  if (!jaEmitido) {
    const problemas = validarParaExport(laudo as unknown as LaudoValidavel, {
      plano: acesso.plano,
    });
    if (problemas.length) {
      evento("exportacao_bloqueada", { formato: "docx", codigos: [...new Set(problemas.map((p) => p.codigo))], problemas: problemas.length });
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
    const docx = await gerarDOCX(fonte, jaEmitido ? planoParaRender(laudo, acesso.plano) : acesso.plano);
    const numero = jaEmitido
      ? emissaoAtual?.numeroExibido || laudo.numeroLaudo
      : laudo.numeroLaudo;
    const nomeArquivo = `${numero || "laudo"}.docx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
    evento("docx_exportado", { emitido: jaEmitido });
    res.send(docx);
  } catch (err) {
    evento("falha_exportacao", { formato: "docx", erro: (err as Error)?.name ?? "Error" });
    console.error("Erro ao gerar DOCX:", err);
    res.status(500).json({ erro: "Falha ao gerar o DOCX" });
  }
});
