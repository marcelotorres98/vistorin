import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = { title: "Política de Privacidade — Vistorin" };

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="container max-w-2xl py-12">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-cinza-700 hover:text-tinta">
          <ArrowLeft className="h-4 w-4" />
          Voltar para o início
        </Link>

        <h1 className="mt-6 font-display text-[32px] font-semibold tracking-[-0.02em] text-tinta">
          Política de Privacidade
        </h1>
        <p className="mt-1 text-sm text-cinza-600">Última atualização: junho de 2026</p>

        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-ink">
          <section>
            <h2 className="font-display font-semibold text-tinta">1. Dados coletados</h2>
            <p className="mt-2">
              Coletamos os dados necessários à prestação do serviço: nome, e-mail, registro
              profissional (CREA/CAU), o conteúdo dos laudos elaborados e as fotos enviadas para as
              observações.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-tinta">2. Uso dos dados</h2>
            <p className="mt-2">
              Os dados são utilizados exclusivamente para a prestação do serviço — geração e
              armazenamento dos seus laudos. Não compartilhamos seus dados com terceiros para fins de
              marketing nem os vendemos.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-tinta">3. Armazenamento</h2>
            <p className="mt-2">
              Os dados dos laudos são armazenados em banco de dados gerenciado (Supabase) e as imagens
              em serviço de mídia (Cloudinary). A autenticação é gerida pelo Clerk. O processamento de
              texto por IA utiliza a OpenRouter, recebendo apenas o conteúdo necessário para o
              enriquecimento solicitado.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-tinta">4. Seus direitos</h2>
            <p className="mt-2">
              Você pode acessar, corrigir e solicitar a exclusão dos seus dados a qualquer momento.
              Para exclusão da conta e dos dados associados, entre em contato pelo e-mail de suporte.
            </p>
          </section>
        </div>

        <p className="mt-10 border-t border-fio pt-6 text-sm text-cinza-700">
          Veja também nossos{" "}
          <Link href="/termos" className="text-accent underline">
            Termos de Uso
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
