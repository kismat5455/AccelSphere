CREATE TYPE "DiagnosticStatus" AS ENUM ('ACTIVE','READY','COMPLETED','ABANDONED');
CREATE TYPE "DiagnosticRole" AS ENUM ('USER','ASSISTANT');
CREATE TYPE "FindingKind" AS ENUM ('STRENGTH','SURFACE_GAP','PREREQUISITE','ROOT_CAUSE','UNCERTAINTY');
CREATE TYPE "LearningMapStatus" AS ENUM ('GENERATING','READY','FAILED','SUPERSEDED');
CREATE TYPE "MapNodeType" AS ENUM ('CURRENT','STRENGTH','PREREQUISITE','GAP','STEP','GOAL');
CREATE TYPE "MapNodeStatus" AS ENUM ('MASTERED','READY','LOCKED','OPTIONAL','TARGET');
CREATE TYPE "MapEdgeRelation" AS ENUM ('PREREQUISITE','UNLOCKS');
CREATE TYPE "ModuleStatus" AS ENUM ('GENERATING','READY','FAILED','COMPLETED');
CREATE TYPE "ActivityType" AS ENUM ('EXERCISE','PROJECT','REFLECTION','TEACH_BACK');
CREATE TYPE "SubmissionResult" AS ENUM ('PENDING','NEEDS_WORK','DEMONSTRATED','FAILED');

CREATE TABLE "diagnostic_sessions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "goal_id" UUID NOT NULL, "user_id" UUID NOT NULL,
  "status" "DiagnosticStatus" NOT NULL DEFAULT 'ACTIVE', "question_count" SMALLINT NOT NULL DEFAULT 0 CHECK ("question_count" BETWEEN 0 AND 8),
  "uncertainty_score" SMALLINT NOT NULL DEFAULT 100 CHECK ("uncertainty_score" BETWEEN 0 AND 100), "initial_hypothesis" JSONB,
  "coverage" JSONB NOT NULL DEFAULT '{}', "diagnosis_summary" TEXT, "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version" > 0), "prompt_version" TEXT NOT NULL,
  "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "completed_at" TIMESTAMPTZ(3), "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "diagnostic_sessions_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "learning_goals"("id") ON DELETE CASCADE
);
CREATE UNIQUE INDEX "diagnostic_sessions_one_open_goal" ON "diagnostic_sessions"("goal_id") WHERE "status" IN ('ACTIVE','READY');
CREATE INDEX "diagnostic_sessions_goal_id_status_idx" ON "diagnostic_sessions"("goal_id","status");
CREATE INDEX "diagnostic_sessions_user_id_updated_at_idx" ON "diagnostic_sessions"("user_id","updated_at" DESC);

CREATE TABLE "diagnostic_messages" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "session_id" UUID NOT NULL, "user_id" UUID NOT NULL, "sequence" INTEGER NOT NULL CHECK ("sequence" >= 0),
  "role" "DiagnosticRole" NOT NULL, "content" TEXT NOT NULL CHECK (char_length("content") BETWEEN 1 AND 4000), "question_intent" TEXT,
  "idempotency_key" TEXT, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "diagnostic_messages_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "diagnostic_sessions"("id") ON DELETE CASCADE,
  CONSTRAINT "diagnostic_messages_session_id_sequence_key" UNIQUE ("session_id","sequence"), CONSTRAINT "diagnostic_messages_session_id_idempotency_key_key" UNIQUE ("session_id","idempotency_key")
);
CREATE INDEX "diagnostic_messages_user_id_created_at_idx" ON "diagnostic_messages"("user_id","created_at");

CREATE TABLE "diagnosis_findings" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "goal_id" UUID NOT NULL, "user_id" UUID NOT NULL, "kind" "FindingKind" NOT NULL, "concept_key" TEXT NOT NULL,
  "label" TEXT NOT NULL, "explanation" TEXT NOT NULL, "confidence" SMALLINT NOT NULL CHECK ("confidence" BETWEEN 0 AND 100), "importance" SMALLINT NOT NULL CHECK ("importance" BETWEEN 0 AND 100),
  "evidence_refs" JSONB NOT NULL DEFAULT '[]', "caused_by_finding_id" UUID, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "diagnosis_findings_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "learning_goals"("id") ON DELETE CASCADE,
  CONSTRAINT "diagnosis_findings_caused_by_finding_id_fkey" FOREIGN KEY ("caused_by_finding_id") REFERENCES "diagnosis_findings"("id") ON DELETE SET NULL,
  CONSTRAINT "diagnosis_findings_goal_id_concept_key_kind_key" UNIQUE ("goal_id","concept_key","kind")
);
CREATE INDEX "diagnosis_findings_user_id_goal_id_idx" ON "diagnosis_findings"("user_id","goal_id"); CREATE INDEX "diagnosis_findings_caused_by_finding_id_idx" ON "diagnosis_findings"("caused_by_finding_id");

CREATE TABLE "learning_maps" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "goal_id" UUID NOT NULL, "user_id" UUID NOT NULL, "version" INTEGER NOT NULL CHECK ("version" > 0), "status" "LearningMapStatus" NOT NULL DEFAULT 'GENERATING',
  "summary" TEXT, "estimated_minutes" INTEGER CHECK ("estimated_minutes" >= 0), "recommended_node_key" TEXT, "prompt_version" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "learning_maps_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "learning_goals"("id") ON DELETE CASCADE, CONSTRAINT "learning_maps_goal_id_version_key" UNIQUE ("goal_id","version")
);
CREATE INDEX "learning_maps_user_id_status_idx" ON "learning_maps"("user_id","status");

