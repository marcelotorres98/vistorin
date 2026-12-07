import { Router } from "express";
import { z } from "zod";
import { Prisma, TipoLaudo } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { ERRO_PERICIAL_PLANO, tipoNoPlano } from "../lib/pericial.js";
import { comUsuario } from "../middleware/auth.js";
import { temCotaDeLaudos } from "../middleware/plano.js";
import { CRITICIDADES, prazoRecomendado } from "../lib/criticidade.js";
import { constatacoesDocumentais } from "../lib/constatacoesDocumentais.js";
import { limitacoesPadrao } from "../lib/limitacoes.js";
import { mesclarConteudoGerado } from "../lib/conteudoGerado.js";
import { emissaoDe, hashSnapshot, LAYOUT_VERSION, montarSnapshot } from "../lib/emissao.js";
import { fotosGuardadasAte, retencaoDe } from "../lib/retencao.js";
import { NATUREZAS, ORIGENS } from "../lib/classificacao.js";
import { apagarPdfsDoLaudo, storageConfigurado } from "../lib/armazenamentoPdf.js";
import { apagarImagens, configCloudinary, idsReferenciados } from "../lib/cloudinaryAdmin.js";
import { registrarEvento } from "../lib/eventos.js";

/**
 * Laudo excluído: apaga o PDF guardado e as fotos que só ele usava.
 *
 * Roda depois de responder — a exclusão no banco já valeu, e uma falha aqui
 * não deve aparecer para o perito como "não foi possível excluir". O que
 * escapar (Cloudinary fora do ar) é pego pela limpeza de órfãs da rotina diária.
 */
async function apagarArquivosDoLaudo(
  usuarioId: string,
  laudoId: string,
  textoDoLaudo: string,
): Promise<void> {
  if (storageConfigurado()) {
    await apagarPdfsDoLaudo(laudoId).catch((err) =>
      console.error(`[exclusao] falha ao apagar PDFs do laudo ${laudoId}:`, err),
    );
  }

  const cloudinary = configCloudinary();
  if (!cloudinary) return;
  const proprias = idsReferenciados(textoDoLaudo, cloudinary.cloud);
  if (!proprias.size) return;

  // A mesma foto pode estar em outro laudo do perito ou ser a logo/carimbo:
  // essas ficam. Substring, de propósito — na dúvida, a foto fica.
  const [outros, perfil] = await Promise.all([
    prisma.laudo.findMany({
      where: { usuarioId },
      select: { observacoes: true, conteudoGerado: true, respostasTemplate: true },
    }),
    prisma.usuario.findUnique({ where: { id: usuarioId }, select: { logoUrl: true, carimboUrl: true } }),
  ]);
  const resto = JSON.stringify(outros) + JSON.stringify(perfil);
  const apagar = [...proprias].filter((id) => !resto.includes(id));
  if (!apagar.length) return;
  await apagarImagens(cloudinary, apagar).catch((err) =>
    console.error(`[exclusao] falha ao apagar fotos do laudo ${laudoId}:`, err),
  );
}

export const laudosRouter = Router();
laudosRouter.use(comUsuario);

// Prefixo do número do laudo por tipo (ex.: LC-2025-001)
const PREFIXO: Record<TipoLaudo, string> = {
  LAUDO_CONSTATACAO: "LC",
  VISTORIA_CAUTELAR: "VC",
  INSPECAO_PREDIAL: "IP",
  ENTREGA_IMOVEL: "EI",
  VISTORIA_LOCACAO: "VL",
  ENTREGA_OBRA: "EO",
  RELATORIO_FOTOGRAFICO: "RF",
  LAUDO_PATOLOGIAS: "LP",
  LAUDO_PERICIAL: "PE",
};

async function gerarNumeroLaudo(usuarioId: string, tipo: TipoLaudo): Promise<string> {
  const ano = new Date().getFullYear();
  const inicioAno = new Date(ano, 0, 1);
  const total = await prisma.laudo.count({
    where: { usuarioId, criadoEm: { gte: inicioAno } },
  });
  const seq = String(total + 1).padStart(3, "0");
  return `${PREFIXO[tipo]}-${ano}-${seq}`;
}

