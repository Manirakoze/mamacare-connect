-- Add optional helper responses to reviews.
ALTER TABLE "Review"
ADD COLUMN "helperReply" TEXT,
ADD COLUMN "repliedAt" TIMESTAMP(3);

ALTER TABLE "Review"
ADD CONSTRAINT "Review_helperReply_check" CHECK (
  "helperReply" IS NULL OR length("helperReply") BETWEEN 1 AND 2000
);
