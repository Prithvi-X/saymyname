# Smart Identity Implementation Report

**Feature:** IITM Smart Identity Onboarding (`SayMyName.in | THE INTERVAL: PIXEL SIGNAL`)  
**Decision Reference:** [ADR-027](../decisions/ADR-027-iitm-smart-identity-onboarding.md)  
**Date:** 2026-12-17

---

## 1. Summary of Changes

1. **Shared Institutional Validation & Email Parser (`packages/validation`)**
   - Expanded `APPROVED_IITM_BS_EMAIL_DOMAINS` in [eligibility.ts](file:///i:/saymyname/packages/validation/src/eligibility.ts) to include `ds.study.iitm.ac.in`, `es.study.iitm.ac.in`, `ae.study.iitm.ac.in`, `mg.study.iitm.ac.in`, and `study.iitm.ac.in`.
   - Added timezone-aware IST calendar validation (`getLocalCalendarDate`, `isValidCalendarYmd`, `calculateAgeYearsInTimeZone`).
   - Added central deterministic parser [iitm-identity-parser.ts](file:///i:/saymyname/packages/validation/src/iitm-identity-parser.ts) supporting programme inference, Workspace `hd` verification (`isApprovedIitmGoogleWorkspaceIdentity`), `YYfTSEQUENCE` cohort extraction (`f1` = January verified; `f2` = May / `f3` = September behind `IITM_PARSER_ENABLE_PROVISIONAL_TERMS`), and strict sequence number omission.

2. **Database Schema & Contracts (`packages/database`, `packages/contracts`)**
   - Updated [schema.prisma](file:///i:/saymyname/packages/database/prisma/schema.prisma) and created additive migration [migration.sql](file:///i:/saymyname/packages/database/prisma/migrations/20261217000000_iitm_smart_identity_onboarding/migration.sql) adding provenance columns (`email_verification_method`, `hosted_domain`, `birthday_permission_status`, `programme_source`, `admission_year`, `entry_term`, `cohort_source`, `email_parser_version`, `dob_source`, `dob_permission_status`, `credential_source`, `credential_verified_at`).
   - Applied cleanly (`12/12` migrations) against local PostgreSQL (`localhost:5433`).
   - Extended `AccountEligibilityDto` and `SafeAccountMeDto` in [dtos/index.ts](file:///i:/saymyname/packages/contracts/src/dtos/index.ts).

3. **Backend OIDC, People API & Auto-Verification (`services/api/src/modules/identity` & `verification`)**
   - Updated [google-oauth.config.ts](file:///i:/saymyname/services/api/src/modules/identity/google-oauth.config.ts) and [google-oidc-verifier.ts](file:///i:/saymyname/services/api/src/modules/identity/google-oidc-verifier.ts) to capture `hd`, granted `access_token`, and granted OAuth `scope`.
   - Created [google-people.client.ts](file:///i:/saymyname/services/api/src/modules/identity/google-people.client.ts) for `user.birthday.read` People API retrieval and strict source/calendar/conflict validation.
   - Updated [google-oauth.service.ts](file:///i:/saymyname/services/api/src/modules/identity/google-oauth.service.ts), [identity.controller.ts](file:///i:/saymyname/services/api/src/modules/identity/identity.controller.ts), [identity.service.ts](file:///i:/saymyname/services/api/src/modules/identity/identity.service.ts), [verification.adapters.ts](file:///i:/saymyname/services/api/src/modules/verification/verification.adapters.ts), and [verification.service.ts](file:///i:/saymyname/services/api/src/modules/verification/verification.service.ts).
   - Enforced institutional Google Workspace only, auto-verified programme/credential (`IITM_ISSUED_STUDENT_EMAIL`), server-side IST 18+ age verification (`GOOGLE_PROFILE_BIRTHDAY`), manual DOB fallback (`birthday_retry` endpoint + `StepAgeForm`), and explicit redaction of `dateOfBirth`, `reviewNotes`, and `verifiedBy`.

4. **Frontend BFF, Adaptive Onboarding & Privacy Notice (`apps/web`)**
   - Updated BFF [start/route.ts](file:///i:/saymyname/apps/web/app/api/auth/google/start/route.ts), [callback/route.ts](file:///i:/saymyname/apps/web/app/api/auth/google/callback/route.ts), [server-bff.ts](file:///i:/saymyname/apps/web/lib/server-bff.ts), [api.ts](file:///i:/saymyname/apps/web/lib/api.ts), [auth-context.tsx](file:///i:/saymyname/apps/web/lib/auth-context.tsx), [google-auth-helpers.ts](file:///i:/saymyname/apps/web/lib/google-auth-helpers.ts), and [onboarding-helpers.ts](file:///i:/saymyname/apps/web/lib/onboarding-helpers.ts).
   - Created [IdentityRecognitionCard.tsx](file:///i:/saymyname/apps/web/components/onboarding/IdentityRecognitionCard.tsx) and updated [OnboardingProgress.tsx](file:///i:/saymyname/apps/web/components/onboarding/OnboardingProgress.tsx), [StepAccountForm.tsx](file:///i:/saymyname/apps/web/components/onboarding/StepAccountForm.tsx), [StepAgeForm.tsx](file:///i:/saymyname/apps/web/components/onboarding/StepAgeForm.tsx), [onboarding/page.tsx](file:///i:/saymyname/apps/web/app/onboarding/page.tsx), [login/page.tsx](file:///i:/saymyname/apps/web/app/login/page.tsx), [GoogleSignInButton.tsx](file:///i:/saymyname/apps/web/components/auth/GoogleSignInButton.tsx), [AccountSecuritySection.tsx](file:///i:/saymyname/apps/web/components/profile/AccountSecuritySection.tsx), [LivePreviewAndModals.tsx](file:///i:/saymyname/apps/web/components/profile/LivePreviewAndModals.tsx), [profile/page.tsx](file:///i:/saymyname/apps/web/app/(app)/profile/page.tsx), and [privacy/page.tsx](file:///i:/saymyname/apps/web/app/privacy/page.tsx).

---

## 2. Deployment & Git Status Confirmation
- **Local servers running cleanly:** NestJS API on `http://localhost:4000`, Next.js production server on `http://localhost:3001`, local Docker Postgres on `5433` (`12/12` migrations), local Docker Redis on `6379`.
- **Uncommitted & Undeployed:** No git commits, pushes, merges, or remote production deployments were performed.
- **Google Cloud Console Prerequisite:** Confirm/add `https://www.googleapis.com/auth/user.birthday.read` in Google Cloud Console OAuth consent screen scopes (and ensure your `.env.local` client secret matches the active secret in GCP) before end-to-end production testing with live IITM student Workspace accounts; `GOOGLE_BIRTHDAY_SCOPE_ENABLED=false` provides an immediate non-breaking fallback if Google verification is still pending.
