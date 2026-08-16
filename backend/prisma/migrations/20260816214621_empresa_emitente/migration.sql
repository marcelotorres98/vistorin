-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "emitirComoEmpresa" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "empresaCnpj" TEXT,
ADD COLUMN     "empresaNome" TEXT,
ADD COLUMN     "empresaRegistro" TEXT;
