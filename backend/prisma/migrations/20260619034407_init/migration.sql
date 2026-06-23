-- CreateEnum
CREATE TYPE "Plano" AS ENUM ('GRATUITO', 'PROFISSIONAL', 'PERITO');

-- CreateEnum
CREATE TYPE "TipoLaudo" AS ENUM ('LAUDO_CONSTATACAO', 'VISTORIA_CAUTELAR', 'INSPECAO_PREDIAL', 'ENTREGA_IMOVEL', 'RELATORIO_FOTOGRAFICO', 'LAUDO_PATOLOGIAS');

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('RASCUNHO', 'GERADO', 'FINALIZADO');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "clerkId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nome" TEXT,
    "crea" TEXT,
    "plano" "Plano" NOT NULL DEFAULT 'GRATUITO',
    "laudosMes" INTEGER NOT NULL DEFAULT 0,
    "mesReferencia" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Laudo" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tipo" "TipoLaudo" NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'RASCUNHO',
    "cliente" TEXT NOT NULL,
    "cpfCnpj" TEXT,
    "endereco" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "imagemMapa" TEXT,
    "dataVistoria" TIMESTAMP(3) NOT NULL,
    "numeroLaudo" TEXT,
    "respostasTemplate" JSONB,
    "observacoes" JSONB,
    "conteudoGerado" JSONB,
    "urlPdf" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Laudo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_clerkId_key" ON "Usuario"("clerkId");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "Laudo_usuarioId_idx" ON "Laudo"("usuarioId");

-- AddForeignKey
ALTER TABLE "Laudo" ADD CONSTRAINT "Laudo_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
