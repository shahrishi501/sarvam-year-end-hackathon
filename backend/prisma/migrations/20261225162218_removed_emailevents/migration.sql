/*
  Warnings:

  - You are about to drop the `EmailEvent` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `EventJob` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "EmailEvent" DROP CONSTRAINT "EmailEvent_emailJobId_fkey";

-- DropForeignKey
ALTER TABLE "EventJob" DROP CONSTRAINT "EventJob_userId_fkey";

-- DropTable
DROP TABLE "EmailEvent";

-- DropTable
DROP TABLE "EventJob";

-- DropEnum
DROP TYPE "EmailDeliveryStatus";

-- DropEnum
DROP TYPE "EventAction";

-- DropEnum
DROP TYPE "JobStatus";
