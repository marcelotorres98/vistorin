import type { MetadataRoute } from "next";
import { listarPosts } from "@/lib/blog";
import { MODELOS } from "@/lib/modelosLaudo";

const BASE = "https://vistorin.com.br";

// Sem isto o Next congela o sitemap no build — artigos publicados depois
// nunca entrariam. Com ISR, ele se regenera de hora em hora.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const agora = new Date();

  const estaticas: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: agora, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/exemplo`, lastModified: agora, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/exemplo/laudo-pericial`, lastModified: agora, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/blog`, lastModified: agora, changeFrequency: "daily", priority: 0.9 },
    // Modelos de laudo: a porta de entrada de quem produz laudos.
    { url: `${BASE}/modelo-de-laudo`, lastModified: agora, changeFrequency: "monthly", priority: 0.9 },
    ...MODELOS.map((m) => ({
      url: `${BASE}/modelo-de-laudo/${m.slug}`,
      lastModified: agora,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    { url: `${BASE}/termos`, lastModified: agora, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/privacidade`, lastModified: agora, changeFrequency: "yearly", priority: 0.3 },
  ];

  // listarPosts já trata erro e devolve [] — o sitemap nunca quebra por causa
  // de uma indisponibilidade do backend.
  const posts = await listarPosts();
  const artigos: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${BASE}/blog/${p.slug}`,
    lastModified: new Date(p.criadoEm),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...estaticas, ...artigos];
}
