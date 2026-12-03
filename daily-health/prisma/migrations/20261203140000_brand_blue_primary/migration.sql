-- The owner's logo (2026-12-03): the app's default primary colour becomes the logo's
-- blue, darkened for readable white text. A colour still at the old teal default is moved
-- too; a colour an admin picked on purpose stays.
ALTER TABLE "admin"."AppSetting" ALTER COLUMN "primaryColor" SET DEFAULT '#167da7';
UPDATE "admin"."AppSetting" SET "primaryColor" = '#167da7', "updatedAt" = now() WHERE "primaryColor" = '#0f5c5a';
