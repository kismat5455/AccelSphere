-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM (
  'DRAFT',
  'CONTEXT_GATHERING',
  'DIAGNOSING',
  'MAP_GENERATING',
  'ACTIVE',
  'COMPLETED',
  'ARCHIVED'
);

-- CreateTable
CREATE TABLE "learner_profiles" (
  "user_id" UUID NOT NULL,
  "display_name" TEXT NOT NULL,
  "experience_summary" TEXT,
  "weekly_minutes" INTEGER,
  "explanation_preference" TEXT,
  "constraints" TEXT,
  "profile_version" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "learner_profiles_pkey" PRIMARY KEY ("user_id"),
  CONSTRAINT "learner_profiles_weekly_minutes_check"
    CHECK ("weekly_minutes" IS NULL OR "weekly_minutes" BETWEEN 15 AND 10080),
  CONSTRAINT "learner_profiles_profile_version_check"
    CHECK ("profile_version" > 0)
);

-- CreateTable
CREATE TABLE "learning_goals" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "original_statement" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "success_outcome" TEXT NOT NULL,
  "motivation" TEXT,
  "target_date" DATE,
  "weekly_minutes" INTEGER,
  "current_context" TEXT,
  "status" "GoalStatus" NOT NULL DEFAULT 'DRAFT',
  "version" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "learning_goals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "learning_goals_weekly_minutes_check"
    CHECK ("weekly_minutes" IS NULL OR "weekly_minutes" BETWEEN 15 AND 10080),
  CONSTRAINT "learning_goals_version_check" CHECK ("version" > 0)
);

-- CreateIndex
CREATE INDEX "learning_goals_user_id_status_updated_at_idx"
  ON "learning_goals"("user_id", "status", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "learning_goals_user_id_created_at_idx"
  ON "learning_goals"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "learning_goals"
  ADD CONSTRAINT "learning_goals_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "learner_profiles"("user_id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Supabase exposes public-schema tables through its Data API. The web app uses
-- server-side Prisma instead, so deny direct anon/authenticated access by
-- enabling RLS without permissive policies.
ALTER TABLE "learner_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "learning_goals" ENABLE ROW LEVEL SECURITY;
