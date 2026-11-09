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
        <p className="mt-1 text-sm text-cinza-600">Última atualização: novembro de 2026</p>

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
              Os dados são utilizados para a prestação do serviço — geração e armazenamento dos seus
              laudos — e, de forma agregada, para medir o uso do site e o resultado das nossas
              campanhas (item 4). Não vendemos seus dados, e o conteúdo dos seus laudos nunca é
              usado para publicidade.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-tinta">3. Armazenamento</h2>
            <p className="mt-2">
              Os dados dos laudos são armazenados em banco de dados gerenciado (Supabase) e as imagens
              em serviço de mídia (Cloudinary). A autenticação é gerida pelo Clerk. O processamento de
              texto e de fotos por IA utiliza a OpenRouter, recebendo apenas o conteúdo necessário
              para a redação solicitada. Os pagamentos são processados pelo Stripe; não armazenamos
              dados de cartão.
            </p>
            <p className="mt-2">
              O PDF de cada laudo emitido fica guardado em armazenamento privado (Supabase), sem link
              público: o download é feito somente pela sua conta. As fotos originais de um laudo
              emitido são mantidas por 6 meses após a emissão (ou após a última revisão), para
              permitir revisões, e depois são apagadas; o PDF emitido continua guardado, com as
              fotos. Fotos removidas de um laudo são apagadas em até 5 dias, e ao excluir um laudo
              apagamos também as fotos e o PDF guardado. As fotos de laudos ainda não emitidos
              permanecem enquanto o rascunho existir.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-tinta">4. Cookies e métricas de uso</h2>
            <p className="mt-2">
              Usamos o Google Analytics (Google) e o Vercel Analytics para entender como o site é
              usado — páginas visitadas, origem do acesso e ações como cadastro, assinatura e
              geração de laudo —, e para medir o resultado de anúncios. O Google Analytics grava
              cookies no seu navegador para isso. Essas ferramentas não recebem o conteúdo dos seus
              laudos, as fotos nem os dados dos seus clientes. Você pode bloquear ou apagar cookies
              nas configurações do seu navegador.
            </p>
          </section>

          <section>
            <h2 className="font-display font-semibold text-tinta">5. Seus direitos</h2>
            <p className="mt-2">
              Você pode acessar, corrigir e solicitar a exclusão dos seus dados a qualquer momento.
              Para exclusão da conta e dos dados associados, escreva para{" "}
              <a href="mailto:contato@vistorin.com.br" className="text-accent underline">
                contato@vistorin.com.br
              </a>
              .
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
