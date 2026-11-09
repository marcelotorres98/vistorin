import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { LIMITES } from "../lib/limites.js";

export const usuariosRouter = Router();

// GET /api/usuarios/me — dados do usuário atual + limites do plano
usuariosRouter.get("/me", comUsuario, (req, res) => {
  const usuario = req.usuario!;
  res.json({ ...usuario, limites: LIMITES[usuario.plano] });
});

const atualizarPerfilSchema = z.object({
  nome: z.string().min(1).optional(),
  crea: z.string().optional(),
  // Graduação de quem assina — o laudo a imprime (NBR 13752:2024).
  formacao: z.string().max(120).optional(),
  logoUrl: z.string().url().nullable().optional(),
  carimboUrl: z.string().url().nullable().optional(),
  // Emitente pessoa jurídica (Profissional+). O gate está abaixo: aceitar o
  // dado é inofensivo, emitir com ele é que exige plano.
  empresaNome: z.string().optional(),
  empresaCnpj: z.string().optional(),
  empresaRegistro: z.string().optional(),
  emitirComoEmpresa: z.boolean().optional(),
});

// PUT /api/usuarios/me — atualizar perfil (nome, CREA)
usuariosRouter.put("/me", comUsuario, async (req, res) => {
  const parse = atualizarPerfilSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  // Emitir em nome da empresa exige Profissional+. Os dados podem ser
  // preenchidos em qualquer plano — o que o plano libera é o uso no documento.
  const dados = { ...parse.data };
  if (dados.emitirComoEmpresa && !LIMITES[req.usuario!.plano].emissaoEmpresa) {
    return res.status(403).json({
      erro: "Emitir o laudo em nome da empresa está disponível a partir do plano Profissional.",
      recurso: "emissaoEmpresa",
      plano: req.usuario!.plano,
    });
  }

  const usuario = await prisma.usuario.update({
    where: { id: req.usuario!.id },
    data: dados,
  });

  res.json(usuario);
});
