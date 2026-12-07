import { prisma } from "../lib/prisma.js";
import { limiteRetencaoEventos } from "../lib/eventos.js";
import { emissaoDe } from "../lib/emissao.js";
import { fotosVencidas, type Retencao } from "../lib/retencao.js";
import { lerPdf, storageConfigurado } from "../lib/armazenamentoPdf.js";
import {
  apagarImagens,
  configCloudinary,
  idsReferenciados,
  listarImagensDoApp,
} from "../lib/cloudinaryAdmin.js";
import { obterPdfEmitido, ultimaFalhaDoStorage, type LaudoParaPdf } from "./pdfEmitido.js";

/**
 * Rotina diária de guarda (disparada pelo GitHub Actions, ver
 * .github/workflows/manutencao.yml):
 *
 *  1. Guarda o PDF de laudos emitidos que ainda não têm o arquivo (emitidos
 *     antes do storage, ou storage fora do ar na emissão).
 *  2. Fotos de laudos emitidos há mais de RETENCAO_FOTOS_MESES: confirma que o
 *     PDF está guardado e só então apaga as originais no Cloudinary.
 *  3. Fotos órfãs: imagens do app que nenhum laudo, perfil ou post cita mais
 *     (foto removida da anomalia, laudo excluído, upload abandonado).
 *
 * As etapas 2 e 3 apagam de verdade só com LIMPEZA_FOTOS_ATIVA=true. Sem isso,
 * rodam em simulação e só contam — para conferir os números antes de ligar.
 */

/** Por execução: renderizar PDF é pesado para a instância do Render. */
const MAX_PDFS_POR_EXECUCAO = 10;
/**
 * Carência antes de uma foto sem referência ser considerada órfã: o upload
 * acontece antes de o laudo ser salvo, e uma foto recém-enviada ainda não
 * aparece no banco.
 */
const CARENCIA_ORFAS_DIAS = 3;

export interface ResultadoManutencao {
  simulacao: boolean;
  pdfs: { pendentes: number; guardados: number; falharam: number };
  prazoDeGuarda: { laudosVencidos: number; laudosProcessados: number; imagens: number; semPdf: number };
  orfas: { imagensDoApp: number; orfas: number; apagadas: number; megabytes: number };
  /** Registro de ações dos laudos (lib/eventos.ts) além do prazo de retenção. */
  eventos: { apagados: number };
  avisos: string[];
}

let emExecucao = false;

export function limpezaAtiva(): boolean {
  return process.env.LIMPEZA_FOTOS_ATIVA === "true";
}

type LaudoLeve = {
  id: string;
  status: string;
  observacoes: unknown;
  conteudoGerado: unknown;
  respostasTemplate: unknown;
  imagemMapa: string | null;
};

function textoDoLaudo(l: LaudoLeve): string {
  return JSON.stringify([l.observacoes, l.conteudoGerado, l.respostasTemplate, l.imagemMapa]);
}

async function carregarLaudoParaPdf(id: string) {
  return prisma.laudo.findUnique({
    where: { id },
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
          plano: true,
        },
      },
    },
  });
}

/** Garante o PDF guardado e LEGÍVEL. Só com isso as fotos podem ir embora. */
async function garantirPdfGuardado(id: string): Promise<boolean> {
  let laudo = await carregarLaudoParaPdf(id);
  if (!laudo) return false;
  if (!emissaoDe(laudo.conteudoGerado)?.pdf) {
    await obterPdfEmitido(laudo as unknown as LaudoParaPdf, laudo.usuario.plano);
    laudo = await carregarLaudoParaPdf(id);
  }
  const pdf = laudo && emissaoDe(laudo.conteudoGerado)?.pdf;
  if (!pdf) return false;
  const bytes = await lerPdf(pdf.caminho);
  return bytes !== null && bytes.length === pdf.bytes;
}

