import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { comUsuario } from "../middleware/auth.js";
import {
  CONTATO_EQUIPE,
  hashUsuario,
  limparTexto,
  LIMITES_SUPORTE,
  responderSuporte,
  verificarLimites,
} from "../services/suporte.js";

export const suporteRouter = Router();
suporteRouter.use(comUsuario);

const chatSchema = z.object({
  mensagens: z
    .array(
      z.object({
        papel: z.enum(["usuario", "assistente"]),
        texto: z.string().min(1).max(4000),
      }),
    )
    .min(1)
    .max(20),
  // Caminho da tela ("/laudo/abc/editar"), só para contexto.
  pagina: z
    .string()
    .max(200)
    .regex(/^\/[\w\-/?=&.%]*$/)
    .optional(),
});

const AVISO: Record<string, string> = {
  minuto: "Muitas mensagens em pouco tempo. Aguarde um minuto e tente de novo.",
  dia: `Você chegou ao limite de ${LIMITES_SUPORTE.porDia} perguntas em 24 horas. Para outras dúvidas, escreva para ${CONTATO_EQUIPE}.`,
  orcamento: `O chat está pausado no momento. Escreva para ${CONTATO_EQUIPE} que a equipe responde.`,
};

// POST /api/suporte/chat — dúvida de uso da ferramenta.
suporteRouter.post("/chat", async (req, res) => {
  const parse = chatSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ erro: "Mensagem inválida." });

  const usuario = req.usuario!;
  const { mensagens, pagina } = parse.data;
  const ultima = mensagens[mensagens.length - 1];
  if (ultima.papel !== "usuario") return res.status(400).json({ erro: "Mensagem inválida." });

  const pergunta = limparTexto(ultima.texto, LIMITES_SUPORTE.maxCaracteresMensagem);
  if (!pergunta) return res.status(400).json({ erro: "Escreva a sua dúvida." });

  const usuarioHash = hashUsuario(usuario.id);
  const bloqueio = await verificarLimites(usuarioHash);
  if (bloqueio) {
    // Registra a tentativa (sem chamar a IA): uso excessivo também é dado.
    await prisma.perguntaSuporte
      .create({ data: { usuarioHash, plano: usuario.plano, pagina, pergunta, bloqueada: true } })
      .catch(() => {});
    return res.status(429).json({ erro: AVISO[bloqueio], motivo: bloqueio });
  }

  try {
    const r = await responderSuporte(mensagens, usuario.plano, pagina);
    const resposta =
      r.conteudo || `Não consegui responder agora. Para essa dúvida, escreva para ${CONTATO_EQUIPE}.`;
    await prisma.perguntaSuporte
      .create({
        data: {
          usuarioHash,
          plano: usuario.plano,
          pagina,
          pergunta,
          resposta,
          tokensEntrada: r.tokensEntrada,
          tokensSaida: r.tokensSaida,
          custoUSD: r.custoUSD,
        },
      })
      .catch((err) => console.error("[suporte] falha ao registrar a pergunta:", err));
    console.log(
      `[suporte] modelo=${r.modelo} in=${r.tokensEntrada} out=${r.tokensSaida} cache=${r.tokensCache} custo=${r.custoUSD?.toFixed(6) ?? "?"} ${r.duracaoMs}ms`,
    );
    res.json({ resposta });
  } catch (err) {
    console.error("[suporte] falha na IA:", err instanceof Error ? err.message : err);
    res.status(503).json({ erro: `O chat não conseguiu responder agora. Tente de novo em instantes ou escreva para ${CONTATO_EQUIPE}.` });
  }
});
