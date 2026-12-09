/*
  Warnings:

  - You are about to drop the column `addressLine2` on the `Booking` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "HelperProfile_approvalStatus_city_idx";

-- DropIndex
DROP INDEX "HelperProfile_averageRating_idx";

-- DropIndex
DROP INDEX "HelperProfile_city_idx";

-- DropIndex
DROP INDEX "HelperProfile_hourlyRate_idx";

-- DropIndex
DROP INDEX "HelperProfile_isApproved_idx";

-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "addressLine2",
ALTER COLUMN "platformFee" DROP DEFAULT,
ALTER COLUMN "total" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Review" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Service" RENAME CONSTRAINT "ServiceCategory_pkey" TO "Service_pkey";

-- RenameIndex
ALTER INDEX "ServiceCategory_name_key" RENAME TO "Service_name_key";

-- RenameIndex
ALTER INDEX "ServiceCategory_slug_key" RENAME TO "Service_slug_key";
