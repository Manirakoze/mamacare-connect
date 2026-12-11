ALTER TABLE "Review"
ADD COLUMN "hiddenAt" TIMESTAMP(3),
ADD COLUMN "hiddenById" TEXT,
ADD COLUMN "hiddenReason" TEXT;

CREATE INDEX "Review_helperId_hiddenAt_createdAt_idx"
ON "Review"("helperId", "hiddenAt", "createdAt");

ALTER TABLE "Review"
ADD CONSTRAINT "Review_hiddenById_fkey"
FOREIGN KEY ("hiddenById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
