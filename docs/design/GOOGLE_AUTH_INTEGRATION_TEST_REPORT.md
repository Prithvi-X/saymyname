# Google OAuth Integration & Regression Test Report

**Repository:** `I:\saymyname`  
**Branch:** `design/pixel-signal-foundation`  
**Date:** 2026-12-13

---

## 1. Automated Verification Matrix

| Check / Suite | Command | Result | Scope & Exact Notes |
|---|---|---|---|
| **Shared Packages & Prisma Generate** | `npm run build:packages` | **PASS** | `@saymyname/contracts`, `@saymyname/database` (`prisma generate` v6.19.3), `@saymyname/design-tokens`, `@saymyname/validation` compiled cleanly. |
| **Backend Build (`@saymyname/api`)** | `npm --prefix services/api run build` | **PASS** | Compiled `src/` and `test/` into `services/api/dist/` with zero TypeScript errors. |
| **Google OIDC & Identity Security Suite** | `node --test dist/test/identity.test.js dist/test/google-oauth.test.js` (`services/api`) | **PASS (`13/13` tests, `2` suites, `0` fail, `0` skipped)** | Tested real RS256 JWK cryptographic signing & `jose` JWKS verification (valid, invalid sig, bad `iss`, bad `aud`, expired, invalid `nonce`, missing `sub`, `email_verified: false`, bad `azp`), config gate, PKCE S256 & login-CSRF binding mismatch, state replay prevention, Gmail/`@iitm.ac.in` rejection, non-merge by matching email, OTP resume, dual password login setup, step-up linking, cross-account linking block, passwordless unlink block, and suspension enforcement. |
| **Full Backend Unit Test Suite** | `npm --prefix services/api test` | **PARTIAL (`114/116` PASS, `2` FAIL)** | All `13` identity/Google tests and all messaging/calling/dating/retention tests passed (`114/116`). **`2` pre-existing unrelated failures** in `phase3-2-closure.test.js` (`MATCH-11`) and `together.test.js` (`proposes virtual date and accepts invitation`) due to hardcoded past virtual-date timestamps (`<= 2026-12-13`). |
| **Frontend Typecheck** | `npm --prefix apps/web run typecheck` | **PASS** | Clean `tsc --noEmit` across all BFF OAuth routes, Pixel Signal UI components, and tests. |
| **Full Frontend Unit & BFF Suite** | `Set-Location apps/web; node --test test/*.test.ts` | **PASS (`100/100` tests, `6` suites, `0` fail, `0` skipped)** | Includes [google-oauth-ui-and-bff.test.ts](file:///i:/saymyname/apps/web/test/google-oauth-ui-and-bff.test.ts) covering BFF CSRF enforcement on `/api/auth/google/start`, `HttpOnly` `smn_oauth_tx` / `smn_access_token` / `smn_refresh_token` / `smn_google_signup` cookies, and SSR UI states for `/login`, `StepAccountForm`, and `AccountSecuritySection`. |
| **Playwright Multi-Viewport & Flow QA** | `verify-google-oauth-ui.mjs` against `127.0.0.1:3001` (with intercepted `/api/auth/**` mocks) | **PASS (`9/9` viewports, `5/5` client flow checks)** | Verified `/login` across `1920x1080`, `1440x900`, `1280x800`, `1024x768`, `768x1024`, `430x932`, `390x844`, `390x540`, and `360x800` (`horizOverflow: false`, `hasFooter: false`, `noOverlap: true`), hidden button when disabled, cancelled OAuth error alert, and `/onboarding` Gmail rejection -> Step 02 OTP transition. |

| **Prisma Migrate Deploy & Live DB Constraints** | `npx prisma migrate deploy` + `verify-google-oauth-db.mjs` (`localhost:5433/saymyname_dev`) | **PASS (`11/11` migrations + `P2002` check)** | Applied `20261213000000_google_oauth_external_identities` cleanly to local dev DB (`Database schema is up to date!`) and verified live PostgreSQL `P2002` rejection on duplicate `(provider, providerSubject)` plus `OAuthTransaction` creation with synthetic fixture cleanup (`LIVE_DB_CHECK={"dupBlocked":true,"txCreated":true}`). |

---

## 2. Checks Not Executed / Blocked Outside This Session

| Check | Status | Reason |
|---|---|---|
| **Live End-to-End Google Cloud Consent Round-Trip** | **NOT RUN / BLOCKED** | Awaiting Google Cloud OAuth 2.0 Web Client ID & Client Secret for project `saymyname-5ffe8` in `.env.local` / `services/api/.env.local`; `GOOGLE_OAUTH_ENABLED` remains safely `false`. |
| **Clean `apps/web` Production Build** | **PASS earlier (`40/40` routes), overwritten later by external `next dev -p 3001`** | Clean `next build` passed `40/40` routes cleanly after all frontend source changes (`task-12485`), before an external `next dev -p 3001` supervisor later modified `apps/web/.next` in place. |
