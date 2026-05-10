CREATE TABLE IF NOT EXISTS "grades" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "schoolId" UUID NOT NULL,
  "courseId" UUID NOT NULL,
  "assignmentId" UUID,
  "submissionId" UUID,
  "studentId" UUID NOT NULL,
  "scorerId" UUID,
  "score" DECIMAL(6,2) NOT NULL,
  "pointsPossible" DECIMAL(6,2) NOT NULL,
  "letterGrade" VARCHAR(4),
  "feedback" TEXT,
  "status" VARCHAR(16) NOT NULL DEFAULT 'draft',
  "postedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "grades_schoolId_courseId_studentId_idx" ON "grades"("schoolId", "courseId", "studentId");
CREATE INDEX IF NOT EXISTS "grades_assignmentId_studentId_idx" ON "grades"("assignmentId", "studentId");
CREATE INDEX IF NOT EXISTS "grades_submissionId_idx" ON "grades"("submissionId");
