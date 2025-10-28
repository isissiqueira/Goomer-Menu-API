-- Add produto_id column and foreign key, and adjust visibilidade default to true
ALTER TABLE "Promo"
ADD COLUMN IF NOT EXISTS "produto_id" INTEGER;

-- Backfill step (optional): if you have existing promos, set a default product id here
-- UPDATE "Promo" SET produto_id = 1 WHERE produto_id IS NULL; -- adjust as needed

ALTER TABLE "Promo"
ALTER COLUMN "produto_id" SET NOT NULL;

ALTER TABLE "Promo"
ADD CONSTRAINT "Promo_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "Produto"("id") ON DELETE CASCADE;

-- Ensure default true for visibilidade on both tables
ALTER TABLE "Produto" ALTER COLUMN "visibilidade" SET DEFAULT true;
ALTER TABLE "Promo" ALTER COLUMN "visibilidade" SET DEFAULT true;