const dadosGeraisSchema = z.object({
  cliente: z.string().min(1, "Cliente é obrigatório"),
  cpfCnpj: z.string().optional(),
  endereco: z.string().min(1, "Endereço é obrigatório"),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  imagemMapa: z.string().optional(),
  dataVistoria: z.coerce.date(),
  // Dados profissionais — persistidos no perfil do usuário
  crea: z.string().optional(),
  nomeEngenheiro: z.string().optional(),
});

const criarLaudoSchema = dadosGeraisSchema.extend({
  tipo: z.nativeEnum(TipoLaudo),
  respostasTemplate: z.record(z.string(), z.any()).optional(),
});

/**
 * Schema das anomalias persistidas no JSON.
 *
 * Permissivo nos campos (laudos antigos não têm os novos), estrito nos tipos e
 * no enum de criticidade — sem isso um bug de frontend grava anomalia
 * malformada em silêncio e a descoberta acontece no PDF do cliente.
 * `passthrough` preserva campos que ainda não modelamos, em vez de descartá-los.
 */
const observacaoSchema = z
  .object({
    id: z.string().min(1),
    /** Título escrito pelo perito — nunca gerado por IA. */
    titulo: z.string().optional(),
    texto: z.string(),
    textoEnriquecido: z.string().optional(),
    diagnostico: z.string().optional(),
    causa: z.string().optional(),
    recomendacao: z.string().optional(),
    // Aceita a escala anterior na escrita: rascunho gravado antes da correção
    // continua salvável. O formulário só oferece a escala vigente.
    criticidade: z.enum([...CRITICIDADES, "baixa", "media", "alta", "critica"]).optional(),
    criticidadeOrigem: z.enum(["ia", "perito"]).optional(),
    /** Rótulo congelado na emissão — escrito pelo backend. */
    criticidadeLabel: z.string().optional(),
    escalaVersao: z.number().optional(),
    // Prazo definido pelo perito; sobrepõe a tabela por criticidade.
    prazoIntervencao: z.string().optional(),
    // Classificação quanto à origem e à natureza (lib/classificacao.ts).
    origem: z.enum(ORIGENS).optional(),
    natureza: z.enum(NATUREZAS).optional(),
    // referenciaNBR: mantido no schema para não invalidar laudos gravados
    // antes da remoção; não é mais coletado nem impresso.
    referenciaNBR: z.string().optional(),
    /** Laudo pericial: item que é anexo fotográfico, não ocorrência. */
    papel: z.enum(["anexo"]).optional(),
    /** Anexo com documento em PDF (rota /api/anexos; lib/anexosPdf.ts). */
    documento: z
      .object({ caminho: z.string().max(200), nome: z.string().max(200), bytes: z.number(), paginas: z.number() })
      .optional(),
    imagemUrl: z.string().optional(),
    /** Data e hora da foto principal (EXIF ou informada). */
    dataFoto: z.string().max(25).optional(),
    legenda: z.string().optional(),
    /** Fotos adicionais além da principal. */
    imagens: z
      .array(z.object({ url: z.string(), legenda: z.string().optional(), data: z.string().max(25).optional() }))
      .optional(),
    // Campos estruturados de entrada (Fase 2.3)
    ambiente: z.string().optional(),
    sistema: z.string().optional(),
    extensao: z.string().optional(),
    // Saída estruturada e metadados da geração (Fase 2.1/2.4)
    normasAplicaveis: z.array(z.string()).optional(),
    informacoesFaltantes: z.array(z.string()).optional(),
    aiModelUsed: z.string().optional(),
    aiPromptVersion: z.string().optional(),
    qualidadeDegradada: z.boolean().optional(),
  })
  .passthrough();

const atualizarLaudoSchema = z.object({
  cliente: z.string().min(1).optional(),
  cpfCnpj: z.string().optional(),
  endereco: z.string().min(1).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  imagemMapa: z.string().optional(),
  dataVistoria: z.coerce.date().optional(),
  crea: z.string().optional(),
  nomeEngenheiro: z.string().optional(),
  respostasTemplate: z.record(z.string(), z.any()).optional(),
  observacoes: z.array(observacaoSchema).optional(),
  conteudoGerado: z.record(z.string(), z.any()).optional(),
  status: z.enum(["RASCUNHO", "GERADO", "FINALIZADO"]).optional(),
});

