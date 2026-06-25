import { Router } from "express";
import { z } from "zod";
import { Prisma, TipoLaudo } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { temCotaDeLaudos } from "../middleware/plano.js";

export const laudosRouter = Router();
laudosRouter.use(comUsuario);

// Prefixo do número do laudo por tipo (ex.: LC-2025-001)
const PREFIXO: Record<TipoLaudo, string> = {
  LAUDO_CONSTATACAO: "LC",
  VISTORIA_CAUTELAR: "VC",
  INSPECAO_PREDIAL: "IP",
  ENTREGA_IMOVEL: "EI",
  RELATORIO_FOTOGRAFICO: "RF",
  LAUDO_PATOLOGIAS: "LP",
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
  respostasTemplate: z.record(z.any()).optional(),
});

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
  respostasTemplate: z.record(z.any()).optional(),
  observacoes: z.array(z.any()).optional(),
  conteudoGerado: z.record(z.any()).optional(),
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
  res.json(laudo);
});

// PUT /api/laudos/:id — persiste alterações de etapa
laudosRouter.put("/:id", async (req, res) => {
  const parse = atualizarLaudoSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  const existente = await prisma.laudo.findFirst({
    where: { id: req.params.id, usuarioId: req.usuario!.id },
    select: { id: true },
  });
  if (!existente) return res.status(404).json({ erro: "Laudo não encontrado" });

  const { crea, nomeEngenheiro, respostasTemplate, observacoes, ...resto } = parse.data;
  await sincronizarPerfil(req.usuario!.id, { crea, nomeEngenheiro });

  const laudo = await prisma.laudo.update({
    where: { id: req.params.id },
    data: {
      ...resto,
      ...(respostasTemplate !== undefined ? { respostasTemplate } : {}),
      ...(observacoes !== undefined ? { observacoes } : {}),
    },
  });

  res.json(laudo);
});

// DELETE /api/laudos/:id
laudosRouter.delete("/:id", async (req, res) => {
  const existente = await prisma.laudo.findFirst({
    where: { id: req.params.id, usuarioId: req.usuario!.id },
    select: { id: true },
  });
  if (!existente) return res.status(404).json({ erro: "Laudo não encontrado" });

  await prisma.laudo.delete({ where: { id: req.params.id } });
  res.status(204).send();
});
