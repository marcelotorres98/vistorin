-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "planoValidoAte" TIMESTAMP(3),
ADD COLUMN     "stripeCustomerId" TEXT,
ADD COLUMN     "stripeSubscriptionId" TEXT;
