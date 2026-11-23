import { Header } from "@/components/shared/Header";
import { RastreioConversoes } from "@/components/dashboard/RastreioConversoes";
import { ChatSuporte } from "@/components/suporte/ChatSuporte";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Papel em toda a área de conteúdo; a barra é o único campo escuro.
    // Gutter de 56px a partir de 1024px, 20px no celular (uso em campo).
    <div className="flex min-h-screen flex-col bg-papel">
      <Header />
      {/* Cadastro e assinatura para o GA4/Google Ads, em qualquer página do app. */}
      <RastreioConversoes />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-8 md:px-8 lg:px-gutter lg:pb-[72px] lg:pt-11">
        {children}
      </main>
      {/* Dúvidas de uso respondidas pela IA (só no app logado). */}
      <ChatSuporte />
    </div>
  );
}
