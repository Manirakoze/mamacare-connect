-- Keep persisted review lengths aligned with API validation.
ALTER TABLE "Review" DROP CONSTRAINT IF EXISTS "Review_helperReply_check";

ALTER TABLE "Review"
ADD CONSTRAINT "Review_comment_check" CHECK (
  "comment" IS NULL OR char_length("comment") BETWEEN 1 AND 2000
),
ADD CONSTRAINT "Review_helperReply_check" CHECK (
  "helperReply" IS NULL OR char_length("helperReply") BETWEEN 1 AND 1000
);
