# Google Account Linking, Unlinking & Credential Compatibility Specification

**Related Modules:**
- Backend: `services/api/src/modules/identity/google-oauth.service.ts`, `identity.controller.ts`
- BFF: `apps/web/app/api/auth/google/{start,callback,unlink}/route.ts`, `apps/web/app/api/auth/set-password/route.ts`
- Frontend: `apps/web/app/(app)/profile/page.tsx`, `apps/web/components/profile/{AccountSecuritySection,LivePreviewAndModals}.tsx`

---

## 1. Explicit Authenticated Account Linking

1. Authenticated member navigates to **Profile -> Account** (`AccountSecuritySection`).
2. When Google is not connected and `GOOGLE_OAUTH_ENABLED=true`, clicking **Connect Google Account** opens `ConnectGoogleDialog`.
3. **Step-up confirmation:**
   - Accounts with a password (`hasPassword === true`) must enter and verify `currentPassword` on `POST /api/auth/google/start` (`intent: 'link'`).
   - Accounts without a password require an active session issued/rotated within the 15-minute step-up window (`STEP_UP_WINDOW_MS`).
4. NestJS creates a single-use `OAuthTransaction` with `intent = 'link'` and `actor_account_id = req.user.sub`.
5. On Google callback, `expectedLinkAccountId` (extracted from authenticated `smn_access_token` JWT) must match `txRecord.actorAccountId`, otherwise linking fails closed (`OAUTH_TX_MISMATCH`).
6. Inside a PostgreSQL transaction:
   - If `(provider='google', provider_subject)` is already linked to a different `account_id`, return `409 Conflict` (`GOOGLE_ALREADY_LINKED`).
   - Otherwise persist `ExternalIdentity` and emit `AuditEvent` (`identity.google_linked`).
   - Existing `Account.email`, `AccountEligibility`, `Profile`, and `VerificationCase` states are preserved untouched.

---

## 2. Safe Unlinking Rules

- Endpoint: `POST /api/v1/identity/google/unlink` (`POST /api/auth/google/unlink`).
- Unlinking is blocked with `400 Bad Request` when `account.passwordHash === null`, preventing a Google-only member from locking themselves out of their only authentication method.
- Unlinking requires `currentPassword` verification (`UnlinkGoogleDialog`), deletes the `ExternalIdentity` row for `provider = 'google'`, and records `AuditEvent` (`identity.google_unlinked`).

---

## 3. Password Compatibility for Google-Created Accounts

- Accounts created via Google Sign-Up store `password_hash = null` (never synthetic or placeholder passwords).
- `GET /api/v1/identity/me` exposes `hasPassword` and `authMethods: { hasPassword, googleLinked, googleEmailMasked }`.
- Google-only members can establish a password at any time via:
  1. **Authenticated Setup (`POST /identity/credentials/set-password`):** Requires verified `email_verified_at` and recent authentication (`<= 15 min`), hashes via `CryptoService.hashPasswordAsync`, sets `password_hash`, and logs `identity.password_established`.
  2. **Forgot / Reset Password (`/forgot-password` -> `/reset-password`):** Sends a single-use reset link to their verified IITM BS institutional email; completing reset sets `password_hash` and revokes existing sessions.
- **Account Deletion (`DELETE /api/v1/identity/me`):** `DeleteAccountDialog` and `IdentityService.deleteAccount` require password confirmation when `hasPassword === true` and rely on explicit phrase confirmation (`"DELETE MY ACCOUNT"`) + authenticated session when `hasPassword === false`.
