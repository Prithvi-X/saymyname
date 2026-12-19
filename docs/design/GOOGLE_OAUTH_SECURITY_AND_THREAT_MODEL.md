# Google OAuth Security and Threat Model

**Related Specifications:** `GOOGLE_AUTHENTICATION_ARCHITECTURE.md`, [ADR-018](../decisions/ADR-018-auth-password-otp-and-bff-sessions.md), [ADR-019](../decisions/ADR-019-strict-bs-institutional-email-allowlist.md), [ADR-026](../decisions/ADR-026-google-oidc-auth-and-account-linking.md)

---

## 1. Security Controls Matrix

| Threat / Attack Vector | Mitigation Enforced | Implementation Location |
|---|---|---|
| **Login CSRF / State Injection** | Browser holds 192-bit `HttpOnly; SameSite=Lax` cookie `smn_oauth_tx` whose SHA-256 hash (`binding_hash`) must timing-safe match the server `OAuthTransaction`; state initiation itself requires `POST` + `X-SMN-CSRF` + Origin check. | `apps/web/app/api/auth/google/start`, `callback`, `google-oauth.service.ts` |
| **OAuth State & Auth Code Replay** | Atomic conditional update `UPDATE oauth_transactions SET consumed_at = now() WHERE id = ... AND consumed_at IS NULL` ensures at most one consumer per `state`; PKCE `code_verifier` is wiped immediately upon callback read. | `google-oauth.service.ts` (`handleCallback`) |
| **Authorization Code Interception** | PKCE `S256` challenge + verifier (`32B` random base64url) plus server-only `GOOGLE_OAUTH_CLIENT_SECRET` code exchange. | `google-oauth.service.ts`, `google-oidc-verifier.ts` |
| **Forged / Unsigned / Wrong-Client ID Token** | `jose.jwtVerify` against remote Google JWKS (`https://www.googleapis.com/oauth2/v3/certs` with key rotation caching); validates `iss` (`https://accounts.google.com` or `accounts.google.com`), `aud === clientId`, optional `azp === clientId`, `exp`, `iat` (`<= now + 120s`, `60s` clock tolerance). Never calls `tokeninfo` in production. | `google-oidc-verifier.ts` |
| **ID Token Replay / Mix-Up** | 256-bit random `nonce` sent to Google and stored hashed (`nonce_hash`); callback verifies `sha256(payload.nonce) === nonce_hash` in constant time. | `google-oidc-verifier.ts`, `google-oauth.service.ts` |
| **Unverified Google Email** | Rejects tokens unless `payload.email_verified === true` and `email` is present. | `google-oidc-verifier.ts` |
| **Account Takeover via Email Matching** | Account lookup uses `ExternalIdentity(provider, providerSubject)` **exclusively**. Matching a Google email to an existing institutional `Account.email` NEVER logs in or links without an authenticated step-up linking action. | `google-oauth.service.ts` (`handleCallback`, `completeGoogleSignup`) |
| **Google `sub` Bound to Multiple Accounts** | Database `UNIQUE` constraint `external_identities_provider_subject_key (provider, provider_subject)` and `external_identities_account_provider_key (account_id, provider)` prevent concurrent linking races. | `packages/database/prisma/schema.prisma`, `migration.sql` |
| **Privilege / Eligibility Bypass** | Google `hd` claim is ignored. `completeGoogleSignup` enforces `isApprovedIitmBsEmail()` (`study.iitm.ac.in`, `ds.study.iitm.ac.in`, `es.study.iitm.ac.in`), creates `accountStatus='registered'` with `discoveryEligible=false`, and mandates institutional OTP, 18+ DOB check, BS track selection, manual review, and profile completion. | `google-oauth.service.ts`, `identity.service.ts` |
| **Open Redirects** | `returnUrl` checked against strict allowlist (`/discover`, `/likes`, `/matches`, `/chats`, `/profile`, `/onboarding`); external origins, `//`, `\`, control characters, and auth loops are stripped/fallback to `/discover`. | `google-oauth.service.ts`, `apps/web/lib/return-path.ts` |
| **Token Leakage to Browser JS / Logs** | Zero Google access tokens, refresh tokens, client secrets, `id_token`, or authorization codes are stored in browser storage or returned in JSON/logs. `AuditEvent` writes structural actions only. | `apps/web/app/api/auth/google/*`, `services/api/src/modules/identity/*` |
| **Abuse / Enumeration** | Rate limits applied across `start` (`20/10m`), `callback` (`25/10m`), `link` (`10/15m`), `completeSignup` (`10/10m`), `unlink` (`10/15m`), and `setPassword` (`6/15m`); generic errors prevent account probing. | `google-oauth.service.ts` (`enforceRateLimit`) |

---

## 2. Cryptographic & Session Invariants Preserved

- SayMyName session lifecycle continues exclusively via signed `smn_access_token` (`15m`) + rotating `AppSession` `smn_refresh_token` (`7d`) in `HttpOnly; SameSite=Lax` cookies (`Secure` on HTTPS/non-local prod).
- Logging out revokes the SayMyName `AppSession` family cleanly and clears SayMyName cookies without attempting global Google logout.
- Google One Tap automatic silent login is **not** used.
