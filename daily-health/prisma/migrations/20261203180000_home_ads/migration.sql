-- Small picture ads on the app's home, managed by admins (owner's decision, 2026-12-03).
CREATE TYPE "content"."HomeAdLinkType" AS ENUM ('NONE', 'SCREEN', 'DOCTOR', 'URL');

CREATE TABLE "content"."HomeAd" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "imageStorageKey" TEXT,
    "linkType" "content"."HomeAdLinkType" NOT NULL DEFAULT 'NONE',
    "linkValue" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "startsAt" TIMESTAMPTZ(3),
    "endsAt" TIMESTAMPTZ(3),
    "createdByUserId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "HomeAd_pkey" PRIMARY KEY ("id"),
    -- A link value exactly when the ad links somewhere.
    CONSTRAINT "HomeAd_link_check" CHECK (("linkType" = 'NONE') = ("linkValue" IS NULL)),
    CONSTRAINT "HomeAd_dates_check" CHECK ("startsAt" IS NULL OR "endsAt" IS NULL OR "endsAt" > "startsAt")
);

CREATE INDEX "HomeAd_isActive_sortOrder_idx" ON "content"."HomeAd"("isActive", "sortOrder");
