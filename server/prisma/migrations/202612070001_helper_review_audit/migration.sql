CREATE TABLE "HelperReviewAudit" (
  "id" TEXT NOT NULL,
  "helperId" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "fromStatus" "HelperApprovalStatus" NOT NULL,
  "toStatus" "HelperApprovalStatus" NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HelperReviewAudit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HelperReviewAudit_helperId_createdAt_idx"
  ON "HelperReviewAudit"("helperId", "createdAt");
CREATE INDEX "HelperReviewAudit_adminId_createdAt_idx"
  ON "HelperReviewAudit"("adminId", "createdAt");

ALTER TABLE "HelperReviewAudit"
  ADD CONSTRAINT "HelperReviewAudit_helperId_fkey"
  FOREIGN KEY ("helperId") REFERENCES "HelperProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "HelperReviewAudit"
  ADD CONSTRAINT "HelperReviewAudit_adminId_fkey"
  FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