// Sincroniza nome/CREA no perfil para pré-preencher próximos laudos
async function sincronizarPerfil(
  usuarioId: string,
  dados: { crea?: string; nomeEngenheiro?: string },
) {
  const data: Prisma.UsuarioUpdateInput = {};
  if (dados.crea) data.crea = dados.crea;
  if (dados.nomeEngenheiro) data.nome = dados.nomeEngenheiro;
  if (Object.keys(data).length) {
    await prisma.usuario.update({ where: { id: usuarioId }, data });
  }
}

// POST /api/laudos — cria rascunho (Etapa 1 + Etapa 2)
laudosRouter.post("/", async (req, res) => {
  const parse = criarLaudoSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const usuario = req.usuario!;
  if (!temCotaDeLaudos(usuario)) {
    return res.status(403).json({ erro: "Limite de laudos do mês atingido", plano: usuario.plano });
  }
  if (!tipoNoPlano(parse.data.tipo, usuario.plano)) {
    return res.status(403).json({ erro: ERRO_PERICIAL_PLANO, plano: usuario.plano });
  }

  const { tipo, crea, nomeEngenheiro, respostasTemplate, ...dados } = parse.data;
  await sincronizarPerfil(usuario.id, { crea, nomeEngenheiro });

  const numeroLaudo = await gerarNumeroLaudo(usuario.id, tipo);
  const mesAtual = new Date().toISOString().slice(0, 7);

  const [laudo] = await prisma.$transaction([
    prisma.laudo.create({
      data: {
        usuarioId: usuario.id,
        tipo,
        numeroLaudo,
        cliente: dados.cliente,
        cpfCnpj: dados.cpfCnpj,
        endereco: dados.endereco,
        latitude: dados.latitude,
        longitude: dados.longitude,
        imagemMapa: dados.imagemMapa,
        dataVistoria: dados.dataVistoria,
        respostasTemplate: respostasTemplate ?? Prisma.JsonNull,
      },
    }),
    prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        laudosMes: usuario.mesReferencia === mesAtual ? { increment: 1 } : 1,
        mesReferencia: mesAtual,
      },
    }),
  ]);

  registrarEvento({ usuarioId: usuario.id, laudoId: laudo.id, numeroLaudo, tipo, plano: usuario.plano, acao: "criado" });
  res.status(201).json(laudo);
});

// GET /api/laudos — lista os laudos do usuário
laudosRouter.get("/", async (req, res) => {
  const laudos = await prisma.laudo.findMany({
    where: { usuarioId: req.usuario!.id },
    orderBy: { atualizadoEm: "desc" },
  });
  res.json(laudos);
});

