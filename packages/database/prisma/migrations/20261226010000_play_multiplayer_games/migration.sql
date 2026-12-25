-- Additive, non-destructive migration for SayMyName PLAY (Phases 2-3):
-- Extends together.game_sessions and adds together.game_moves & together.game_invitations.

ALTER TABLE "together"."game_sessions"
  ADD COLUMN IF NOT EXISTS "game_type" TEXT,
  ADD COLUMN IF NOT EXISTS "mode" TEXT NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS "current_turn_account_id" UUID,
  ADD COLUMN IF NOT EXISTS "state_version" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "result" TEXT,
  ADD COLUMN IF NOT EXISTS "origin_conversation_id" UUID,
  ADD COLUMN IF NOT EXISTS "expires_at" TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS "game_sessions_status_created_idx"
  ON "together"."game_sessions"("session_status", "created_at");

CREATE TABLE IF NOT EXISTS "together"."game_moves" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "game_session_id" UUID NOT NULL,
  "sequence" INTEGER NOT NULL,
  "account_id" UUID NOT NULL,
  "client_move_id" TEXT NOT NULL,
  "move_payload" JSONB NOT NULL,
  "accepted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "game_moves_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "game_moves_game_session_id_fkey"
    FOREIGN KEY ("game_session_id") REFERENCES "together"."game_sessions"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "game_moves_session_seq_key"
  ON "together"."game_moves"("game_session_id", "sequence");

CREATE UNIQUE INDEX IF NOT EXISTS "game_moves_session_client_move_key"
  ON "together"."game_moves"("game_session_id", "client_move_id");

CREATE TABLE IF NOT EXISTS "together"."game_invitations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "inviter_account_id" UUID NOT NULL,
  "invitee_account_id" UUID NOT NULL,
  "game_type" TEXT NOT NULL,
  "conversation_id" UUID,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "game_session_id" UUID,
  "expires_at" TIMESTAMPTZ NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "responded_at" TIMESTAMPTZ,
  CONSTRAINT "game_invitations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "game_invitations_game_session_id_fkey"
    FOREIGN KEY ("game_session_id") REFERENCES "together"."game_sessions"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "game_invitations_invitee_status_idx"
  ON "together"."game_invitations"("invitee_account_id", "status");

CREATE INDEX IF NOT EXISTS "game_invitations_inviter_status_idx"
  ON "together"."game_invitations"("inviter_account_id", "status");
