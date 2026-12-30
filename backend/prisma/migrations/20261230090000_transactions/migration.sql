-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "TransactionDraftStatus" AS ENUM ('PENDING', 'APPROVED', 'DISCARDED');

-- AlterTable
ALTER TABLE "businesses" ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata';

-- CreateTable
CREATE TABLE "transaction_drafts" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "name" TEXT,
    "type" "TransactionType",
    "amount" DECIMAL(12,2),
    "category" TEXT,
    "description" TEXT,
    "transactionDate" DATE,
    "status" "TransactionDraftStatus" NOT NULL DEFAULT 'PENDING',
    "revisionCount" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "transactionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transaction_drafts_pkey" PRIMARY KEY ("id"),
    CHECK ("amount" > 0 AND "amount" <> 'NaN'::numeric),
    CHECK ("revisionCount" BETWEEN 0 AND 3),
    CHECK (("status" = 'APPROVED') = ("transactionId" IS NOT NULL)),
    CHECK ("category" IN ('Sales','Services','Fuel','Labour','Raw Materials','Inventory','Rent','Utilities','Transport','Maintenance','Refunds','Other'))
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "TransactionType" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "transactionDate" DATE NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id"),
    CHECK ("amount" > 0 AND "amount" <> 'NaN'::numeric),
    CHECK (length(trim("name")) > 0),
    CHECK ("category" IN ('Sales','Services','Fuel','Labour','Raw Materials','Inventory','Rent','Utilities','Transport','Maintenance','Refunds','Other'))
);

-- CreateIndex
CREATE INDEX "transaction_drafts_businessId_status_createdAt_idx" ON "transaction_drafts"("businessId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_drafts_businessId_transactionId_key" ON "transaction_drafts"("businessId", "transactionId");

-- CreateIndex
CREATE INDEX "transactions_businessId_transactionDate_idx" ON "transactions"("businessId", "transactionDate");

-- CreateIndex
CREATE INDEX "transactions_businessId_type_transactionDate_idx" ON "transactions"("businessId", "type", "transactionDate");

-- CreateIndex
CREATE INDEX "transactions_businessId_category_transactionDate_idx" ON "transactions"("businessId", "category", "transactionDate");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_businessId_id_key" ON "transactions"("businessId", "id");

-- AddForeignKey
ALTER TABLE "transaction_drafts" ADD CONSTRAINT "transaction_drafts_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_drafts" ADD CONSTRAINT "transaction_drafts_businessId_transactionId_fkey" FOREIGN KEY ("businessId", "transactionId") REFERENCES "transactions"("businessId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
