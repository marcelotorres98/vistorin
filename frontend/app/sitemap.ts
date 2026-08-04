import type { MetadataRoute } from "next";

const BASE = "https://vistorin.com.br";

export default function sitemap(): MetadataRoute.Sitemap {
  const agora = new Date();
  return [
    { url: BASE, lastModified: agora, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/exemplo`, lastModified: agora, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/termos`, lastModified: agora, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/privacidade`, lastModified: agora, changeFrequency: "yearly", priority: 0.3 },
  ];
}
