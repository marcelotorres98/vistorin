import type { Request, Response, NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import type { Usuario } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

// Disponibiliza o Usuario do banco em req.usuario
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      usuario?: Usuario;
    }
  }
}

/**
 * Exige usuário autenticado via Clerk e carrega (ou cria) o registro
 * correspondente no banco, anexando-o em req.usuario.
 */
export async function comUsuario(req: Request, res: Response, next: NextFunction) {
  const { userId } = getAuth(req);

  if (!userId) {
    return res.status(401).json({ erro: "Não autenticado" });
  }

  try {
    let usuario = await prisma.usuario.findUnique({ where: { clerkId: userId } });

    if (!usuario) {
      const clerkUser = await clerkClient.users.getUser(userId);
      const principal = clerkUser.primaryEmailAddress ?? clerkUser.emailAddresses[0];
      const email = principal?.emailAddress ?? `${userId}@sem-email.local`;
      // Só um e-mail VERIFICADO no Clerk pode assumir uma conta existente:
      // sem isso, quem cadastrasse o e-mail de outra pessoa sem confirmá-lo
      // herdaria os laudos e o plano dela.
      const verificado = principal?.verification?.status === "verified";

      const nome =
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || null;

      // Se já existe conta com esse e-mail (ex.: criada na instância de
      // desenvolvimento do Clerk), vincula ao novo clerkId em vez de recriar —
      // evita violar o unique de e-mail e preserva plano/laudos do usuário.
      const porEmail = await prisma.usuario.findUnique({ where: { email } });
      if (porEmail && !verificado) {
        console.warn(`[auth] vínculo por e-mail recusado (e-mail não verificado) clerkId=${userId}`);
        return res.status(403).json({
          erro: "Confirme o seu e-mail para acessar esta conta. Dúvidas: contato@vistorin.com.br.",
        });
      }
      usuario = porEmail
        ? await prisma.usuario.update({
            where: { id: porEmail.id },
            data: { clerkId: userId },
          })
        : await prisma.usuario.create({ data: { clerkId: userId, email, nome } });
    }

    req.usuario = usuario;
    next();
  } catch (err) {
    console.error("Erro ao resolver usuário:", err);
    res.status(500).json({ erro: "Erro ao resolver usuário" });
  }
}
