-- Adds translation columns to Message so the auto-translate pipeline can
-- persist results next to the original body. The parent UI's translation
-- toggle previously relied on a `translatedContent` field that existed
-- only on the faker-seeded mock — there was no DB column for it.

ALTER TABLE "messages"
  ADD COLUMN "originalLocale"   VARCHAR(8),
  ADD COLUMN "translatedBody"   TEXT,
  ADD COLUMN "translatedLocale" VARCHAR(8);
