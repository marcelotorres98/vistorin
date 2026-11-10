import { createHash } from "node:crypto";
import type { Plano } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import {
  dadosParaRender,
  emissaoDe,
  planoParaRender,
  type Emissao,
  type PdfGuardado,
} from "../lib/emissao.js";
import { retencaoDe } from "../lib/retencao.js";
import { guardarPdf, lerPdf, storageConfigurado } from "../lib/armazenamentoPdf.js";
import { gerarPDF, type LaudoCompleto } from "./pdf.js";

/**
 * O arquivo do laudo emitido: guardado uma vez, entregue sempre igual.
 *
 * Guardar o PDF é o que permite apagar as fotos originais depois do prazo de
 * guarda (lib/retencao.ts) sem que o documento perca as fotos — antes, cada
 * download renderizava de novo a partir das URLs do Cloudinary.
 */

/** Falta o arquivo e não dá mais para renderizar (fotos já apagadas). */
export class PdfIndisponivel extends Error {
  /** true: o arquivo existe, mas o storage falhou agora — vale tentar de novo. */
  constructor(message: string, public temporario = false) {
    super(message);
  }
}

export function caminhoDoPdf(laudoId: string, e: Pick<Emissao, "revisao" | "emitidoEm">): string {
  // `emitidoEm` no nome: uma emissão que falhou no meio e foi refeita com o
  // mesmo número de revisão nunca reaproveita o arquivo da tentativa anterior.
  return `${laudoId}/R${e.revisao}-${Date.parse(e.emitidoEm)}.pdf`;
}

function sha256(b: Buffer): string {
  return createHash("sha256").update(b).digest("hex");
}

/**
 * Última falha do storage, para a rotina diária mostrar o motivo na resposta
 * (as mensagens da API do Supabase não contêm a chave).
 */
let ultimaFalhaStorage: string | null = null;
export function ultimaFalhaDoStorage(): string | null {
  return ultimaFalhaStorage;
}

/**
 * Guarda o arquivo da emissão. Não lança: falha de storage não pode impedir o
 * perito de emitir — o download (ou a rotina diária) guarda depois.
 */
export async function guardarArquivoEmitido(
  laudoId: string,
  e: Pick<Emissao, "revisao" | "emitidoEm">,
  pdf: Buffer,
): Promise<PdfGuardado | null> {
  if (!storageConfigurado()) return null;
  try {
    const caminho = caminhoDoPdf(laudoId, e);
    await guardarPdf(caminho, pdf);
    return { caminho, bytes: pdf.length, sha256: sha256(pdf), guardadoEm: new Date().toISOString() };
  } catch (err) {
    ultimaFalhaStorage = (err as Error).message.slice(0, 300);
    console.error(`[pdf-emitido] falha ao guardar o PDF do laudo ${laudoId}:`, err);
    return null;
  }
}

/**
 * Grava `emissao.pdf` sem reescrever o resto do JSON (o perito pode estar
 * salvando outra parte do laudo no mesmo instante). Só grava se a emissão
 * ainda for a mesma — se uma revisão saiu nesse meio-tempo, não mexe.
 */
async function registrarArquivo(laudoId: string, e: Emissao, meta: PdfGuardado): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "Laudo"
       SET "conteudoGerado" = jsonb_set("conteudoGerado", '{emissao,pdf}', ${JSON.stringify(meta)}::jsonb, true)
     WHERE id = ${laudoId}
       AND "conteudoGerado"->'emissao'->>'emitidoEm' = ${e.emitidoEm}`;
}

/** Laudo com o perfil do signatário — o mesmo `include` da rota de PDF. */
export type LaudoParaPdf = Record<string, unknown> & {
  id: string;
  numeroLaudo: string | null;
  conteudoGerado: unknown;
};

export interface ArquivoEmitido {
  pdf: Buffer;
  numero: string;
  revisao: number;
  /** De onde veio: o arquivo guardado ou uma renderização do snapshot. */
  origem: "guardado" | "renderizado";
}

/**
 * Entrega o PDF de um laudo já emitido.
 *  1. Arquivo guardado → devolve os bytes.
 *  2. Sem arquivo → renderiza do snapshot e guarda (laudos emitidos antes do
 *     storage, ou storage fora do ar na emissão). Daí em diante, fica fixo.
 *  3. Sem arquivo e sem fotos (prazo de guarda vencido) → PdfIndisponivel.
 *     Não acontece no fluxo normal: a rotina só apaga fotos depois de
 *     confirmar o arquivo guardado.
 */
export async function obterPdfEmitido(laudo: LaudoParaPdf, planoAtual: Plano): Promise<ArquivoEmitido> {
  const e = emissaoDe(laudo.conteudoGerado);
  const numero = e?.numeroExibido || laudo.numeroLaudo || "laudo";
  const revisao = e?.revisao ?? 1;

  let leituraFalhou = false;
  if (e?.pdf && storageConfigurado()) {
    try {
      const guardado = await lerPdf(e.pdf.caminho);
      if (guardado) {
        if (sha256(guardado) !== e.pdf.sha256) {
          // Não deveria acontecer (o caminho é único por emissão). Entrega
          // assim mesmo — é o arquivo que existe — e deixa rastro.
          console.error(`[pdf-emitido] sha256 divergente no laudo ${laudo.id} (${e.pdf.caminho})`);
        }
        return { pdf: guardado, numero, revisao, origem: "guardado" };
      }
      console.error(`[pdf-emitido] arquivo registrado e ausente: laudo ${laudo.id} (${e.pdf.caminho})`);
    } catch (err) {
      leituraFalhou = true;
      console.error(`[pdf-emitido] falha ao ler o PDF guardado do laudo ${laudo.id}:`, err);
    }
  }

  if (retencaoDe(laudo.conteudoGerado)) {
    if (leituraFalhou) {
      throw new PdfIndisponivel("Não foi possível ler o arquivo do laudo agora. Tente novamente em alguns minutos.", true);
    }
    throw new PdfIndisponivel(
      "O arquivo deste laudo não está disponível. Fale com o suporte: contato@vistorin.com.br.",
    );
  }

  const congelado = dadosParaRender(laudo, true) as unknown as LaudoCompleto;
  const pdf = await gerarPDF(congelado, planoParaRender(laudo, planoAtual));

  // Só guarda quando ainda não há arquivo registrado. Se há e a leitura falhou
  // (storage instável), regravar substituiria o original por uma renderização
  // nova — exatamente o que guardar o arquivo existe para impedir.
  if (e && !e.pdf) {
    const meta = await guardarArquivoEmitido(laudo.id, e, pdf);
    if (meta) {
      await registrarArquivo(laudo.id, e, meta).catch((err) =>
        console.error(`[pdf-emitido] falha ao registrar o arquivo do laudo ${laudo.id}:`, err),
      );
    }
  }
  return { pdf, numero, revisao, origem: "renderizado" };
}
