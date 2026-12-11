UPDATE "Notification"
SET "type" = 'SYSTEM'
WHERE "type" NOT IN (
  'BOOKING_REQUESTED',
  'BOOKING_ACCEPTED',
  'BOOKING_DECLINED',
  'BOOKING_CANCELLED',
  'BOOKING_STARTED',
  'BOOKING_COMPLETED',
  'NEW_MESSAGE',
  'REVIEW_RECEIVED',
  'INCIDENT_SUBMITTED',
  'DISPUTE_UPDATED',
  'SYSTEM'
);

ALTER TABLE "Notification"
  ALTER COLUMN "type" TYPE "NotificationType" USING "type"::"NotificationType";
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
