import type { MetadataRoute } from "next";

const BASE = "https://vistorin.com.br";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Áreas autenticadas / sem valor para indexação
      disallow: [
        "/dashboard",
        "/novo-laudo",
        "/laudo",
        "/configuracoes",
        "/planos",
        "/sign-in",
        "/sign-up",
      ],
    },
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  };
}
