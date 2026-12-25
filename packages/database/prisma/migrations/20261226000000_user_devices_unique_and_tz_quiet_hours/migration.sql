-- Safe, non-destructive migration for Phase 6.5:
-- 1. Deduplicate any duplicate (account_id, device_token) rows before adding unique index.
-- 2. Add IANA timezone column to platform.notification_preferences (default 'UTC').
-- 3. Create platform.push_receipt_tickets for Expo Push receipt reconciliation.

DELETE FROM "platform"."user_devices" a
USING "platform"."user_devices" b
WHERE a."account_id" = b."account_id"
  AND a."device_token" = b."device_token"
  AND (
    a."updated_at" < b."updated_at"
    OR (a."updated_at" = b."updated_at" AND a."id" < b."id")
  );

CREATE UNIQUE INDEX IF NOT EXISTS "user_devices_account_token_key"
  ON "platform"."user_devices"("account_id", "device_token");

CREATE INDEX IF NOT EXISTS "user_devices_token_active_idx"
  ON "platform"."user_devices"("device_token", "is_active");

ALTER TABLE "platform"."notification_preferences"
  ADD COLUMN IF NOT EXISTS "timezone" TEXT NOT NULL DEFAULT 'UTC';

CREATE TABLE IF NOT EXISTS "platform"."push_receipt_tickets" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "ticket_id" TEXT NOT NULL,
  "device_id" UUID NOT NULL,
  "account_id" UUID NOT NULL,
  "kind" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "retry_count" INTEGER NOT NULL DEFAULT 0,
  "next_poll_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_error_code" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolved_at" TIMESTAMPTZ,
  CONSTRAINT "push_receipt_tickets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "push_receipt_tickets_ticket_id_key"
  ON "platform"."push_receipt_tickets"("ticket_id");

CREATE INDEX IF NOT EXISTS "push_receipt_tickets_poll_idx"
  ON "platform"."push_receipt_tickets"("status", "next_poll_at");

CREATE INDEX IF NOT EXISTS "push_receipt_tickets_account_idx"
  ON "platform"."push_receipt_tickets"("account_id", "status");
