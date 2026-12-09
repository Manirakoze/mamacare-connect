ALTER TABLE "BookingStatusHistory" RENAME COLUMN "actorUserId" TO "actorId";
ALTER TABLE "BookingStatusHistory" ADD COLUMN "actorRole" "BookingActor" NOT NULL DEFAULT 'SYSTEM';

UPDATE "BookingStatusHistory" AS history
SET "actorRole" = CASE users."role"
  WHEN 'FAMILY' THEN 'FAMILY'::"BookingActor"
  WHEN 'HELPER' THEN 'HELPER'::"BookingActor"
  WHEN 'ADMIN' THEN 'ADMIN'::"BookingActor"
END
FROM "User" AS users
WHERE history."actorId" = users."id";

DROP INDEX IF EXISTS "BookingStatusHistory_actorUserId_idx";
ALTER TABLE "BookingStatusHistory" ALTER COLUMN "actorRole" DROP DEFAULT;
