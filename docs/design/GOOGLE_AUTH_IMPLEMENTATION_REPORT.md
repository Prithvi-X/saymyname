# Google Authentication Integration — Implementation Report

**Repository:** `I:\saymyname`  
**Branch:** `design/pixel-signal-foundation`  
**Base Commit Examined:** `efe9c3b` (`043ab5e` + Living Field UI fixes; **zero commits, pushes, merges, or deployments performed**)

---

## 1. Existing Architecture Inspected & Alignment

- Inspected `packages/database/prisma/schema.prisma`, `packages/validation/src/eligibility.ts`, `services/api/src/modules/identity/{identity.controller,identity.service,security/crypto.service,dto/identity.dto}.ts`, `apps/web/middleware.ts`, `apps/web/lib/{server-bff,api,auth-context,onboarding-helpers,return-path}.ts`, `apps/web/app/login/page.tsx`, `apps/web/app/onboarding/page.tsx`, and `apps/web/app/(app)/profile/page.tsx`.
- Formalized the scoped policy update in [ADR-026](../decisions/ADR-026-google-oidc-auth-and-account-linking.md) so Google OIDC coexists with all `ADR-018` cookie/CSRF/OTP invariants and `ADR-019` institutional BS email restrictions.

---

## 2. Database & Backend Implementation

- **Prisma Schema & Migration:** Added `ExternalIdentity` (`@@unique([provider, providerSubject])`, `@@unique([accountId, provider])`) and single-use `OAuthTransaction` in [schema.prisma](file:///i:/saymyname/packages/database/prisma/schema.prisma) plus additive SQL migration [20261213000000_google_oauth_external_identities/migration.sql](file:///i:/saymyname/packages/database/prisma/migrations/20261213000000_google_oauth_external_identities/migration.sql). Preserved nullable `Account.passwordHash` (`null` for Google-created accounts; never fake passwords).
- **Shared Contracts:** Added `AccountAuthMethodsDto` cleanly onto `SafeAccountMeDto` in [packages/contracts/src/dtos/index.ts](file:///i:/saymyname/packages/contracts/src/dtos/index.ts).
- **NestJS Identity Modules:**
  - [google-oauth.config.ts](file:///i:/saymyname/services/api/src/modules/identity/google-oauth.config.ts): Validated configuration loader keeping Google OAuth safely disabled unless `GOOGLE_OAUTH_ENABLED="true"` and valid credentials/redirect URI are set.
  - [google-oidc-verifier.ts](file:///i:/saymyname/services/api/src/modules/identity/google-oidc-verifier.ts): Server-side `https://oauth2.googleapis.com/token` code+PKCE exchange and `jose` JWKS cryptographic ID token validation (`iss`, `aud`, `azp`, `exp`, `iat`, `nonce`, `sub`, `email_verified === true`).
  - [google-oauth.service.ts](file:///i:/saymyname/services/api/src/modules/identity/google-oauth.service.ts): Rate-limited initiation/callback/signup/link/unlink/set-password flows with single-use `state` & PKCE consumption, login-CSRF `txBindingToken` validation, strict no-email-merge identity resolution, and step-up password checks.
  - [identity.controller.ts](file:///i:/saymyname/services/api/src/modules/identity/identity.controller.ts), [identity.service.ts](file:///i:/saymyname/services/api/src/modules/identity/identity.service.ts), and [identity.dto.ts](file:///i:/saymyname/services/api/src/modules/identity/dto/identity.dto.ts): Exposed `google/status`, `google/start`, `google/link/start`, `google/callback`, `google/signup-status`, `google/complete-signup`, `google/unlink`, and `credentials/set-password`; shared session issuance and `authMethods` metadata.

---

## 3. Next.js BFF & Frontend Implementation

- **BFF Cookie Routes:** Added `apps/web/app/api/auth/google/{status,start,callback,signup-status,complete-signup,unlink}/route.ts`, `apps/web/app/api/auth/set-password/route.ts`, and helper functions in [server-bff.ts](file:///i:/saymyname/apps/web/lib/server-bff.ts) + [api.ts](file:///i:/saymyname/apps/web/lib/api.ts) + [google-auth-helpers.ts](file:///i:/saymyname/apps/web/lib/google-auth-helpers.ts).
- **Official Google UI Integration:**
  - [GoogleSignInButton.tsx](file:///i:/saymyname/apps/web/components/auth/GoogleSignInButton.tsx): Dark `#131314` / `#8E918F` / `#E3E3E3` official Google SVG emblem button.
  - [login/page.tsx](file:///i:/saymyname/apps/web/app/login/page.tsx): Feature-gated Google Sign-In button below Cobalt primary Sign In + non-leaky OAuth error display.
  - [StepAccountForm.tsx](file:///i:/saymyname/apps/web/components/onboarding/StepAccountForm.tsx) & [onboarding/page.tsx](file:///i:/saymyname/apps/web/app/onboarding/page.tsx): Feature-gated `Continue with Google` entry, institutional IITM BS email confirmation step for verified Google users, `?from=signin` messaging for unseen Google accounts, and seamless Step 02 OTP resume.
  - [AccountSecuritySection.tsx](file:///i:/saymyname/apps/web/components/profile/AccountSecuritySection.tsx), [LivePreviewAndModals.tsx](file:///i:/saymyname/apps/web/components/profile/LivePreviewAndModals.tsx), and [profile/page.tsx](file:///i:/saymyname/apps/web/app/(app)/profile/page.tsx): Explicit step-up `ConnectGoogleDialog`, guarded `UnlinkGoogleDialog` (disabled unless `hasPassword === true`), and `SetAccountPasswordDialog` for Google-only accounts.

---

## 4. Environment, Credentials & Git State

- Added safe placeholder keys to [.env.example](file:///i:/saymyname/.env.example) (`GOOGLE_OAUTH_ENABLED="false"`).
- **Confirmed Local Status:** Prisma migration `20261213000000_google_oauth_external_identities` is applied cleanly on isolated local PostgreSQL (`localhost:5433/saymyname_dev`, `11/11` migrations up to date). Neither `.env.local` nor `services/api/.env.local` yet contains Google Cloud OAuth 2.0 Web Client credentials (`GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET`), so `GOOGLE_OAUTH_ENABLED` stays safely `false` and the buttons remain hidden until those OAuth credentials from GCP project `saymyname-5ffe8` are added per [GOOGLE_CLOUD_CONSOLE_SETUP.md](./GOOGLE_CLOUD_CONSOLE_SETUP.md) and `@saymyname/api` is restarted.
- **Git & Deployment:** No commits, pushes, merges, or deployments occurred. Zero credentials or secrets were written or committed.
