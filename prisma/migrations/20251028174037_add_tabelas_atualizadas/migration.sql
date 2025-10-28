-- DropForeignKey
ALTER TABLE "public"."Promo" DROP CONSTRAINT "Promo_produto_id_fkey";

-- AlterTable
ALTER TABLE "Promo" ADD COLUMN     "dia_semana" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AddForeignKey
ALTER TABLE "Promo" ADD CONSTRAINT "Promo_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "Produto"("id") ON DELETE CASCADE ON UPDATE CASCADE;
