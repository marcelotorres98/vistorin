import type { Metadata } from "next";
import { Inter, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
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
      <html lang="pt-BR" className={`${inter.variable} ${plexSans.variable} ${plexMono.variable}`}>
        <body className="font-sans antialiased">
          {children}
          <Toaster richColors position="top-right" />
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  );
}
