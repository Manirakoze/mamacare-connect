CREATE TABLE "ReviewModerationAudit" (
  "id" TEXT NOT NULL,
  "reviewId" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReviewModerationAudit_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ReviewModerationAudit_action_check" CHECK ("action" IN ('HIDE', 'RESTORE'))
);

CREATE INDEX "ReviewModerationAudit_reviewId_createdAt_idx"
ON "ReviewModerationAudit"("reviewId", "createdAt");

CREATE INDEX "ReviewModerationAudit_adminId_createdAt_idx"
ON "ReviewModerationAudit"("adminId", "createdAt");
