/**
 * Canal de ajuda dentro do app.
 *
 * O contato vem do ambiente (Vercel) para não ficar gravado no código:
 *   NEXT_PUBLIC_SUPORTE_WHATSAPP — só dígitos, com DDI e DDD (ex.: 5561999999999)
 *   NEXT_PUBLIC_SUPORTE_EMAIL    — usado se não houver WhatsApp
 *
 * Sem nenhum dos dois configurado, o link "Ajuda" simplesmente não aparece.
 */
const WHATSAPP = (process.env.NEXT_PUBLIC_SUPORTE_WHATSAPP ?? "").replace(/\D/g, "");
const EMAIL = (process.env.NEXT_PUBLIC_SUPORTE_EMAIL ?? "").trim();

const MENSAGEM = "Olá! Preciso de ajuda com o Vistorin.";

export function linkSuporte(): string | null {
  if (WHATSAPP) return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(MENSAGEM)}`;
  if (EMAIL) return `mailto:${EMAIL}?subject=${encodeURIComponent("Ajuda com o Vistorin")}`;
  return null;
}
