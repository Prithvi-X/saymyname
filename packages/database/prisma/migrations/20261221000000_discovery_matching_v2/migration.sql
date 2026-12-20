-- Additive migration: Discovery Matching V2 (Gender, InterestedIn, Intention Filter, Fairness Signals)
-- Safe for existing accounts: gender stays NULL and interested_in stays empty until user completes the 1-step prompt.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'GenderIdentity' AND n.nspname = 'profiles'
  ) THEN
    CREATE TYPE "profiles"."GenderIdentity" AS ENUM ('WOMAN', 'MAN', 'NON_BINARY');
  END IF;
END $$;

ALTER TABLE "profiles"."profiles"
  ADD COLUMN IF NOT EXISTS "gender" "profiles"."GenderIdentity",
  ADD COLUMN IF NOT EXISTS "show_gender_on_profile" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "pronouns" VARCHAR(24),
  ADD COLUMN IF NOT EXISTS "show_pronouns_on_profile" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "last_active_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "recent_impression_count" INTEGER NOT NULL DEFAULT 0;

-- Backfill published_at for already-published profiles so they do not falsely receive the 7-day new-user boost
UPDATE "profiles"."profiles"
SET "published_at" = COALESCE("published_at", "updated_at", "created_at")
WHERE "is_published" = true AND "published_at" IS NULL;

ALTER TABLE "profiles"."preference_settings"
  ADD COLUMN IF NOT EXISTS "interested_in" "profiles"."GenderIdentity"[] NOT NULL DEFAULT ARRAY[]::"profiles"."GenderIdentity"[],
  ADD COLUMN IF NOT EXISTS "strict_intention_filter" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "allowed_intentions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

CREATE INDEX IF NOT EXISTS "idx_profile_discovery_pool"
  ON "profiles"."profiles" ("is_published", "is_paused", "profile_status", "gender", "programme_family");

CREATE INDEX IF NOT EXISTS "idx_pref_show_in_discovery"
  ON "profiles"."preference_settings" ("show_in_discovery");
