ALTER TABLE "Notification" ADD COLUMN "link" TEXT;
UPDATE "Notification"
SET "link" = '/bookings/' || "bookingId"
WHERE "bookingId" IS NOT NULL;
ALTER TABLE "Notification" DROP COLUMN "bookingId";
ALTER TABLE "Notification" ALTER COLUMN "type" TYPE TEXT USING "type"::text;
DROP INDEX IF EXISTS "Notification_userId_readAt_createdAt_idx";
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");
