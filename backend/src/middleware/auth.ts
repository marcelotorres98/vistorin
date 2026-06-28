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
      const email =
        clerkUser.primaryEmailAddress?.emailAddress ??
        clerkUser.emailAddresses[0]?.emailAddress ??
        `${userId}@sem-email.local`;

      usuario = await prisma.usuario.upsert({
        where: { clerkId: userId },
        update: {},
        create: {
          clerkId: userId,
          email,
          nome:
            [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
            null,
        },
      });
    }

    req.usuario = usuario;
    next();
  } catch (err) {
    console.error("Erro ao resolver usuário:", err);
    res.status(500).json({ erro: "Erro ao resolver usuário" });
  }
}
