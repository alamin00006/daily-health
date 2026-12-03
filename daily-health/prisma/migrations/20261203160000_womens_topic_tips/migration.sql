-- CreateEnum
CREATE TYPE "content"."WomensTopic" AS ENUM ('PERIOD', 'REPRODUCTIVE', 'NUTRITION_FITNESS', 'PREVENTION', 'MIND', 'LIFE_STAGES');

-- AlterTable
ALTER TABLE "content"."HealthTip" ADD COLUMN     "womensTopic" "content"."WomensTopic";

-- CreateIndex
CREATE INDEX "HealthTip_womensTopic_status_publishedAt_idx" ON "content"."HealthTip"("womensTopic", "status", "publishedAt" DESC);

-- Only women's health tips carry a women's health topic.
ALTER TABLE "content"."HealthTip" ADD CONSTRAINT "HealthTip_womensTopic_women_check" CHECK ("womensTopic" IS NULL OR "category" = 'WOMEN');
