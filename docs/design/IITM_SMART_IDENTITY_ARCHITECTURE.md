# IITM Smart Identity Architecture

**Product:** SayMyName.in (`THE INTERVAL: PIXEL SIGNAL`)  
**Decision Reference:** [ADR-027](../decisions/ADR-027-iitm-smart-identity-onboarding.md), [ADR-026](../decisions/ADR-026-google-oidc-auth-and-account-linking.md)  

---

## 1. High-Level Sequence

1. **Initiation (`POST /api/auth/google/start`)**
   - BFF checks CSRF (`verifyOriginAndCsrf`) and forwards `intent` (`signin`, `signup`, `link`, `birthday_retry`) to NestJS `GoogleOAuthService.startOAuth()`.
   - NestJS creates 256-bit `state`, `nonce`, S256 PKCE `code_verifier`/`code_challenge`, and `txBindingToken`, stored hashed in `identity.oauth_transactions`.
   - For `signup` and `birthday_retry` (when `GOOGLE_BIRTHDAY_SCOPE_ENABLED=true`), authorization URL requests `openid email https://www.googleapis.com/auth/user.birthday.read`. Optional UX hint `hd` is attached when `GOOGLE_OAUTH_HD_HINT` is set.
2. **Backend Verification (`POST /api/v1/identity/google/callback`)**
   - Atomically consumes single-use `OAuthTransaction` and verifies timing-safe browser `smn_oauth_tx` binding.
   - Exchanges authorization `code` + `code_verifier` + `client_secret` server-side at `https://oauth2.googleapis.com/token`.
   - Cryptographically verifies ID token via `jose` against Google JWKS (`iss`, `aud`, `azp`, `exp`, `iat`, `nonce`, `sub`, `email_verified === true`, and `hd`).
   - Enforces `isApprovedIitmGoogleWorkspaceIdentity({ email, hd })` across **all** OAuth intents, rejecting personal Gmail (`@gmail.com`) and non-Workspace accounts (`403 INSTITUTIONAL_GOOGLE_REQUIRED`).
3. **Local Deterministic Parser (`packages/validation/src/iitm-identity-parser.ts`)**
   - Maps exact branch domain to `programmeFamily` (`BS_DSA`, `BS_ES`, `BS_AST`, `BS_MDS`).
   - Extracts validated `admissionYear` and `entryTerm` (`f1` = January; `f2`/`f3` gated by config) without retaining or exposing numeric roll sequence digits.
4. **Conditional Google People API Birthday Read (`services/api/src/modules/identity/google-people.client.ts`)**
   - Executed strictly for new Smart Signups (missing DOB) or explicit `birthday_retry` when `user.birthday.read` scope was granted; skipped completely on normal returning sign-ins.
   - Short-lived Google `access_token` stays in server memory only for the single `people/me?personFields=birthdays` HTTP call and is never persisted to PostgreSQL, Redis, or browser cookies.
5. **Server-Side Age Calculation & Provenance Persistence**
   - Computes calendar age in `Asia/Kolkata` (`calculateAgeYearsInTimeZone`).
   - Persists minimal provenance (`programme_source`, `admission_year`, `entry_term`, `cohort_source`, `email_parser_version`, `dob_source`, `dob_permission_status`, `credential_source`, `credential_verified_at`) and issues HttpOnly BFF session cookies.
   - `IdentityService.toSafeEligibilityDto()` explicitly strips `dateOfBirth`, `reviewNotes`, and `verifiedBy` from all serialized API responses.
