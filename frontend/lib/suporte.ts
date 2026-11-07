/**
 * Canais de contato dentro do app (Ajuda e Sugestões).
 *
 * O contato vem do ambiente (Vercel):
 *   NEXT_PUBLIC_SUPORTE_WHATSAPP — só dígitos, com DDI e DDD (ex.: 5561999999999)
 *   NEXT_PUBLIC_SUPORTE_EMAIL    — endereço de e-mail
 * Sem e-mail configurado, vale contato@vistorin.com.br (o canal oficial).
 *
 * Por que não só `mailto:`: ele depende de haver um programa de e-mail
 * instalado. Quem usa Gmail/Outlook no navegador (a maioria) recebe um
 * diálogo do sistema "escolha um aplicativo" que não leva a lugar nenhum.
 * Por isso o e-mail é oferecido também em Gmail, Outlook e "copiar".
 */
const WHATSAPP = (process.env.NEXT_PUBLIC_SUPORTE_WHATSAPP ?? "").replace(/\D/g, "");

export const EMAIL_CONTATO =
  (process.env.NEXT_PUBLIC_SUPORTE_EMAIL ?? "").trim() || "contato@vistorin.com.br";

export type MotivoContato = "ajuda" | "sugestao";

/**
 * Assunto distinto por motivo: na caixa de entrada, dúvida e sugestão chegam
 * separadas sem ninguém precisar classificar.
 */
const TEXTOS: Record<MotivoContato, { assunto: string; mensagem: string }> = {
  ajuda: {
    assunto: "Ajuda com o Vistorin",
    mensagem: "Olá! Preciso de ajuda com o Vistorin.",
  },
  sugestao: {
    assunto: "Sugestão de melhoria — Vistorin",
    mensagem: "Olá! Tenho uma sugestão para o Vistorin:\n\n",
  },
};

export interface CanaisSuporte {
  email: string;
  whatsapp: string | null;
  gmail: string;
  outlook: string;
  mailto: string;
}

export function canaisSuporte(motivo: MotivoContato = "ajuda"): CanaisSuporte {
  const { assunto, mensagem } = TEXTOS[motivo];
  const s = encodeURIComponent(assunto);
  const b = encodeURIComponent(mensagem);
  const to = encodeURIComponent(EMAIL_CONTATO);
  return {
    email: EMAIL_CONTATO,
    // WhatsApp só para Ajuda: sugestão escrita com calma rende mais por e-mail.
    whatsapp: WHATSAPP && motivo === "ajuda" ? `https://wa.me/${WHATSAPP}?text=${b}` : null,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${s}&body=${b}`,
    outlook: `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${s}&body=${b}`,
    mailto: `mailto:${EMAIL_CONTATO}?subject=${s}&body=${b}`,
  };
}