// GET /api/laudos/:id
laudosRouter.get("/:id", async (req, res) => {
  const laudo = await prisma.laudo.findFirst({
    where: { id: req.params.id, usuarioId: req.usuario!.id },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  /**
   * Laudo emitido serve o snapshot congelado, não os dados vivos. Sem dizer
   * isso na tela, o perito edita, baixa de novo e recebe o documento antigo
   * sem entender por quê. `divergeDoAtual` compara o hash do snapshot com o
   * dos dados de agora.
   */
  const e = emissaoDe(laudo.conteudoGerado);
  const emitido = e
    ? {
        revisao: e.revisao,
        emitidoEm: e.emitidoEm,
        numeroExibido: e.numeroExibido,
        divergeDoAtual:
          e.hash !== hashSnapshot(montarSnapshot(laudo as unknown as Record<string, unknown>)),
        // Prazo de guarda das fotos originais (lib/retencao.ts).
        fotosGuardadasAte: fotosGuardadasAte(laudo.conteudoGerado)?.toISOString() ?? null,
        fotosRemovidasEm: retencaoDe(laudo.conteudoGerado)?.fotosRemovidasEm ?? null,
      }
    : null;

  res.json({ ...laudo, emitido });
});

/**
 * GET /api/laudos/:id/encerramento — dados das seções de encerramento.
 *
 * As constatações documentais e o texto padrão de limitações são derivados de
 * regras que vivem no backend. O frontend precisa exibi-las para o perito
 * remover/editar, e replicar as regras lá criaria uma segunda fonte de verdade
 * que sairia de sincronia.
 */
laudosRouter.get("/:id/encerramento", async (req, res) => {
  const laudo = await prisma.laudo.findFirst({
    where: { id: req.params.id, usuarioId: req.usuario!.id },
  });
  if (!laudo) return res.status(404).json({ erro: "Laudo não encontrado" });

  const gerado = (laudo.conteudoGerado ?? {}) as {
    constatacoesRemovidas?: string[];
    limitacoes?: string;
    artRrt?: string;
  };
  const removidas = gerado.constatacoesRemovidas ?? [];
  const respostas = laudo.respostasTemplate as Record<string, unknown> | null;

  // Lista completa (sem filtrar) + flag, para o perito poder restaurar.
  const todas = constatacoesDocumentais(respostas);

  res.json({
    constatacoes: todas.map((c) => ({ ...c, removida: removidas.includes(c.id) })),
    // Padrão do tipo e do que foi informado (métodos, clima), na versão em que
    // o laudo foi ou será emitido — o mesmo que o PDF imprime.
    limitacoesPadrao: limitacoesPadrao(
      laudo.tipo,
      respostas,
      emissaoDe(laudo.conteudoGerado)?.layoutVersion ?? LAYOUT_VERSION,
    ),
    limitacoes: gerado.limitacoes ?? "",
    artRrt: gerado.artRrt ?? "",
    // Prazos default por criticidade, para o campo por anomalia mostrar de onde
    // vem o valor que ele sobrescreve.
    prazosPadrao: Object.fromEntries(CRITICIDADES.map((c) => [c, prazoRecomendado(c)])),
  });
});

// PUT /api/laudos/:id — persiste alterações de etapa
laudosRouter.put("/:id", async (req, res) => {
  const parse = atualizarLaudoSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const existente = await prisma.laudo.findFirst({
    where: { id: req.params.id, usuarioId: req.usuario!.id },
    select: { id: true, conteudoGerado: true },
  });
  if (!existente) return res.status(404).json({ erro: "Laudo não encontrado" });

  const { crea, nomeEngenheiro, respostasTemplate, observacoes, conteudoGerado, ...resto } =
    parse.data;
  await sincronizarPerfil(req.usuario!.id, { crea, nomeEngenheiro });

  const laudo = await prisma.laudo.update({
    where: { id: req.params.id },
    data: {
      ...resto,
      ...(respostasTemplate !== undefined ? { respostasTemplate } : {}),
      ...(observacoes !== undefined
        ? { observacoes: observacoes as unknown as Prisma.InputJsonValue }
        : {}),
      ...(conteudoGerado !== undefined
        ? {
            conteudoGerado: mesclarConteudoGerado(
              existente.conteudoGerado,
              conteudoGerado,
            ) as unknown as Prisma.InputJsonValue,
          }
        : {}),
    },
  });

  res.json(laudo);
});

// DELETE /api/laudos/:id
laudosRouter.delete("/:id", async (req, res) => {
  const existente = await prisma.laudo.findFirst({
    where: { id: req.params.id, usuarioId: req.usuario!.id },
    select: { id: true, observacoes: true, conteudoGerado: true, respostasTemplate: true, numeroLaudo: true, tipo: true, status: true, criadoEm: true },
  });
  if (!existente) return res.status(404).json({ erro: "Laudo não encontrado" });

  await prisma.laudo.delete({ where: { id: req.params.id } });
  res.status(204).send();
  registrarEvento({
    usuarioId: req.usuario!.id,
    laudoId: existente.id,
    numeroLaudo: existente.numeroLaudo,
    tipo: existente.tipo,
    plano: req.usuario!.plano,
    acao: "excluido",
    detalhe: { status: existente.status, criadoEm: existente.criadoEm.toISOString() },
  });

  const texto = JSON.stringify([existente.observacoes, existente.conteudoGerado, existente.respostasTemplate]);
  apagarArquivosDoLaudo(req.usuario!.id, existente.id, texto).catch((err) =>
    console.error(`[exclusao] laudo ${existente.id}:`, err),
  );
});
