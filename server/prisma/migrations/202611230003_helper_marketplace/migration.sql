CREATE TYPE "HelperApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'NOT_STARTED');

ALTER TABLE "HelperProfile"
  RENAME COLUMN "approvalStatus" TO "approvalStatusOld";

ALTER TABLE "HelperProfile"
  ADD COLUMN "profilePhotoUrl" TEXT,
  ADD COLUMN "city" TEXT,
  ADD COLUMN "postalCodes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "serviceRadius" INTEGER,
  ADD COLUMN "yearsExperience" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "languages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "hourlyRate" DECIMAL(10,2),
  ADD COLUMN "hasTransportation" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "approvalStatus" "HelperApprovalStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "identityVerificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_STARTED',
  ADD COLUMN "backgroundCheckStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_STARTED',
  ADD COLUMN "averageRating" DECIMAL(3,2) NOT NULL DEFAULT 0,
  ADD COLUMN "ratingCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "approvedAt" TIMESTAMP(3),
  ADD COLUMN "approvedById" TEXT;

UPDATE "HelperProfile"
SET "approvalStatus" = CASE
  WHEN "approvalStatusOld" = 'APPROVED' THEN 'APPROVED'::"HelperApprovalStatus"
  WHEN "approvalStatusOld" = 'REJECTED' THEN 'REJECTED'::"HelperApprovalStatus"
  WHEN "approvalStatusOld" = 'SUSPENDED' THEN 'SUSPENDED'::"HelperApprovalStatus"
  ELSE 'PENDING'::"HelperApprovalStatus"
END,
"city" = "serviceArea";

ALTER TABLE "HelperProfile" DROP COLUMN "approvalStatusOld";

CREATE TABLE "ServiceCategory" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "ServiceCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HelperService" (
  "id" TEXT NOT NULL,
  "helperId" TEXT NOT NULL,
  "serviceId" TEXT NOT NULL,
  "hourlyRate" DECIMAL(10,2) NOT NULL,
  CONSTRAINT "HelperService_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HelperAvailability" (
  "id" TEXT NOT NULL,
  "helperId" TEXT NOT NULL,
  "dayOfWeek" INTEGER NOT NULL,
  "startTime" TEXT NOT NULL,
  "endTime" TEXT NOT NULL,
  CONSTRAINT "HelperAvailability_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ServiceCategory_slug_key" ON "ServiceCategory"("slug");
CREATE UNIQUE INDEX "HelperService_helperId_serviceId_key" ON "HelperService"("helperId", "serviceId");
CREATE INDEX "HelperService_serviceId_hourlyRate_idx" ON "HelperService"("serviceId", "hourlyRate");
CREATE INDEX "HelperAvailability_helperId_dayOfWeek_idx" ON "HelperAvailability"("helperId", "dayOfWeek");
CREATE INDEX "HelperProfile_approvalStatus_city_idx" ON "HelperProfile"("approvalStatus", "city");
CREATE INDEX "HelperProfile_hourlyRate_idx" ON "HelperProfile"("hourlyRate");
CREATE INDEX "HelperProfile_averageRating_idx" ON "HelperProfile"("averageRating");

ALTER TABLE "HelperService" ADD CONSTRAINT "HelperService_helperId_fkey" FOREIGN KEY ("helperId") REFERENCES "HelperProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HelperService" ADD CONSTRAINT "HelperService_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "ServiceCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HelperAvailability" ADD CONSTRAINT "HelperAvailability_helperId_fkey" FOREIGN KEY ("helperId") REFERENCES "HelperProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ServiceCategory" ("id", "slug", "name") VALUES
('service_light_housekeeping', 'light-housekeeping', 'Light housekeeping'),
('service_laundry', 'laundry', 'Laundry'),
('service_meal_preparation', 'meal-preparation', 'Meal preparation'),
('service_grocery_assistance', 'grocery-assistance', 'Grocery assistance'),
('service_child_supervision', 'child-supervision', 'Child supervision'),
('service_new_mother_companionship', 'new-mother-companionship', 'New-mother companionship'),
('service_household_organization', 'household-organization', 'Household organization'),
('service_appointment_accompaniment', 'appointment-accompaniment', 'Appointment accompaniment');
