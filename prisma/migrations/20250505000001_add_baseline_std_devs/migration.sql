-- Add per-student word-length and TTR standard deviations to writing baselines.
-- These enable adaptive z-score denominators in the AI detection engine instead
-- of hardcoded population-level estimates.
--
-- Default values chosen as conservative population-level estimates so that
-- existing rows behave identically to the previous fixed-floor logic until
-- their next baseline update refreshes them with real per-student data.

ALTER TABLE "student_writing_baselines"
  ADD COLUMN "wordLengthStdDev" DECIMAL(5,2) NOT NULL DEFAULT 0.50,
  ADD COLUMN "ttrStdDev"        DECIMAL(5,4) NOT NULL DEFAULT 0.0500;
