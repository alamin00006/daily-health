-- CreateEnum
CREATE TYPE "auth"."AppLanguage" AS ENUM ('BN', 'EN');

-- AlterTable
ALTER TABLE "auth"."User" ADD COLUMN     "language" "auth"."AppLanguage" NOT NULL DEFAULT 'BN';
