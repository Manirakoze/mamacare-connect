-- AlterTable
ALTER TABLE "FamilyProfile"
  ADD COLUMN "firstName" TEXT,
  ADD COLUMN "lastName" TEXT;
UPDATE "FamilyProfile" SET "firstName" = split_part("fullName", ' ', 1), "lastName" = NULLIF(regexp_replace("fullName", '^\S+\s*', ''), '');
UPDATE "FamilyProfile" SET "lastName" = "firstName" WHERE "lastName" IS NULL;
ALTER TABLE "FamilyProfile" ALTER COLUMN "firstName" SET NOT NULL, ALTER COLUMN "lastName" SET NOT NULL, DROP COLUMN "fullName";

-- AlterTable
ALTER TABLE "HelperProfile"
  ADD COLUMN "firstName" TEXT,
  ADD COLUMN "lastName" TEXT;
UPDATE "HelperProfile" SET "firstName" = split_part("fullName", ' ', 1), "lastName" = NULLIF(regexp_replace("fullName", '^\S+\s*', ''), '');
UPDATE "HelperProfile" SET "lastName" = "firstName" WHERE "lastName" IS NULL;
ALTER TABLE "HelperProfile" ALTER COLUMN "firstName" SET NOT NULL, ALTER COLUMN "lastName" SET NOT NULL, DROP COLUMN "fullName";
