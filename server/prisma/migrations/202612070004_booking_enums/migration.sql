CREATE TYPE "BookingActor" AS ENUM ('FAMILY', 'HELPER', 'ADMIN', 'SYSTEM');

ALTER TYPE "BookingStatus" RENAME TO "BookingStatus_old";
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'IN_PROGRESS', 'COMPLETED', 'DISPUTED');
ALTER TABLE "Booking"
  ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "status" TYPE "BookingStatus" USING "status"::text::"BookingStatus",
  ALTER COLUMN "status" SET DEFAULT 'PENDING';
ALTER TABLE "BookingStatusHistory"
  ALTER COLUMN "fromStatus" TYPE "BookingStatus" USING "fromStatus"::text::"BookingStatus",
  ALTER COLUMN "toStatus" TYPE "BookingStatus" USING "toStatus"::text::"BookingStatus";
DROP TYPE "BookingStatus_old";

ALTER TYPE "PaymentStatus" RENAME TO "PaymentStatus_old";
CREATE TYPE "PaymentStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED');
ALTER TABLE "Booking"
  ALTER COLUMN "paymentStatus" DROP DEFAULT,
  ALTER COLUMN "paymentStatus" TYPE "PaymentStatus" USING (
    CASE "paymentStatus"::text
      WHEN 'READY' THEN 'PENDING'
      WHEN 'MOCK_PAID' THEN 'PAID'
      ELSE "paymentStatus"::text
    END
  )::"PaymentStatus",
  ALTER COLUMN "paymentStatus" SET DEFAULT 'NOT_REQUIRED';
DROP TYPE "PaymentStatus_old";
