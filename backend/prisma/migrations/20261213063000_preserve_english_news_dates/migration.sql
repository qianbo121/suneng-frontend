-- No backfill. Old articles continue using the approved translation until individually migrated.
ALTER TABLE "News"
  ADD COLUMN "englishContentUpdatedAt" VARCHAR(40),
  ADD COLUMN "englishSourceDate" JSONB;
