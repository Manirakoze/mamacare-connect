ALTER TABLE "User"
  ADD COLUMN "firstName" TEXT,
  ADD COLUMN "lastName" TEXT,
  ADD COLUMN "phone" TEXT;

UPDATE "User" AS u
SET
  "firstName" = COALESCE(f."firstName", h."firstName"),
  "lastName" = COALESCE(f."lastName", h."lastName"),
  "phone" = COALESCE(f."phone", h."phone")
FROM "User" AS source
LEFT JOIN "FamilyProfile" AS f ON f."userId" = source."id"
LEFT JOIN "HelperProfile" AS h ON h."userId" = source."id"
WHERE u."id" = source."id";

UPDATE "User"
SET "firstName" = 'Unknown', "lastName" = 'User'
WHERE "firstName" IS NULL OR "lastName" IS NULL;

ALTER TABLE "User"
  ALTER COLUMN "firstName" SET NOT NULL,
  ALTER COLUMN "lastName" SET NOT NULL;

ALTER TABLE "FamilyProfile"
  ADD COLUMN "postalCode" TEXT,
  ADD COLUMN "numberOfChildren" INTEGER,
  ADD COLUMN "specialInstructions" TEXT,
  ADD COLUMN "emergencyContact" TEXT;

CREATE INDEX "User_role_idx" ON "User"("role");
CREATE INDEX "User_status_idx" ON "User"("status");
