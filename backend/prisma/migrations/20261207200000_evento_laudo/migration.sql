-- Registro das ações sobre os laudos (lib/eventos.ts). Sem chave estrangeira:
-- o evento de exclusão precisa sobreviver ao laudo excluído.
CREATE TABLE "EventoLaudo" (
    "id" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuarioId" TEXT NOT NULL,
    "laudoId" TEXT NOT NULL,
    "numeroLaudo" TEXT,
    "tipo" "TipoLaudo" NOT NULL,
    "plano" "Plano" NOT NULL,
    "acao" TEXT NOT NULL,
    "detalhe" JSONB,

    CONSTRAINT "EventoLaudo_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EventoLaudo_usuarioId_criadoEm_idx" ON "EventoLaudo"("usuarioId", "criadoEm");
CREATE INDEX "EventoLaudo_laudoId_idx" ON "EventoLaudo"("laudoId");
CREATE INDEX "EventoLaudo_criadoEm_idx" ON "EventoLaudo"("criadoEm");

-- Fora da API pública do Supabase (ver 20261124120000_rls_bloqueio_api_publica).
ALTER TABLE "EventoLaudo" ENABLE ROW LEVEL SECURITY;
