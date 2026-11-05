/**
 * Canal de ajuda dentro do app.
 *
 * O contato vem do ambiente (Vercel) para não ficar gravado no código:
 *   NEXT_PUBLIC_SUPORTE_WHATSAPP — só dígitos, com DDI e DDD (ex.: 5561999999999)
 *   NEXT_PUBLIC_SUPORTE_EMAIL    — endereço de e-mail
 *
 * Sem nenhum dos dois configurado, o botão "Ajuda" simplesmente não aparece.
 *
 * Por que não só `mailto:`: ele depende de haver um programa de e-mail
 * instalado. Quem usa Gmail/Outlook no navegador (a maioria) recebe um
 * diálogo do sistema "escolha um aplicativo" que não leva a lugar nenhum.
 * Por isso o e-mail é oferecido também em Gmail, Outlook e "copiar".
 */
const WHATSAPP = (process.env.NEXT_PUBLIC_SUPORTE_WHATSAPP ?? "").replace(/\D/g, "");
const EMAIL = (process.env.NEXT_PUBLIC_SUPORTE_EMAIL ?? "").trim();

const MENSAGEM = "Olá! Preciso de ajuda com o Vistorin.";
const ASSUNTO = "Ajuda com o Vistorin";

export interface CanaisSuporte {
  email: string | null;
  whatsapp: string | null;
  gmail: string | null;
  outlook: string | null;
  mailto: string | null;
}

export function canaisSuporte(): CanaisSuporte | null {
  if (!WHATSAPP && !EMAIL) return null;
  const s = encodeURIComponent(ASSUNTO);
  const b = encodeURIComponent(MENSAGEM);
  const to = encodeURIComponent(EMAIL);
  return {
    email: EMAIL || null,
    whatsapp: WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${b}` : null,
    gmail: EMAIL ? `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${s}&body=${b}` : null,
    outlook: EMAIL
      ? `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${s}&body=${b}`
      : null,
    mailto: EMAIL ? `mailto:${EMAIL}?subject=${s}&body=${b}` : null,
  };
}
