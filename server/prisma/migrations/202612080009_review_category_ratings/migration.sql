-- Add optional category ratings to completed-booking reviews.
ALTER TABLE "Review"
ADD COLUMN "category1Rating" INTEGER,
ADD COLUMN "category2Rating" INTEGER,
ADD COLUMN "category3Rating" INTEGER;

ALTER TABLE "Review"
ADD CONSTRAINT "Review_rating_check" CHECK ("rating" BETWEEN 1 AND 5),
ADD CONSTRAINT "Review_category1Rating_check" CHECK (
  "category1Rating" IS NULL OR "category1Rating" BETWEEN 1 AND 5
),
ADD CONSTRAINT "Review_category2Rating_check" CHECK (
  "category2Rating" IS NULL OR "category2Rating" BETWEEN 1 AND 5
),
ADD CONSTRAINT "Review_category3Rating_check" CHECK (
  "category3Rating" IS NULL OR "category3Rating" BETWEEN 1 AND 5
);
