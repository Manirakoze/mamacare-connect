ALTER TABLE "HelperProfile"
  ADD COLUMN "bio" TEXT,
  ADD COLUMN "postalCode" TEXT,
  ADD COLUMN "serviceRadiusKm" INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN "yearsOfExperience" INTEGER,
  ADD COLUMN "identityStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
  ADD COLUMN "vulnerableSectorStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
  ADD COLUMN "firstAidStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
  ADD COLUMN "isApproved" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "rejectionReason" TEXT;

UPDATE "HelperProfile"
SET
  "bio" = "biography",
  "postalCode" = COALESCE(NULLIF("postalCodes"[1], ''), NULL),
  "serviceRadiusKm" = COALESCE("serviceRadius", 10),
  "yearsOfExperience" = "yearsExperience",
  "identityStatus" = "identityVerificationStatus",
  "isApproved" = ("approvalStatus" = 'APPROVED'::"HelperApprovalStatus");

CREATE TABLE "VerificationDocument" (
  "id" TEXT NOT NULL,
  "helperId" TEXT NOT NULL,
  "documentType" TEXT NOT NULL,
  "storageKey" TEXT NOT NULL,
  "originalName" TEXT,
  "mimeType" TEXT,
  "status" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
  "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "verifiedAt" TIMESTAMP(3),
  CONSTRAINT "VerificationDocument_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HelperProfile_isApproved_idx" ON "HelperProfile"("isApproved");
CREATE INDEX "HelperProfile_city_idx" ON "HelperProfile"("city");
CREATE INDEX "VerificationDocument_helperId_documentType_idx" ON "VerificationDocument"("helperId", "documentType");
CREATE INDEX "VerificationDocument_helperId_status_idx" ON "VerificationDocument"("helperId", "status");

ALTER TABLE "VerificationDocument"
  ADD CONSTRAINT "VerificationDocument_helperId_fkey"
  FOREIGN KEY ("helperId") REFERENCES "HelperProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
