-- Owner's Flo guide (2026-12-03): the daily log also keeps a home ovulation test
-- result and the basal body temperature. Both encrypted like the rest of the log.
ALTER TABLE "womens_health"."DailyLog" ADD COLUMN "ovulationTest" BYTEA,
ADD COLUMN "temperature" BYTEA;