CREATE TABLE "learning_map_nodes" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "map_id" UUID NOT NULL, "node_key" TEXT NOT NULL, "type" "MapNodeType" NOT NULL, "status" "MapNodeStatus" NOT NULL,
  "label" TEXT NOT NULL, "purpose" TEXT NOT NULL, "rationale" TEXT NOT NULL, "priority" SMALLINT NOT NULL CHECK ("priority" BETWEEN 0 AND 100), "estimated_minutes" INTEGER CHECK ("estimated_minutes" >= 0),
  "layer" INTEGER NOT NULL CHECK ("layer" >= 0), "order_in_layer" INTEGER NOT NULL CHECK ("order_in_layer" >= 0),
  CONSTRAINT "learning_map_nodes_map_id_fkey" FOREIGN KEY ("map_id") REFERENCES "learning_maps"("id") ON DELETE CASCADE, CONSTRAINT "learning_map_nodes_map_id_node_key_key" UNIQUE ("map_id","node_key")
);
CREATE INDEX "learning_map_nodes_map_id_layer_order_in_layer_idx" ON "learning_map_nodes"("map_id","layer","order_in_layer");

CREATE TABLE "learning_map_edges" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "map_id" UUID NOT NULL, "source_node_id" UUID NOT NULL, "target_node_id" UUID NOT NULL, "relation" "MapEdgeRelation" NOT NULL, "label" TEXT,
  CONSTRAINT "learning_map_edges_map_id_fkey" FOREIGN KEY ("map_id") REFERENCES "learning_maps"("id") ON DELETE CASCADE,
  CONSTRAINT "learning_map_edges_source_node_id_fkey" FOREIGN KEY ("source_node_id") REFERENCES "learning_map_nodes"("id") ON DELETE CASCADE,
  CONSTRAINT "learning_map_edges_target_node_id_fkey" FOREIGN KEY ("target_node_id") REFERENCES "learning_map_nodes"("id") ON DELETE CASCADE,
  CONSTRAINT "learning_map_edges_map_id_source_node_id_target_node_id_relation_key" UNIQUE ("map_id","source_node_id","target_node_id","relation"), CHECK ("source_node_id" <> "target_node_id")
);
CREATE INDEX "learning_map_edges_source_node_id_idx" ON "learning_map_edges"("source_node_id"); CREATE INDEX "learning_map_edges_target_node_id_idx" ON "learning_map_edges"("target_node_id");

CREATE TABLE "learning_modules" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "goal_id" UUID NOT NULL, "user_id" UUID NOT NULL, "map_node_id" UUID NOT NULL UNIQUE, "title" TEXT NOT NULL, "purpose" TEXT NOT NULL,
  "prerequisites" JSONB NOT NULL DEFAULT '[]', "outcomes" JSONB NOT NULL DEFAULT '[]', "content" JSONB NOT NULL DEFAULT '[]', "status" "ModuleStatus" NOT NULL DEFAULT 'GENERATING', "prompt_version" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "learning_modules_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "learning_goals"("id") ON DELETE CASCADE,
  CONSTRAINT "learning_modules_map_node_id_fkey" FOREIGN KEY ("map_node_id") REFERENCES "learning_map_nodes"("id") ON DELETE CASCADE
);
CREATE INDEX "learning_modules_user_id_goal_id_idx" ON "learning_modules"("user_id","goal_id");

CREATE TABLE "learning_activities" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "module_id" UUID NOT NULL, "type" "ActivityType" NOT NULL, "position" INTEGER NOT NULL CHECK ("position" >= 0), "title" TEXT NOT NULL,
  "prompt" TEXT NOT NULL, "rubric" JSONB NOT NULL DEFAULT '[]', "required" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "learning_activities_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "learning_modules"("id") ON DELETE CASCADE, CONSTRAINT "learning_activities_module_id_position_key" UNIQUE ("module_id","position")
);
CREATE INDEX "learning_activities_module_id_type_idx" ON "learning_activities"("module_id","type");

CREATE TABLE "activity_submissions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "activity_id" UUID NOT NULL, "user_id" UUID NOT NULL, "attempt" INTEGER NOT NULL CHECK ("attempt" > 0), "response_text" TEXT NOT NULL,
  "evaluation" JSONB, "result" "SubmissionResult" NOT NULL DEFAULT 'PENDING', "idempotency_key" TEXT NOT NULL, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "activity_submissions_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "learning_activities"("id") ON DELETE CASCADE,
  CONSTRAINT "activity_submissions_activity_id_user_id_attempt_key" UNIQUE ("activity_id","user_id","attempt"), CONSTRAINT "activity_submissions_user_id_idempotency_key_key" UNIQUE ("user_id","idempotency_key")
);
CREATE INDEX "activity_submissions_activity_id_created_at_idx" ON "activity_submissions"("activity_id","created_at");

ALTER TABLE "diagnostic_sessions" ENABLE ROW LEVEL SECURITY; ALTER TABLE "diagnostic_messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "diagnosis_findings" ENABLE ROW LEVEL SECURITY; ALTER TABLE "learning_maps" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "learning_map_nodes" ENABLE ROW LEVEL SECURITY; ALTER TABLE "learning_map_edges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "learning_modules" ENABLE ROW LEVEL SECURITY; ALTER TABLE "learning_activities" ENABLE ROW LEVEL SECURITY; ALTER TABLE "activity_submissions" ENABLE ROW LEVEL SECURITY;
