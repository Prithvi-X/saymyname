-- CreateTable
CREATE TABLE "identity"."external_identities" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_subject" TEXT NOT NULL,
    "provider_email" TEXT,
    "provider_email_verified" BOOLEAN NOT NULL DEFAULT false,
    "linked_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "external_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."oauth_transactions" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'google',
    "intent" TEXT,
    "token_hash" TEXT NOT NULL,
    "binding_hash" TEXT,
    "nonce_hash" TEXT,
    "code_verifier" TEXT,
    "return_path" TEXT,
    "actor_account_id" UUID,
    "provider_subject" TEXT,
    "provider_email" TEXT,
    "provider_email_verified" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "consumed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "external_identities_provider_subject_key" ON "identity"."external_identities"("provider", "provider_subject");

-- CreateIndex
CREATE UNIQUE INDEX "external_identities_account_provider_key" ON "identity"."external_identities"("account_id", "provider");

-- CreateIndex
CREATE INDEX "external_identities_account_id_idx" ON "identity"."external_identities"("account_id");

-- CreateIndex
CREATE UNIQUE INDEX "oauth_transactions_token_hash_key" ON "identity"."oauth_transactions"("token_hash");

-- CreateIndex
CREATE INDEX "oauth_transactions_kind_expires_idx" ON "identity"."oauth_transactions"("kind", "expires_at");

-- CreateIndex
CREATE INDEX "oauth_transactions_actor_expires_idx" ON "identity"."oauth_transactions"("actor_account_id", "expires_at");

-- AddForeignKey
ALTER TABLE "identity"."external_identities" ADD CONSTRAINT "external_identities_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "identity"."accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
