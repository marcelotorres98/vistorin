import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Compara uma chave recebida com a esperada em tempo constante (sem vazar,
 * pelo tempo de resposta, quantos caracteres acertou). Os hashes igualam o
 * tamanho antes da comparação.
 */
export function chaveConfere(recebida: unknown, esperada: string): boolean {
  if (typeof recebida !== "string" || !recebida || !esperada) return false;
  const a = createHash("sha256").update(recebida).digest();
  const b = createHash("sha256").update(esperada).digest();
  return timingSafeEqual(a, b);
}
