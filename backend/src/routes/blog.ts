import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { gerarArtigoBlog } from "../services/blogGenerator.js";
import { TOPICOS_BLOG } from "../lib/topicosBlog.js";
import { chaveConfere } from "../lib/chaveSecreta.js";

export const blogRouter = Router();

// --- POST /api/blog/gerar-lote (protegida por BLOG_ADMIN_KEY) ---------------
const gerarSchema = z.object({
  chave: z.string().min(1),
  quantidade: z.number().int().min(1).max(5).default(1),
});

blogRouter.post("/gerar-lote", async (req, res) => {
  const adminKey = process.env.BLOG_ADMIN_KEY;
  // Falha fechada: sem chave configurada, ninguém gera.
  if (!adminKey) return res.status(503).json({ erro: "BLOG_ADMIN_KEY não configurada" });

  const parse = gerarSchema.safeParse(req.body);
  if (!parse.success || !chaveConfere(parse.data.chave, adminKey)) {
    return res.status(401).json({ erro: "Não autorizado" });
  }

  const jaGerados = (await prisma.postBlog.findMany({ select: { palavraChave: true } })).map(
    (p) => p.palavraChave,
  );
  const pendentes = TOPICOS_BLOG.filter((t) => !jaGerados.includes(t.palavraChave)).slice(
    0,
    parse.data.quantidade,
  );

  const resultados: Record<string, unknown>[] = [];
  for (const topico of pendentes) {
    try {
      const artigo = await gerarArtigoBlog(topico.titulo, topico.palavraChave, topico.categoria);
      const post = await prisma.postBlog.create({ data: artigo });
      resultados.push({ sucesso: true, slug: post.slug, titulo: post.titulo });
    } catch (err) {
      console.error(`Erro ao gerar artigo "${topico.titulo}":`, err);
      resultados.push({ sucesso: false, titulo: topico.titulo, erro: String(err) });
    }
  }

  res.json({ gerados: resultados, restantes: TOPICOS_BLOG.length - jaGerados.length - resultados.length });
});

// --- GET /api/blog — lista pública ------------------------------------------
blogRouter.get("/", async (_req, res) => {
  const posts = await prisma.postBlog.findMany({
    where: { publicado: true },
    orderBy: { criadoEm: "desc" },
    select: {
      slug: true,
      titulo: true,
      descricao: true,
      categoria: true,
      tempoLeituraMin: true,
      criadoEm: true,
    },
  });
  res.json(posts);
});

// --- GET /api/blog/:slug — artigo público -----------------------------------
blogRouter.get("/:slug", async (req, res) => {
  const post = await prisma.postBlog.findFirst({
    where: { slug: req.params.slug, publicado: true },
  });
  if (!post) return res.status(404).json({ erro: "Artigo não encontrado" });
  res.json(post);
});
