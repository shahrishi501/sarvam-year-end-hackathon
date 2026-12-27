/*
  Warnings:

  - You are about to drop the column `expiresAt` on the `product_drafts` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `product_drafts` table. All the data in the column will be lost.
  - You are about to drop the column `version` on the `product_drafts` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `products` table. All the data in the column will be lost.
  - You are about to drop the column `version` on the `products` table. All the data in the column will be lost.
  - Added the required column `category` to the `products` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "product_drafts_userId_idx";

-- DropIndex
DROP INDEX "products_userId_idx";

-- AlterTable
ALTER TABLE "product_drafts" DROP COLUMN "expiresAt",
DROP COLUMN "userId",
DROP COLUMN "version",
ADD COLUMN     "category" TEXT;

-- AlterTable
ALTER TABLE "products" DROP COLUMN "userId",
DROP COLUMN "version",
ADD COLUMN     "category" TEXT NOT NULL;
