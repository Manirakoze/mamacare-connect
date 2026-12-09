ALTER TABLE "Booking" RENAME COLUMN "familyProfileId" TO "familyId";
ALTER TABLE "Booking" RENAME COLUMN "helperProfileId" TO "helperId";
ALTER TABLE "Booking" RENAME COLUMN "startsAt" TO "startDateTime";
ALTER TABLE "Booking" RENAME COLUMN "endsAt" TO "endDateTime";
ALTER TABLE "Booking" RENAME COLUMN "addressLine1" TO "serviceAddress";
ALTER TABLE "Booking" RENAME COLUMN "notes" TO "specialInstructions";

ALTER TABLE "Booking" ALTER COLUMN "postalCode" DROP NOT NULL;
ALTER TABLE "Booking"
  ADD COLUMN "platformFee" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "total" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "completedAt" TIMESTAMP(3);
UPDATE "Booking" SET "total" = "subtotal" WHERE "total" = 0;

UPDATE "Booking" AS b
SET "familyId" = fp."userId"
FROM "FamilyProfile" AS fp
WHERE b."familyId" = fp."id";
UPDATE "Booking" AS b
SET "helperId" = hp."userId"
FROM "HelperProfile" AS hp
WHERE b."helperId" = hp."id";

ALTER TABLE "Booking" DROP CONSTRAINT "Booking_familyProfileId_fkey";
ALTER TABLE "Booking" DROP CONSTRAINT "Booking_helperProfileId_fkey";
ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_helperId_fkey" FOREIGN KEY ("helperId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

DROP INDEX IF EXISTS "Booking_familyProfileId_createdAt_idx";
DROP INDEX IF EXISTS "Booking_helperProfileId_createdAt_idx";
DROP INDEX IF EXISTS "Booking_helperProfileId_status_startsAt_endsAt_idx";
CREATE INDEX "Booking_familyId_status_idx" ON "Booking"("familyId", "status");
CREATE INDEX "Booking_helperId_status_idx" ON "Booking"("helperId", "status");
CREATE INDEX "Booking_helperId_startDateTime_endDateTime_idx" ON "Booking"("helperId", "startDateTime", "endDateTime");
CREATE INDEX "Booking_startDateTime_idx" ON "Booking"("startDateTime");

CREATE TABLE "Message" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Review" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "familyId" TEXT NOT NULL,
  "helperId" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "comment" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Review_bookingId_key" ON "Review"("bookingId");
CREATE INDEX "Message_bookingId_createdAt_idx" ON "Message"("bookingId", "createdAt");
CREATE INDEX "Message_senderId_createdAt_idx" ON "Message"("senderId", "createdAt");
CREATE INDEX "Review_helperId_createdAt_idx" ON "Review"("helperId", "createdAt");
CREATE INDEX "Review_familyId_createdAt_idx" ON "Review"("familyId", "createdAt");
ALTER TABLE "Message" ADD CONSTRAINT "Message_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_helperId_fkey" FOREIGN KEY ("helperId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
