-- AlterTable
ALTER TABLE "Product"
ADD COLUMN "version" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Order"
ADD COLUMN "shopId" UUID,
ADD COLUMN "voucherCode" TEXT;

-- Existing orders must already respect the one-shop-per-order invariant.
DO $$
BEGIN
  IF EXISTS (
    SELECT items."orderId"
    FROM "OrderItem" AS items
    INNER JOIN "Product" AS products ON products."id" = items."productId"
    GROUP BY items."orderId"
    HAVING COUNT(DISTINCT products."shopId") > 1
  ) THEN
    RAISE EXCEPTION 'Cannot migrate orders containing products from multiple shops';
  END IF;
END $$;

-- Backfill existing orders from their first order item's product shop.
UPDATE "Order" AS orders
SET "shopId" = source."shopId"
FROM (
  SELECT DISTINCT ON (items."orderId")
    items."orderId",
    products."shopId"
  FROM "OrderItem" AS items
  INNER JOIN "Product" AS products ON products."id" = items."productId"
  ORDER BY items."orderId", items."createdAt"
) AS source
WHERE orders."id" = source."orderId";

ALTER TABLE "Order"
ALTER COLUMN "shopId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Order_shopId_idx" ON "Order"("shopId");

-- CreateIndex
CREATE INDEX "Order_buyerId_createdAt_idx" ON "Order"("buyerId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_shopId_status_createdAt_idx" ON "Order"("shopId", "status", "createdAt");

-- AddForeignKey
ALTER TABLE "Order"
ADD CONSTRAINT "Order_shopId_fkey"
FOREIGN KEY ("shopId") REFERENCES "Shop"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
