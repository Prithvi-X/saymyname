-- Additive migration: Phase 7 Billing & Server-Authoritative Entitlements
-- Feature-flagged OFF by default (BILLING_ENABLED=false). Zero impact on existing data.

CREATE SCHEMA IF NOT EXISTS "billing";

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'PlanCode' AND n.nspname = 'billing') THEN
    CREATE TYPE "billing"."PlanCode" AS ENUM (
      'NOTE_SINGLE',
      'NOTE_PACK_3',
      'PLUS_WEEKEND',
      'PLUS_MONTHLY',
      'PLUS_TERM',
      'TOGETHER_MONTHLY',
      'TOGETHER_TERM'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'BillingOrderStatus' AND n.nspname = 'billing') THEN
    CREATE TYPE "billing"."BillingOrderStatus" AS ENUM ('CREATED', 'PAID', 'FAILED', 'REFUNDED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'SubscriptionStatus' AND n.nspname = 'billing') THEN
    CREATE TYPE "billing"."SubscriptionStatus" AS ENUM ('ACTIVE', 'CANCEL_AT_PERIOD_END', 'EXPIRED', 'CANCELLED');
  END IF;
END $$;

ALTER TABLE "profiles"."preference_settings"
  ADD COLUMN IF NOT EXISTS "quiet_browse_enabled" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "billing"."billing_orders" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "plan_code" "billing"."PlanCode" NOT NULL,
  "amount_paise" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "status" "billing"."BillingOrderStatus" NOT NULL DEFAULT 'CREATED',
  "provider" TEXT NOT NULL DEFAULT 'RAZORPAY',
  "provider_order_id" TEXT NOT NULL,
  "provider_payment_id" TEXT,
  "idempotency_key" TEXT NOT NULL,
  "relationship_id" UUID,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "paid_at" TIMESTAMPTZ,
  CONSTRAINT "billing_orders_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "billing_orders_provider_order_id_key" UNIQUE ("provider_order_id"),
  CONSTRAINT "billing_orders_provider_payment_id_key" UNIQUE ("provider_payment_id"),
  CONSTRAINT "billing_orders_idempotency_key_key" UNIQUE ("idempotency_key")
);

CREATE INDEX IF NOT EXISTS "billing_orders_user_status_idx"
  ON "billing"."billing_orders" ("user_id", "status", "created_at");

CREATE TABLE IF NOT EXISTS "billing"."user_subscriptions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "plan_code" "billing"."PlanCode" NOT NULL,
  "tier" TEXT NOT NULL,
  "status" "billing"."SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
  "starts_at" TIMESTAMPTZ NOT NULL,
  "expires_at" TIMESTAMPTZ NOT NULL,
  "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
  "cancelled_at" TIMESTAMPTZ,
  "provider_subscription_id" TEXT,
  "source_order_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "user_subscriptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_subscriptions_provider_subscription_id_key" UNIQUE ("provider_subscription_id")
);

CREATE INDEX IF NOT EXISTS "user_subscriptions_user_status_idx"
  ON "billing"."user_subscriptions" ("user_id", "status", "expires_at");

CREATE TABLE IF NOT EXISTS "billing"."together_entitlement_shares" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "subscription_id" UUID NOT NULL,
  "relationship_id" UUID NOT NULL,
  "payer_user_id" UUID NOT NULL,
  "beneficiary_user_id" UUID NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "revoked_at" TIMESTAMPTZ,
  "revoke_reason" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "together_entitlement_shares_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "together_entitlement_shares_subscription_id_fkey"
    FOREIGN KEY ("subscription_id") REFERENCES "billing"."user_subscriptions"("id") ON DELETE CASCADE
);

-- Prevent duplicate active shares for the same relationship
CREATE UNIQUE INDEX IF NOT EXISTS "together_shares_unique_active_relationship"
  ON "billing"."together_entitlement_shares" ("relationship_id")
  WHERE "active" = true;

CREATE INDEX IF NOT EXISTS "together_shares_relationship_active_idx"
  ON "billing"."together_entitlement_shares" ("relationship_id", "active");

CREATE INDEX IF NOT EXISTS "together_shares_beneficiary_active_idx"
  ON "billing"."together_entitlement_shares" ("beneficiary_user_id", "active");

CREATE TABLE IF NOT EXISTS "billing"."consumable_wallets" (
  "user_id" UUID NOT NULL,
  "priority_notes_balance" INTEGER NOT NULL DEFAULT 0,
  "free_note_used_week_key" TEXT,
  "free_reveal_used_week_key" TEXT,
  "free_rewind_used_week_key" TEXT,
  "is_founding_member" BOOLEAN NOT NULL DEFAULT false,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "consumable_wallets_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE IF NOT EXISTS "billing"."billing_webhook_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "provider" TEXT NOT NULL DEFAULT 'RAZORPAY',
  "provider_event_id" TEXT NOT NULL,
  "event_type" TEXT NOT NULL,
  "payload_hash" TEXT NOT NULL,
  "processed_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "billing_webhook_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "billing_webhook_events_provider_event_id_key" UNIQUE ("provider_event_id")
);
