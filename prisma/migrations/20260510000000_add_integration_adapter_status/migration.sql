ALTER TABLE "integrations"
  ADD COLUMN IF NOT EXISTS "status" VARCHAR(32) NOT NULL DEFAULT 'disabled',
  ADD COLUMN IF NOT EXISTS "lastHealthAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "lastError" TEXT;

CREATE INDEX IF NOT EXISTS "integrations_schoolId_status_idx" ON "integrations"("schoolId", "status");

CREATE TABLE IF NOT EXISTS "integration_sync_runs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "schoolId" UUID NOT NULL,
  "integrationId" UUID NOT NULL,
  "type" VARCHAR(32) NOT NULL,
  "operation" VARCHAR(32) NOT NULL,
  "status" VARCHAR(32) NOT NULL DEFAULT 'queued',
  "result" JSONB,
  "error" TEXT,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  CONSTRAINT "integration_sync_runs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "integration_sync_runs_schoolId_type_startedAt_idx" ON "integration_sync_runs"("schoolId", "type", "startedAt");
CREATE INDEX IF NOT EXISTS "integration_sync_runs_integrationId_startedAt_idx" ON "integration_sync_runs"("integrationId", "startedAt");

ALTER TABLE "integration_sync_runs"
  ADD CONSTRAINT "integration_sync_runs_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "integration_sync_runs"
  ADD CONSTRAINT "integration_sync_runs_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'risk_scores_studentId_fkey'
      AND conrelid = 'risk_scores'::regclass
  ) AND NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'risk_scores_studentProfileId_fkey'
      AND conrelid = 'risk_scores'::regclass
  ) THEN
    ALTER TABLE "risk_scores" RENAME CONSTRAINT "risk_scores_studentId_fkey" TO "risk_scores_studentProfileId_fkey";
  END IF;
EXCEPTION WHEN undefined_table THEN
  NULL;
END $$;
