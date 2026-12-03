-- AlterEnum
ALTER TYPE "payments"."CouponClaimSource" ADD VALUE 'MANUAL';

-- AlterTable
ALTER TABLE "payments"."Coupon" ADD COLUMN     "partnerName" TEXT;
