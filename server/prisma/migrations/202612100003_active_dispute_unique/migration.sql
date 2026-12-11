DROP INDEX IF EXISTS "Dispute_bookingId_key";

CREATE UNIQUE INDEX "Dispute_active_bookingId_key"
ON "Dispute"("bookingId")
WHERE "status" IN ('OPEN', 'UNDER_REVIEW', 'AWAITING_FAMILY', 'AWAITING_HELPER');
