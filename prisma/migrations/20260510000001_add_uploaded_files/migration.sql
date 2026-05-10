-- Adds the UploadedFile model so /api/uploads can persist real upload
-- metadata. Previously the route called db.uploadedFile.create against a
-- model that did not exist in the schema; the call was silently caught
-- and the bytes were discarded.

CREATE TABLE "uploaded_files" (
  "id"              UUID             NOT NULL DEFAULT gen_random_uuid(),
  "schoolId"        UUID             NOT NULL,
  "uploadedBy"      UUID             NOT NULL,
  "filename"        VARCHAR(512)     NOT NULL,
  "mimeType"        VARCHAR(128)     NOT NULL,
  "sizeBytes"       BIGINT           NOT NULL,
  "storageProvider" VARCHAR(16)      NOT NULL DEFAULT 'local',
  "storageKey"      TEXT             NOT NULL,
  "url"             TEXT             NOT NULL,
  "isDeleted"       BOOLEAN          NOT NULL DEFAULT false,
  "createdAt"       TIMESTAMP(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "uploaded_files_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "uploaded_files_schoolId_createdAt_idx"
  ON "uploaded_files" ("schoolId", "createdAt");

CREATE INDEX "uploaded_files_uploadedBy_createdAt_idx"
  ON "uploaded_files" ("uploadedBy", "createdAt");
