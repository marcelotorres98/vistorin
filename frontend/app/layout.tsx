import type { Metadata } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/react";
import Script from "next/script";
import { Toaster } from "sonner";
import "./globals.css";

// Inter (texto e títulos) — feita para tela, legível em tamanho pequeno.
// Barlow Condensed fica só na marca (logo). next/font hospeda os arquivos
// junto com o app: sem chamada ao Google em runtime e sem salto de layout.
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vistorin.com.br"),
  title: "Vistorin — Laudos técnicos em até 15 minutos",
  description:
    "Crie laudos de constatação, vistoria cautelar, inspeção predial e mais. Estruture vistorias, registre observações e exporte PDFs profissionais prontos para assinar.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Vistorin — Laudos técnicos em até 15 minutos",
    description:
      "Ferramenta para engenheiros civis, arquitetos e peritos. Estruture vistorias e exporte PDFs técnicos profissionais.",
    url: "https://vistorin.com.br",
    siteName: "Vistorin",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Vistorin — Laudos técnicos" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vistorin — Laudos técnicos em até 15 minutos",
    description: "Ferramenta para engenheiros civis, arquitetos e peritos.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider signInFallbackRedirectUrl="/dashboard" signUpFallbackRedirectUrl="/dashboard">
      <html lang="pt-BR" className={`${inter.variable} ${barlowCondensed.variable}`}>
        <body className="font-sans antialiased">
          {children}
          <Toaster richColors position="top-right" />
          <Analytics />
          {/* Tag do Google (GA4 via contêiner GTM-PDD42PBJ). afterInteractive:
              carrega depois que a página fica utilizável, sem atrasar o app. */}
          <Script id="google-tag-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());`}
          </Script>
          <Script
            id="google-tag"
            src="https://www.googletagmanager.com/gtm.js?id=GTM-PDD42PBJ"
            strategy="afterInteractive"
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
