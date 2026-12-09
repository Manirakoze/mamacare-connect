ALTER TABLE "Message" RENAME COLUMN "body" TO "content";
ALTER TABLE "Message" ADD COLUMN "receiverId" TEXT;
UPDATE "Message" AS message
SET "receiverId" = CASE
  WHEN booking."familyId" = message."senderId" THEN booking."helperId"
  ELSE booking."familyId"
END
FROM "Booking" AS booking
WHERE message."bookingId" = booking."id";
ALTER TABLE "Message" ALTER COLUMN "receiverId" SET NOT NULL;
DROP INDEX IF EXISTS "Message_senderId_createdAt_idx";
ALTER TABLE "Message" DROP CONSTRAINT "Message_senderId_fkey";
CREATE INDEX "Message_receiverId_readAt_idx" ON "Message"("receiverId", "readAt");

ALTER TABLE "Review" DROP CONSTRAINT "Review_bookingId_fkey";
ALTER TABLE "Review" DROP CONSTRAINT "Review_familyId_fkey";
ALTER TABLE "Review" DROP CONSTRAINT "Review_helperId_fkey";
DROP INDEX IF EXISTS "Review_helperId_createdAt_idx";
DROP INDEX IF EXISTS "Review_familyId_createdAt_idx";
ALTER TABLE "Review" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX "Review_helperId_idx" ON "Review"("helperId");
ALTER TABLE "Review" ADD CONSTRAINT "Review_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
