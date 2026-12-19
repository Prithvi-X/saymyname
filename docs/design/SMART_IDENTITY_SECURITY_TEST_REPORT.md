# Smart Identity Security Test Report

**Scope:** IITM Google Workspace verification (`hd` + exact domain), student email parser (`iitm-bs-v1`), Google People API birthday validation (`user.birthday.read`), IST 18+ eligibility calculation, account linking isolation, and web BFF/UI regression checks.

---

## 1. Security Invariants Verified

1. **Personal Gmail & Unmanaged Account Rejection:** `isApprovedIitmGoogleWorkspaceIdentity()` rejects `student@gmail.com` (even with spoofed `hd`), missing `hd`, mismatched `hd` (`ds.study.iitm.ac.in` vs `es.study.iitm.ac.in`), `campus@iitm.ac.in`, `btech@smail.iitm.ac.in`, and lookalike `user@evilstudy.iitm.ac.in`.
2. **OIDC Cryptographic Validation (`verifyGoogleIdToken`):** Enforces RS256 JWKS signature, `iss`, `aud`, `azp`, `exp`, `iat`, `nonce`, `sub`, `email_verified === true`, and extracts normalized lowercase `hd`.
3. **Institutional Email Parser Privacy (`parseIitmInstitutionalEmail`):** Correctly extracts `26f1001842@ds.study.iitm.ac.in` → `2026` (`January`, `BS in Data Science and Applications`) while never serializing `001842` into API/UI responses. Handles `es`, `ae`, `mg` domains, unknown local-part formats (`domain_only`), out-of-range years, and provisional `f2`/`f3` terms safely.
4. **Google People API Birthday & IST Age Boundaries:** Rejects partial dates (`year=0`, `month=0`, `day=0`), invalid leap days (`2003-02-29`), non-profile/account sources (`CONTACT`), and conflicting entries. Evaluates exact 18th birthday in `Asia/Kolkata` (`2008-12-17` on `2026-12-17 IST` = `18`, `2008-12-18` = `17`), blocks under-18 into `VERIFICATION_REJECTED`, and keeps `dateOfBirth` stripped from `/identity/*` DTOs.
5. **No Email-Merge Account Takeover & Linking Guards:** Unseen Google `sub` matching an existing unlinked `Account.email` returns `409 ACCOUNT_EXISTS_LINK_REQUIRED`. Authenticated linking requires password step-up AND matching institutional email address (`GOOGLE_EMAIL_MISMATCH` otherwise).

---

## 2. Executed Test & Build Matrix (2026-12-17)

| Check / Suite | Command | Outcome | Scope & Notes |
|---|---|---|---|
| Prisma Schema Validation & Client Generation | `npx prisma validate && npx prisma generate` | **PASS** | Valid multi-schema PostgreSQL client generated |
| Live Local DB Migration (`5433`) | `npx prisma migrate deploy` | **PASS** | `12/12` migrations applied (`20261217000000_iitm_smart_identity_onboarding`) |
| Monorepo Shared Packages Build | `npm run build:packages` | **PASS** | `@saymyname/contracts`, `database`, `design-tokens`, `validation` built |
| API Build (`@saymyname/api`) | `npm run --workspace=@saymyname/api build` | **PASS** | `0` TypeScript errors |
| Targeted API Identity, Smart OAuth & Prod Security Tests | `node --test services/api/dist/test/google-oauth.test.js services/api/dist/test/identity.test.js services/api/dist/test/security-prod.test.js` | **PASS (21/21)** | All 21 tests across 3 suites passed (`0` failures, `0` skipped) |
| Full API Workspace Test Suite | `npm run --workspace=@saymyname/api test` | **PARTIAL (115/118)** | `115` passed; `3` pre-existing hardcoded past-date fixture failures (`phase3-2-closure.test.js` ×2, `together.test.js` ×1: `"Virtual date time must be in the future"` against system date `2026-12-17`) |
| Web TypeScript Check | `npm --prefix apps/web run typecheck` | **PASS** | `0` TypeScript errors |
| Web Smart Identity, Auth, Profile & Scroll Tests | `node --test` across `google-oauth-ui-and-bff`, `pixel-signal-login-restoration`, `pixel-signal-phase6-auth`, `pixel-signal-phase9-profile`, `pixel-signal-scroll-cleanup` | **PASS (21/21)** | All `21` tests passed (`0` failures, `0` skipped) |
| Next.js Production Build | `npm run --workspace=@saymyname/web build` | **PASS** | Compiled + linted `40/40` static routes and all dynamic/BFF endpoints |
| Live Playwright Browser Check (`:3001` + `:4000` + `:5433`) | `node .../verify-smart-identity-ui.mjs` | **PASS** | Verified `/login` (`vOverflowPx=0`, `hOverflowPx=0`, `scope="openid email"`), `/onboarding` (`hasBirthdayNotice=true`, `scope` includes `user.birthday.read`), and `/privacy` disclosure |
| Live Interactive Google Consent Round-Trip | Browser user login with real IITM `@*.study.iitm.ac.in` Workspace account | **NOT RUN (USER ACTION)** | Requires interactive sign-in with an issued IITM Google Workspace account & Cloud Console `user.birthday.read` scope verification |
