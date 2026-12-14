-- Nova oferta de 12/2026 (docs/nova-oferta.md): teste gratuito, laudo avulso
-- por créditos e fundadores com o preço antigo do Perito.

CREATE TYPE "LiberacaoLaudo" AS ENUM ('ASSINATURA', 'TESTE', 'AVULSO');

ALTER TABLE "Usuario" ADD COLUMN "fundador" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "testeUsadoEm" TIMESTAMP(3);

-- Laudos existentes ficam com "liberacao" nulo: seguem a regra antiga (o
-- plano do usuário). Colunas fora do snapshot da emissão: nenhum hash muda.
ALTER TABLE "Laudo" ADD COLUMN "analisesImagem" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "liberacao" "LiberacaoLaudo",
ADD COLUMN "primeiraEmissaoEm" TIMESTAMP(3);

CREATE TABLE "CreditoLaudo" (
    "id" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuarioId" TEXT NOT NULL,
    "origem" TEXT NOT NULL,
    "stripeSessionId" TEXT,
    "stripePaymentIntentId" TEXT,
    "sequencia" INTEGER NOT NULL DEFAULT 1,
    "valorCentavos" INTEGER NOT NULL DEFAULT 0,
    "validoAte" TIMESTAMP(3) NOT NULL,
    "laudoId" TEXT,
    "usadoEm" TIMESTAMP(3),
    "revogadoEm" TIMESTAMP(3),
    "observacao" TEXT,

    CONSTRAINT "CreditoLaudo_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CreditoLaudo_usuarioId_idx" ON "CreditoLaudo"("usuarioId");
CREATE INDEX "CreditoLaudo_stripePaymentIntentId_idx" ON "CreditoLaudo"("stripePaymentIntentId");
CREATE INDEX "CreditoLaudo_laudoId_idx" ON "CreditoLaudo"("laudoId");
CREATE UNIQUE INDEX "CreditoLaudo_stripeSessionId_sequencia_key" ON "CreditoLaudo"("stripeSessionId", "sequencia");

-- Fora da API pública do Supabase (ver 20261124120000_rls_bloqueio_api_publica).
ALTER TABLE "CreditoLaudo" ENABLE ROW LEVEL SECURITY;

-- Fundadores: quem tem assinatura no Stripe no lançamento mantém o preço
-- antigo do Perito para sempre (decisão do dono, 14/12/2026).
UPDATE "Usuario" SET "fundador" = true WHERE "stripeSubscriptionId" IS NOT NULL;
