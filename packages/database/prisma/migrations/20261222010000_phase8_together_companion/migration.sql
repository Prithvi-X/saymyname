-- Additive migration: Phase 8 Together Companion Space
-- Safe for existing data. Zero-surveillance design (no GPS/online/typing telemetry).

CREATE TABLE IF NOT EXISTS "together"."relationship_countdowns" (
  "relationship_id" UUID NOT NULL,
  "title" VARCHAR(80) NOT NULL,
  "target_date" TIMESTAMPTZ NOT NULL,
  "updated_by_user_id" UUID NOT NULL,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "relationship_countdowns_pkey" PRIMARY KEY ("relationship_id"),
  CONSTRAINT "relationship_countdowns_relationship_id_fkey"
    FOREIGN KEY ("relationship_id") REFERENCES "together"."relationship_spaces"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "together"."daily_prompt_responses" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "relationship_id" UUID NOT NULL,
  "utc_day_key" TEXT NOT NULL,
  "prompt_id" TEXT NOT NULL,
  "user_id" UUID NOT NULL,
  "answer_text" VARCHAR(400) NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "daily_prompt_responses_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "daily_prompt_unique_rel_day_user" UNIQUE ("relationship_id", "utc_day_key", "user_id"),
  CONSTRAINT "daily_prompt_responses_relationship_id_fkey"
    FOREIGN KEY ("relationship_id") REFERENCES "together"."relationship_spaces"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "together"."relationship_memories" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "relationship_id" UUID NOT NULL,
  "author_user_id" UUID NOT NULL,
  "title" VARCHAR(80) NOT NULL,
  "caption" VARCHAR(300),
  "memory_date" DATE NOT NULL,
  "r2_object_key" TEXT,
  "deleted_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "relationship_memories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "relationship_memories_relationship_id_fkey"
    FOREIGN KEY ("relationship_id") REFERENCES "together"."relationship_spaces"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "relationship_memories_idx"
  ON "together"."relationship_memories" ("relationship_id", "deleted_at", "memory_date");

CREATE TABLE IF NOT EXISTS "together"."relationship_bucket_items" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "relationship_id" UUID NOT NULL,
  "author_user_id" UUID NOT NULL,
  "title" VARCHAR(120) NOT NULL,
  "is_completed" BOOLEAN NOT NULL DEFAULT false,
  "completed_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "relationship_bucket_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "relationship_bucket_items_relationship_id_fkey"
    FOREIGN KEY ("relationship_id") REFERENCES "together"."relationship_spaces"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "relationship_bucket_items_idx"
  ON "together"."relationship_bucket_items" ("relationship_id", "is_completed");

CREATE TABLE IF NOT EXISTS "together"."scheduled_notes" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "relationship_id" UUID NOT NULL,
  "author_user_id" UUID NOT NULL,
  "recipient_user_id" UUID NOT NULL,
  "title" VARCHAR(80) NOT NULL,
  "body" VARCHAR(1000) NOT NULL,
  "unlock_at" TIMESTAMPTZ NOT NULL,
  "opened_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "scheduled_notes_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "scheduled_notes_relationship_id_fkey"
    FOREIGN KEY ("relationship_id") REFERENCES "together"."relationship_spaces"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "scheduled_notes_rel_unlock_idx"
  ON "together"."scheduled_notes" ("relationship_id", "unlock_at");
