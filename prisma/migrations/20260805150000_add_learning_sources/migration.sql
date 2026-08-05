-- CreateEnum
CREATE TYPE "SourceKind" AS ENUM ('TEXT', 'PDF');

-- CreateEnum
CREATE TYPE "SourceStatus" AS ENUM ('PROCESSING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "SourceFailureCode" AS ENUM (
  'INVALID_PDF',
  'ENCRYPTED_PDF',
  'IMAGE_ONLY',
  'TOO_LARGE',
  'EXTRACTION_FAILED'
);

-- CreateTable
CREATE TABLE "learning_sources" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "goal_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "kind" "SourceKind" NOT NULL,
  "status" "SourceStatus" NOT NULL DEFAULT 'PROCESSING',
  "title" TEXT NOT NULL,
  "original_filename" TEXT,
  "mime_type" TEXT,
  "storage_path" TEXT,
  "size_bytes" INTEGER,
  "text_content" TEXT,
  "extracted_text" TEXT,
  "page_count" INTEGER,
  "failure_code" "SourceFailureCode",
  "failure_message" TEXT,
  "processed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "learning_sources_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "learning_sources_storage_path_key" UNIQUE ("storage_path"),
  CONSTRAINT "learning_sources_size_bytes_check"
    CHECK ("size_bytes" IS NULL OR "size_bytes" BETWEEN 0 AND 6291456),
  CONSTRAINT "learning_sources_page_count_check"
    CHECK ("page_count" IS NULL OR "page_count" > 0),
  CONSTRAINT "learning_sources_content_shape_check" CHECK (
    ("kind" = 'TEXT' AND "text_content" IS NOT NULL AND "storage_path" IS NULL)
    OR
    ("kind" = 'PDF' AND "text_content" IS NULL AND "storage_path" IS NOT NULL)
  )
);

-- CreateIndex
CREATE INDEX "learning_sources_goal_id_created_at_idx"
  ON "learning_sources"("goal_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "learning_sources_user_id_status_idx"
  ON "learning_sources"("user_id", "status");

-- AddForeignKey
ALTER TABLE "learning_sources"
  ADD CONSTRAINT "learning_sources_goal_id_fkey"
  FOREIGN KEY ("goal_id") REFERENCES "learning_goals"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "learning_sources" ENABLE ROW LEVEL SECURITY;

-- Storage policies for the private `learning-sources` bucket. Object paths are
-- always `{auth.uid()}/{goalId}/{sourceId}/{filename}`. Application metadata
-- remains server-only through Prisma; Storage operations use the learner JWT.
CREATE POLICY "learning_sources_insert_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'learning-sources'
  AND (storage.foldername(name))[1] = (select auth.uid()::text)
);

CREATE POLICY "learning_sources_select_own"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'learning-sources'
  AND owner_id = (select auth.uid()::text)
  AND (storage.foldername(name))[1] = (select auth.uid()::text)
);

CREATE POLICY "learning_sources_delete_own"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'learning-sources'
  AND owner_id = (select auth.uid()::text)
  AND (storage.foldername(name))[1] = (select auth.uid()::text)
);
