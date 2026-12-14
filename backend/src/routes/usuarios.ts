import { Router } from "express";
import { z } from "zod";
import { urlImagemSchema } from "../lib/urlsImagem.js";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import { LIMITES } from "../lib/limites.js";
import { corValida } from "../lib/identidade.js";
import { liberacaoParaNovoLaudo, planoPago, planoParaNovoLaudo } from "../lib/acesso.js";
import { resumoCreditos } from "../lib/creditos.js";
import { ofertasDisponiveis } from "../lib/oferta.js";

export const usuariosRouter = Router();

// GET /api/usuarios/me — dados do usuário atual + limites do plano + oferta
usuariosRouter.get("/me", comUsuario, async (req, res) => {
  const usuario = req.usuario!;
  const creditos = await resumoCreditos(usuario.id);
  const novoLaudo = liberacaoParaNovoLaudo(usuario, creditos.disponiveis);
  res.json({
    ...usuario,
    limites: LIMITES[usuario.plano],
    // Oferta de 12/2026 (docs/nova-oferta.md): o que a conta tem e pode comprar.
    oferta: {
      assinante: Boolean(planoPago(usuario)),
      fundador: usuario.fundador,
      creditos: {
        disponiveis: creditos.disponiveis,
        proximoVencimento: creditos.proximoVencimento?.toISOString() ?? null,
      },
      testeDisponivel: !planoPago(usuario) && !usuario.testeUsadoEm,
      /** Como nasce o próximo laudo; null = precisa comprar ou assinar. */
      novoLaudo,
      /** Recursos que valem na criação do próximo laudo. */
      planoNovoLaudo: planoParaNovoLaudo(novoLaudo, usuario),
      disponiveis: ofertasDisponiveis(usuario.fundador),
    },
  });
});

const atualizarPerfilSchema = z.object({
  nome: z.string().min(1).optional(),
  crea: z.string().optional(),
  // Graduação de quem assina — o laudo a imprime (NBR 13752:2024).
  formacao: z.string().max(120).optional(),
  logoUrl: urlImagemSchema.nullable().optional(),
  carimboUrl: urlImagemSchema.nullable().optional(),
  // Emitente pessoa jurídica (Profissional+). O gate está abaixo: aceitar o
  // dado é inofensivo, emitir com ele é que exige plano.
  empresaNome: z.string().optional(),
  empresaCnpj: z.string().optional(),
  empresaRegistro: z.string().optional(),
  emitirComoEmpresa: z.boolean().optional(),
  // Identidade do PDF (Profissional+). Cor clara demais deixaria ilegível o
  // texto branco das faixas de título: recusada aqui.
  corMarca: z
    .string()
    .refine(corValida, "Escolha uma cor mais escura: o texto branco precisa continuar legível.")
    .nullable()
    .optional(),
  contatoTelefone: z.string().max(40).optional(),
  contatoEmail: z.string().max(120).optional(),
  contatoSite: z.string().max(120).optional(),
  contatoEndereco: z.string().max(200).optional(),
});

// PUT /api/usuarios/me — atualizar perfil (nome, CREA)
usuariosRouter.put("/me", comUsuario, async (req, res) => {
  const parse = atualizarPerfilSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: parse.error.flatten() });
  }

  // Emitir em nome da empresa é da assinatura e do laudo avulso. A preferência
  // pode ser gravada por qualquer conta: quem decide se ela vale é o plano do
  // LAUDO na emissão (services/pdf.ts, emitente) — no teste e no avulso, vale.
  const dados = { ...parse.data };

  const usuario = await prisma.usuario.update({
    where: { id: req.usuario!.id },
    data: dados,
  });

  res.json(usuario);
});
