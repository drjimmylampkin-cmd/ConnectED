-- Add equity-disaggregation columns to student_profiles
ALTER TABLE "student_profiles"
  ADD COLUMN IF NOT EXISTS "freeReducedLunch" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "ethnicity"        VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "gender"           VARCHAR(32),
  ADD COLUMN IF NOT EXISTS "homeLanguage"     VARCHAR(64);

-- Counselor caseload FK enforcement (was a soft uuid reference)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'student_profiles_counselorId_fkey'
  ) THEN
    ALTER TABLE "student_profiles"
      ADD CONSTRAINT "student_profiles_counselorId_fkey"
      FOREIGN KEY ("counselorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "student_profiles_counselorId_idx" ON "student_profiles"("counselorId");
CREATE INDEX IF NOT EXISTS "student_profiles_gradeLevel_idx"  ON "student_profiles"("gradeLevel");

-- ─── BehaviorIncident ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "behavior_incidents" (
  "id"          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  "schoolId"    UUID         NOT NULL,
  "studentId"   UUID         NOT NULL,
  "reporterId"  UUID,
  "courseId"    UUID,
  "occurredAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "category"    VARCHAR(64)  NOT NULL,
  "severity"    VARCHAR(16)  NOT NULL,
  "location"    VARCHAR(64),
  "description" TEXT         NOT NULL,
  "actionTaken" TEXT,
  "resolvedAt"  TIMESTAMP(3),
  "resolution"  TEXT,
  "status"      VARCHAR(16)  NOT NULL DEFAULT 'open',
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "behavior_incidents_schoolId_fkey"  FOREIGN KEY ("schoolId")  REFERENCES "schools"("id")          ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "behavior_incidents_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "student_profiles"("userId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "behavior_incidents_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id")         ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "behavior_incidents_schoolId_occurredAt_idx"        ON "behavior_incidents"("schoolId", "occurredAt");
CREATE INDEX IF NOT EXISTS "behavior_incidents_studentId_occurredAt_idx"       ON "behavior_incidents"("studentId", "occurredAt");
CREATE INDEX IF NOT EXISTS "behavior_incidents_schoolId_severity_status_idx"   ON "behavior_incidents"("schoolId", "severity", "status");

-- ─── MTSSIntervention ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "mtss_interventions" (
  "id"              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  "schoolId"        UUID         NOT NULL,
  "studentId"       UUID         NOT NULL,
  "ownerId"         UUID,
  "tier"            INTEGER      NOT NULL,
  "domain"          VARCHAR(32)  NOT NULL,
  "goal"            TEXT         NOT NULL,
  "strategy"        TEXT         NOT NULL,
  "frequency"       VARCHAR(64),
  "startDate"       DATE         NOT NULL,
  "endDate"         DATE,
  "reviewCycleDays" INTEGER      NOT NULL DEFAULT 30,
  "status"          VARCHAR(16)  NOT NULL DEFAULT 'active',
  "progressNotes"   JSONB        NOT NULL DEFAULT '[]',
  "outcomeData"     JSONB        NOT NULL DEFAULT '{}',
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "mtss_interventions_schoolId_fkey"  FOREIGN KEY ("schoolId")  REFERENCES "schools"("id")              ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "mtss_interventions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "student_profiles"("userId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "mtss_interventions_ownerId_fkey"   FOREIGN KEY ("ownerId")   REFERENCES "users"("id")                ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "mtss_interventions_schoolId_tier_status_idx" ON "mtss_interventions"("schoolId", "tier", "status");
CREATE INDEX IF NOT EXISTS "mtss_interventions_studentId_status_idx"     ON "mtss_interventions"("studentId", "status");

-- ─── RiskScore — second composite index for studentId timeline queries ────────
CREATE INDEX IF NOT EXISTS "risk_scores_studentId_computedAt_idx" ON "risk_scores"("studentId", "computedAt");

-- ─── Counselor role row (idempotent) ──────────────────────────────────────────
-- Ensures the counselor role exists for tenants that pre-date the seed update.
-- Uses a deterministic uuid so the seed/profile lookup keys are stable.
INSERT INTO "roles" ("id", "schoolId", "name", "displayName", "description", "isSystem", "createdAt")
SELECT '00000000-0000-0000-0000-000000000025'::uuid, NULL, 'counselor', 'Counselor', 'School counselor / case manager — caseload access to risk + MTSS data.', true, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "roles" WHERE "name" = 'counselor' AND "schoolId" IS NULL);
