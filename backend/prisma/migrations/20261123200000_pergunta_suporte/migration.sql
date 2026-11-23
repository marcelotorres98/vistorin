-- Chat de suporte: perguntas de uso do app, guardadas para análise.
CREATE TABLE "PerguntaSuporte" (
    "id" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuarioHash" TEXT NOT NULL,
    "plano" "Plano" NOT NULL,
    "pagina" TEXT,
    "pergunta" TEXT NOT NULL,
    "resposta" TEXT,
    "bloqueada" BOOLEAN NOT NULL DEFAULT false,
    "tokensEntrada" INTEGER NOT NULL DEFAULT 0,
    "tokensSaida" INTEGER NOT NULL DEFAULT 0,
    "custoUSD" DOUBLE PRECISION,

    CONSTRAINT "PerguntaSuporte_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PerguntaSuporte_usuarioHash_criadoEm_idx" ON "PerguntaSuporte"("usuarioHash", "criadoEm");
CREATE INDEX "PerguntaSuporte_criadoEm_idx" ON "PerguntaSuporte"("criadoEm");
