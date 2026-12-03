-- CreateEnum
CREATE TYPE "payments"."SubscriptionPurchaseStatus" AS ENUM ('PENDING_PAYMENT', 'PAID', 'CANCELLED', 'REFUNDED');

-- AlterEnum
ALTER TYPE "payments"."PaymentPurpose" ADD VALUE 'SUBSCRIPTION';

-- AlterTable
ALTER TABLE "payments"."Payment" ADD COLUMN     "subscriptionId" UUID;

-- CreateTable
CREATE TABLE "payments"."SubscriptionPackage" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2) NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "freeQuickConsults" INTEGER NOT NULL,
    "bookingDiscountPercent" INTEGER NOT NULL,
    "bookingDiscountMax" DECIMAL(10,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdByUserId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "SubscriptionPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments"."SubscriptionPurchase" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "packageName" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "freeQuickConsults" INTEGER NOT NULL,
    "bookingDiscountPercent" INTEGER NOT NULL,
    "bookingDiscountMax" DECIMAL(10,2),
    "status" "payments"."SubscriptionPurchaseStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "periodStart" TIMESTAMPTZ(3),
    "periodEnd" TIMESTAMPTZ(3),
    "paidAt" TIMESTAMPTZ(3),
    "subscriptionId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "SubscriptionPurchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments"."UserSubscription" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "freeConsultsLeft" INTEGER NOT NULL,
    "bookingDiscountPercent" INTEGER NOT NULL,
    "bookingDiscountMax" DECIMAL(10,2),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "UserSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SubscriptionPackage_isActive_sortOrder_idx" ON "payments"."SubscriptionPackage"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "SubscriptionPurchase_userId_createdAt_idx" ON "payments"."SubscriptionPurchase"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "SubscriptionPurchase_packageId_status_idx" ON "payments"."SubscriptionPurchase"("packageId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "UserSubscription_userId_key" ON "payments"."UserSubscription"("userId");

-- CreateIndex
CREATE INDEX "UserSubscription_packageId_endsAt_idx" ON "payments"."UserSubscription"("packageId", "endsAt");

-- CreateIndex
CREATE INDEX "Payment_subscriptionId_idx" ON "payments"."Payment"("subscriptionId");

-- AddForeignKey
ALTER TABLE "payments"."Payment" ADD CONSTRAINT "Payment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "payments"."UserSubscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments"."SubscriptionPurchase" ADD CONSTRAINT "SubscriptionPurchase_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "payments"."SubscriptionPackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments"."SubscriptionPurchase" ADD CONSTRAINT "SubscriptionPurchase_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "payments"."UserSubscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments"."UserSubscription" ADD CONSTRAINT "UserSubscription_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "payments"."SubscriptionPackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rules Prisma cannot express (CLAUDE.md §1 "Subscription packages").
ALTER TABLE "payments"."SubscriptionPackage" ADD CONSTRAINT "SubscriptionPackage_terms_check"
  CHECK (char_length("name") BETWEEN 2 AND 80
    AND "price" >= 10
    AND "durationDays" BETWEEN 1 AND 730
    AND "freeQuickConsults" BETWEEN 0 AND 1000
    AND "bookingDiscountPercent" BETWEEN 0 AND 100
    AND ("bookingDiscountMax" IS NULL OR "bookingDiscountMax" > 0)
    AND ("freeQuickConsults" > 0 OR "bookingDiscountPercent" > 0));

ALTER TABLE "payments"."SubscriptionPurchase" ADD CONSTRAINT "SubscriptionPurchase_terms_check"
  CHECK ("price" >= 10 AND "durationDays" > 0 AND "freeQuickConsults" >= 0
    AND "bookingDiscountPercent" BETWEEN 0 AND 100);

ALTER TABLE "payments"."UserSubscription" ADD CONSTRAINT "UserSubscription_terms_check"
  CHECK ("freeConsultsLeft" >= 0 AND "startsAt" < "endsAt"
    AND "bookingDiscountPercent" BETWEEN 0 AND 100);

-- A free quick consult is the only payment of nothing, and it always has a package.
ALTER TABLE "payments"."Payment" ADD CONSTRAINT "Payment_package_covered_check"
  CHECK ("amount" > 0 OR ("subscriptionId" IS NOT NULL AND "purpose" = 'QUICK_CONSULT'));
