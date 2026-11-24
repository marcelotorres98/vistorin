/**
 * Cabeçalhos de segurança em todas as páginas.
 *  - frame-ancestors/X-Frame-Options: o site não pode ser aberto dentro de
 *    moldura em outro domínio (clickjacking: enganar o clique do usuário);
 *  - nosniff: o navegador não "adivinha" tipo de arquivo;
 *  - Referrer-Policy: outros sites recebem só o domínio, não a URL do laudo;
 *  - Permissions-Policy: câmera, microfone e localização não são usados pela
 *    página (a foto vem pelo seletor de arquivos do aparelho).
 * HSTS já vem da Vercel.
 */
const CABECALHOS_SEGURANCA = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "maps.googleapis.com" },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: CABECALHOS_SEGURANCA }];
  },
};

export default nextConfig;
