-- CreateTable
CREATE TABLE "PostBlog" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "conteudoMarkdown" TEXT NOT NULL,
    "palavraChave" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "tempoLeituraMin" INTEGER NOT NULL DEFAULT 5,
    "publicado" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PostBlog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PostBlog_slug_key" ON "PostBlog"("slug");

-- CreateIndex
CREATE INDEX "PostBlog_publicado_criadoEm_idx" ON "PostBlog"("publicado", "criadoEm");