async function registrarRetencao(id: string, emitidoEm: string, r: Retencao): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "Laudo"
       SET "conteudoGerado" = jsonb_set("conteudoGerado", '{retencao}', ${JSON.stringify(r)}::jsonb, true)
     WHERE id = ${id}
       AND "conteudoGerado"->'emissao'->>'emitidoEm' = ${emitidoEm}`;
}

export async function executarManutencao(opcoes: { simular?: boolean } = {}): Promise<ResultadoManutencao> {
  if (emExecucao) throw new Error("A manutenção já está em execução.");
  emExecucao = true;
  try {
    return await executar(opcoes.simular === true || !limpezaAtiva());
  } finally {
    emExecucao = false;
  }
}

async function executar(simulacao: boolean): Promise<ResultadoManutencao> {
  const r: ResultadoManutencao = {
    simulacao,
    pdfs: { pendentes: 0, guardados: 0, falharam: 0 },
    prazoDeGuarda: { laudosVencidos: 0, laudosProcessados: 0, imagens: 0, semPdf: 0 },
    orfas: { imagensDoApp: 0, orfas: 0, apagadas: 0, megabytes: 0 },
    eventos: { apagados: 0 },
    avisos: [],
  };

  // Registro de ações: só os últimos 12 meses (lib/eventos.ts).
  if (!simulacao) {
    try {
      const { count } = await prisma.eventoLaudo.deleteMany({ where: { criadoEm: { lt: limiteRetencaoEventos() } } });
      r.eventos.apagados = count;
    } catch (err) {
      r.avisos.push(`Falha ao limpar o registro de ações: ${(err as Error).message.slice(0, 200)}`);
    }
  }

  const laudos: LaudoLeve[] = await prisma.laudo.findMany({
    select: { id: true, status: true, observacoes: true, conteudoGerado: true, respostasTemplate: true, imagemMapa: true },
  });
  const emitidos = laudos.filter((l) => l.status !== "RASCUNHO" && emissaoDe(l.conteudoGerado));

  // ── 1. PDFs ainda não guardados ─────────────────────────────────────────
  if (!storageConfigurado()) {
    r.avisos.push("Storage de PDFs não configurado: nada é guardado e nenhuma foto é apagada pelo prazo.");
  } else {
    const pendentes = emitidos
      .filter((l) => !emissaoDe(l.conteudoGerado)!.pdf)
      // Mais antigos primeiro: são os que chegam antes ao fim do prazo.
      .sort((a, b) =>
        emissaoDe(a.conteudoGerado)!.emitidoEm.localeCompare(emissaoDe(b.conteudoGerado)!.emitidoEm),
      );
    r.pdfs.pendentes = pendentes.length;
    for (const l of pendentes.slice(0, MAX_PDFS_POR_EXECUCAO)) {
      try {
        const laudo = await carregarLaudoParaPdf(l.id);
        if (!laudo) continue;
        await obterPdfEmitido(laudo as unknown as LaudoParaPdf, laudo.usuario.plano);
        const depois = await carregarLaudoParaPdf(l.id);
        if (depois && emissaoDe(depois.conteudoGerado)?.pdf) r.pdfs.guardados++;
        else r.pdfs.falharam++;
      } catch (err) {
        r.pdfs.falharam++;
        r.avisos.push(`Falha ao gerar PDF: ${(err as Error).message.slice(0, 200)}`);
        console.error(`[manutencao] falha ao guardar o PDF do laudo ${l.id}:`, err);
      }
    }
    const falha = ultimaFalhaDoStorage();
    if (r.pdfs.falharam && falha) r.avisos.push(`Storage: ${falha}`);
  }

  const cloudinary = configCloudinary();
  if (!cloudinary) {
    r.avisos.push("CLOUDINARY_URL não configurada: nenhuma foto é apagada.");
    return r;
  }

  // Tudo o que pode citar uma imagem do app. Busca por substring, de
  // propósito: na dúvida, a foto fica.
  const [usuarios, posts] = await Promise.all([
    prisma.usuario.findMany({ select: { logoUrl: true, carimboUrl: true } }),
    prisma.postBlog.findMany({ select: { conteudoMarkdown: true } }),
  ]);
  const textoPerfis = JSON.stringify(usuarios) + JSON.stringify(posts);
  const textos = new Map(laudos.map((l) => [l.id, textoDoLaudo(l)]));

  // ── 2. Prazo de guarda das fotos ────────────────────────────────────────
  const vencidos = emitidos.filter((l) => fotosVencidas(l.conteudoGerado));
  r.prazoDeGuarda.laudosVencidos = vencidos.length;
  if (vencidos.length && !storageConfigurado()) {
    r.avisos.push(`${vencidos.length} laudo(s) com prazo vencido aguardando o storage de PDFs.`);
  } else {
    for (const l of vencidos) {
      try {
        if (!(await garantirPdfGuardado(l.id))) {
          r.prazoDeGuarda.semPdf++;
          continue;
        }
        const proprias = idsReferenciados(textos.get(l.id)!, cloudinary.cloud);
        const outros = [...textos].filter(([id]) => id !== l.id).map(([, t]) => t).join("\n") + textoPerfis;
        const apagar = [...proprias].filter((id) => !outros.includes(id));
        r.prazoDeGuarda.imagens += apagar.length;
        if (simulacao) continue;

        const apagadas = apagar.length ? await apagarImagens(cloudinary, apagar) : 0;
        if (apagadas < apagar.length) {
          r.avisos.push(`Laudo ${l.id}: ${apagar.length - apagadas} imagem(ns) não confirmada(s) pelo Cloudinary.`);
          continue; // não marca: tenta de novo amanhã
        }
        await registrarRetencao(l.id, emissaoDe(l.conteudoGerado)!.emitidoEm, {
          fotosRemovidasEm: new Date().toISOString(),
          imagensApagadas: apagadas,
        });
        r.prazoDeGuarda.laudosProcessados++;
      } catch (err) {
        r.avisos.push(`Laudo ${l.id}: falha no prazo de guarda (${(err as Error).message.slice(0, 120)}).`);
        console.error(`[manutencao] prazo de guarda, laudo ${l.id}:`, err);
      }
    }
  }

  // ── 3. Fotos órfãs ──────────────────────────────────────────────────────
  const imagens = await listarImagensDoApp(cloudinary);
  r.orfas.imagensDoApp = imagens.length;
  if (!laudos.length && imagens.length) {
    // Banco vazio com imagens na conta = algo errado na leitura. Não apaga nada.
    r.avisos.push("Nenhum laudo lido do banco: limpeza de órfãs cancelada por segurança.");
    return r;
  }
  const tudo = [...textos.values()].join("\n") + textoPerfis;
  const limite = Date.now() - CARENCIA_ORFAS_DIAS * 24 * 60 * 60 * 1000;
  const orfas = imagens.filter((i) => i.criadaEm.getTime() < limite && !tudo.includes(i.publicId));
  r.orfas.orfas = orfas.length;
  r.orfas.megabytes = Math.round((orfas.reduce((s, i) => s + i.bytes, 0) / 1024 / 1024) * 10) / 10;
  if (!simulacao && orfas.length) {
    r.orfas.apagadas = await apagarImagens(cloudinary, orfas.map((i) => i.publicId));
  }

  return r;
}
