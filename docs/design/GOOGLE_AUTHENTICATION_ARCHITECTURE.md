# Google Authentication Architecture

**Product:** SayMyName.in (`THE INTERVAL: PIXEL SIGNAL`)  
**Decision Reference:** [ADR-026](../decisions/ADR-026-google-oidc-auth-and-account-linking.md)  
**Scope:** End-to-end Google OpenID Connect (OAuth 2.0 Authorization Code + S256 PKCE) across PostgreSQL/Prisma, NestJS `@saymyname/api`, Next.js BFF `@saymyname/web`, and Pixel Signal UI.

---

## 1. System Boundary & Data Flow

Google authentication acts **strictly as an authentication identity assertion**, never as proof of age (18+) or IIT Madras non-campus BS enrolment.

### Components
1. **Next.js BFF Layer (`apps/web/app/api/auth/google/*` & `/api/auth/set-password`)**
   - Owns browser cookies (`smn_oauth_tx`, `smn_oauth_intent`, `smn_google_signup`, `smn_access_token`, `smn_refresh_token`, `smn_csrf`).
   - Enforces `verifyOriginAndCsrf()` (`X-SMN-CSRF` + Origin host match) on all mutating BFF routes (`start`, `complete-signup`, `unlink`, `signup-status` DELETE, `set-password`).
   - Strips sensitive backend session tokens before returning JSON to the browser (`stripSensitiveTokens`).
2. **NestJS Identity Module (`services/api/src/modules/identity/`)**
   - `google-oauth.config.ts`: Validates `GOOGLE_OAUTH_ENABLED`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, and `GOOGLE_OAUTH_REDIRECT_URI` (failing startup loudly if enabled with incomplete/invalid settings, or staying disabled cleanly when `GOOGLE_OAUTH_ENABLED !== 'true'`).
   - `google-oidc-verifier.ts`: Executes server-to-server authorization code exchange (`https://oauth2.googleapis.com/token`) and verifies ID token signatures/claims against Google JWKS (`https://www.googleapis.com/oauth2/v3/certs`) via `jose`.
   - `google-oauth.service.ts`: Manages rate-limited `startOAuth`, single-use transaction consumption (`handleCallback`), linking/unlinking, Google institutional-email signup completion, and local password creation for Google-only accounts.
   - `identity.service.ts`: Issues canonical SayMyName JWT + rotating refresh session families (`issueAuthenticatedSessionForAccount`), dispatches institutional OTP emails (`dispatchOtpEmail`), and returns `authMethods` (`hasPassword`, `googleLinked`, `googleEmailMasked`) inside `GET /identity/me`.
3. **PostgreSQL Source of Truth (`packages/database/prisma/schema.prisma`)**
   - `identity.external_identities`: Maps verified `(provider='google', provider_subject)` to `accounts.id` with strict unique indexes.
   - `identity.oauth_transactions`: Stores hashed `state`, hashed `txBindingToken`, hashed `nonce`, short-lived PKCE `code_verifier` (cleared on callback), and temporary `google_signup_pending` reservations.

---

## 2. Protocol Sequence

### A. Sign In / Sign Up Initiation (`POST /api/auth/google/start`)
1. Browser submits CSRF-protected `POST /api/auth/google/start` with `intent` (`signin` or `signup`) and optional `returnUrl`.
2. BFF forwards to NestJS `POST /api/v1/identity/google/start`.
3. NestJS generates 256-bit `state`, 256-bit `nonce`, 256-bit PKCE `code_verifier` (`S256` challenge), and 192-bit `txBindingToken`; persists SHA-256 hashes + `code_verifier` in `identity.oauth_transactions` (`expires_at = now + 10m`).
4. BFF stores `txBindingToken` + `intent` in `HttpOnly; SameSite=Lax` cookies (`smn_oauth_tx`, `smn_oauth_intent`) and returns Google's `accounts.google.com/o/oauth2/v2/auth` URL (`scope=openid email`, `prompt=select_account`).

### B. Callback Verification & Resolution (`GET /api/auth/google/callback`)
1. Browser returns from Google with `?code=...&state=...` (or `?error=...`).
2. BFF reads & clears `smn_oauth_tx` / `smn_oauth_intent`, and forwards `{ code, state, txBindingToken }` to NestJS `POST /api/v1/identity/google/callback` (including Bearer access token if `link`).
3. NestJS atomically marks `OAuthTransaction` `consumed_at = now` (`code_verifier` cleared), timing-safe checks `txBindingToken`, exchanges `code` + `code_verifier` with Google, and cryptographically verifies the returned ID token (`iss`, `aud`, `azp`, `exp`, `iat`, `nonce`, `sub`, `email_verified === true`).
4. Resolution paths:
   - **`link`**: Verifies active authenticated owner, creates/updates `ExternalIdentity` inside `$transaction` (enforcing `provider + providerSubject` uniqueness), redirects to `/profile?tab=account&google_linked=1`.
   - **Existing linked `sub` (`emailVerifiedAt` set)**: Issues standard SayMyName `AppSession` + JWT; BFF sets `HttpOnly` auth cookies and redirects `ACTIVE_MEMBER` to validated `returnPath` (`/discover` fallback) or incomplete members to `/onboarding`.
   - **Existing linked `sub` (`emailVerifiedAt` null)**: Redirects to `/onboarding?stage=otp&email=...` without skipping institutional OTP.
   - **Unseen Google `sub`**: NEVER merges by email. Creates `google_signup_pending` reservation (`smn_google_signup` `HttpOnly` cookie, 30-min TTL) and redirects to `/onboarding?google=1` (with `&from=signin` if initiated from `/login`).
