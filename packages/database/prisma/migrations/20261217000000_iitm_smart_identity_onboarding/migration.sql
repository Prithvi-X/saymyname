-- Additive provenance and smart identity onboarding columns (non-destructive)
ALTER TABLE "identity"."accounts"
    ADD COLUMN IF NOT EXISTS "email_verification_method" TEXT;

ALTER TABLE "identity"."external_identities"
    ADD COLUMN IF NOT EXISTS "hosted_domain" TEXT;

ALTER TABLE "identity"."oauth_transactions"
    ADD COLUMN IF NOT EXISTS "hosted_domain" TEXT,
    ADD COLUMN IF NOT EXISTS "birthday_permission_status" TEXT,
    ADD COLUMN IF NOT EXISTS "dob_source" TEXT;

ALTER TABLE "identity"."account_eligibility"
    ADD COLUMN IF NOT EXISTS "programme_source" TEXT,
    ADD COLUMN IF NOT EXISTS "admission_year" INTEGER,
    ADD COLUMN IF NOT EXISTS "entry_term" TEXT,
    ADD COLUMN IF NOT EXISTS "cohort_source" TEXT,
    ADD COLUMN IF NOT EXISTS "email_parser_version" TEXT,
    ADD COLUMN IF NOT EXISTS "dob_source" TEXT,
    ADD COLUMN IF NOT EXISTS "dob_permission_status" TEXT,
    ADD COLUMN IF NOT EXISTS "credential_source" TEXT,
    ADD COLUMN IF NOT EXISTS "credential_verified_at" TIMESTAMPTZ;
