CREATE TYPE "DayOfWeek" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

ALTER TABLE "HelperAvailability" ADD COLUMN "dayOfWeekNew" "DayOfWeek";

UPDATE "HelperAvailability"
SET "dayOfWeekNew" = CASE "dayOfWeek"
  WHEN 0 THEN 'SUNDAY'::"DayOfWeek"
  WHEN 1 THEN 'MONDAY'::"DayOfWeek"
  WHEN 2 THEN 'TUESDAY'::"DayOfWeek"
  WHEN 3 THEN 'WEDNESDAY'::"DayOfWeek"
  WHEN 4 THEN 'THURSDAY'::"DayOfWeek"
  WHEN 5 THEN 'FRIDAY'::"DayOfWeek"
  WHEN 6 THEN 'SATURDAY'::"DayOfWeek"
END;

ALTER TABLE "HelperAvailability" ALTER COLUMN "dayOfWeekNew" SET NOT NULL;
ALTER TABLE "HelperAvailability" DROP COLUMN "dayOfWeek";
ALTER TABLE "HelperAvailability" RENAME COLUMN "dayOfWeekNew" TO "dayOfWeek";

ALTER TYPE "VerificationStatus" RENAME TO "VerificationStatus_old";
CREATE TYPE "VerificationStatus" AS ENUM ('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "HelperProfile"
  ALTER COLUMN "identityVerificationStatus" DROP DEFAULT,
  ALTER COLUMN "backgroundCheckStatus" DROP DEFAULT,
  ALTER COLUMN "identityVerificationStatus" TYPE "VerificationStatus"
  USING CASE "identityVerificationStatus"::text
    WHEN 'NOT_STARTED' THEN 'NOT_SUBMITTED'::"VerificationStatus"
    WHEN 'VERIFIED' THEN 'APPROVED'::"VerificationStatus"
    ELSE "identityVerificationStatus"::text::"VerificationStatus"
  END,
  ALTER COLUMN "identityVerificationStatus" SET DEFAULT 'NOT_SUBMITTED',
  ALTER COLUMN "backgroundCheckStatus" TYPE "VerificationStatus"
  USING CASE "backgroundCheckStatus"::text
    WHEN 'NOT_STARTED' THEN 'NOT_SUBMITTED'::"VerificationStatus"
    WHEN 'VERIFIED' THEN 'APPROVED'::"VerificationStatus"
    ELSE "backgroundCheckStatus"::text::"VerificationStatus"
  END,
  ALTER COLUMN "backgroundCheckStatus" SET DEFAULT 'NOT_SUBMITTED';

DROP TYPE "VerificationStatus_old";

DROP INDEX IF EXISTS "HelperAvailability_helperId_dayOfWeek_idx";

CREATE INDEX "HelperAvailability_helperId_dayOfWeek_idx"
   ON "HelperAvailability"("helperId", "dayOfWeek");
