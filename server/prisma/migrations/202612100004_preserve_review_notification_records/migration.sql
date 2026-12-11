ALTER TABLE "Notification" ADD COLUMN "deletedAt" TIMESTAMP(3);
ALTER TABLE "Review" ADD COLUMN "deletedAt" TIMESTAMP(3);

CREATE INDEX "Notification_userId_deletedAt_createdAt_idx"
ON "Notification"("userId", "deletedAt", "createdAt");

CREATE INDEX "Review_helperId_deletedAt_hiddenAt_createdAt_idx"
ON "Review"("helperId", "deletedAt", "hiddenAt", "createdAt");
