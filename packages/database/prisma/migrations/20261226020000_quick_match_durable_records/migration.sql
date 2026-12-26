-- Additive migration for Quick Match durable records & game-only sessions (no romantic match required).

ALTER TABLE "together"."game_sessions"
  ALTER COLUMN "conversation_id" DROP NOT NULL;

CREATE TABLE IF NOT EXISTS "together"."quick_matches" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "game_type" TEXT NOT NULL,
  "player_one_id" UUID NOT NULL,
  "player_two_id" UUID NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'awaiting_confirmation',
  "player_one_confirmed_at" TIMESTAMPTZ,
  "player_two_confirmed_at" TIMESTAMPTZ,
  "game_session_id" UUID,
  "expires_at" TIMESTAMPTZ NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "quick_matches_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "quick_matches_game_session_id_fkey"
    FOREIGN KEY ("game_session_id") REFERENCES "together"."game_sessions"("id") ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "quick_matches_game_session_id_key"
  ON "together"."quick_matches"("game_session_id");

CREATE INDEX IF NOT EXISTS "quick_matches_status_expires_idx"
  ON "together"."quick_matches"("status", "expires_at");

CREATE INDEX IF NOT EXISTS "quick_matches_p1_status_idx"
  ON "together"."quick_matches"("player_one_id", "status");

CREATE INDEX IF NOT EXISTS "quick_matches_p2_status_idx"
  ON "together"."quick_matches"("player_two_id", "status");
