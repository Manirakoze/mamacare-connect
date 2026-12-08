DROP INDEX "VerificationDocument_helperId_documentType_idx";
DROP INDEX "VerificationDocument_helperId_status_idx";

ALTER TABLE "VerificationDocument"
  RENAME COLUMN "uploadedAt" TO "createdAt";

ALTER TABLE "VerificationDocument"
  RENAME COLUMN "verifiedAt" TO "reviewedAt";

ALTER TABLE "VerificationDocument"
  DROP COLUMN "mimeType",
  ADD COLUMN "reviewedById" TEXT,
  ADD COLUMN "rejectionNote" TEXT,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ALTER COLUMN "status" SET DEFAULT 'PENDING';

CREATE INDEX "VerificationDocument_helperId_idx" ON "VerificationDocument"("helperId");
CREATE INDEX "VerificationDocument_status_idx" ON "VerificationDocument"("status");
