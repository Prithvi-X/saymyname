# ADR-027: IITM Smart Identity Onboarding, Institutional Credential Auto-Acceptance & People API Birthday Eligibility

- **Status:** Accepted by Product Owner (Implementation Active; Live Production Rollout Remains Gated on Google OAuth `user.birthday.read` Verification & Production `GOOGLE_OAUTH_ENABLED` Configuration)
- **Date:** 2026-12-17
- **Decision owner:** Human Project Owner + Identity/Security Engineering
- **Reviewers:** Application Security, Privacy/Legal, Backend, Frontend
- **Related ADRs & Docs:** Updates/extends [ADR-017](./ADR-017-verification-adapters-and-no-gov-id.md), [ADR-019](./ADR-019-strict-bs-institutional-email-allowlist.md), and [ADR-026](./ADR-026-google-oidc-auth-and-account-linking.md).

---

## Context

Previously (`ADR-026`), Google OAuth accepted any verified Google email (including personal `@gmail.com`) solely as a login convenience, while requiring every user to re-enter an IITM study email, pass institutional OTP, submit manual 18+ DOB for manual review, manually select a BS programme + level + optional enrolment proof, and await manual reviewer approval before accessing `/onboarding` profile completion.

For authenticated IIT Madras BS Google Workspace accounts (`@*.study.iitm.ac.in`), that multi-step manual flow duplicated checks already attested by possessing an IITM-issued BS Google account and resulted in unnecessary drop-off.

---

## Approved Product & Policy Decisions (2026-12-17)

1. **Institutional Google Workspace Only (`D-P12-01`)**
   - Reject personal Gmail (`@gmail.com`) and non-institutional Google accounts across all Google OAuth flows (signup, sign-in, account linking, and birthday retry).
   - Expand central BS email allowlist (`packages/validation/src/eligibility.ts`) to include all 4 approved Phase 1 BS domains:
     - `ds.study.iitm.ac.in` → BS in Data Science and Applications (`BS_DSA`)
     - `es.study.iitm.ac.in` → BS in Electronic Systems (`BS_ES`)
     - `ae.study.iitm.ac.in` → BS in Aeronautics and Space Technology (`BS_AST`)
     - `mg.study.iitm.ac.in` → BS in Management and Data Science (`BS_MDS`)
     - Root `study.iitm.ac.in` remains in the allowlist while excluding `@iitm.ac.in`, `@smail.iitm.ac.in`, and arbitrary subdomains.
   - Require both exact approved email domain AND verified Google ID token Workspace `hd` claim matching the email domain or its governing `study.iitm.ac.in` domain.

2. **Automatic Institutional Credential & Programme Determination (`D-P12-02`)**
   - Validating a cryptographically signed Google OIDC ID token (`email_verified === true` + Workspace `hd` + approved BS branch domain) establishes email ownership (`email_verification_method = 'google_workspace_oidc'`) without redundant OTP, automatically assigns `programmeFamily` (`programme_source = 'institutional_email'`), and accepts possession of the IITM-issued student Google account as `studentStatus = 'approved'` with `credential_source = 'IITM_ISSUED_STUDENT_EMAIL'` (never fabricated as a live registrar enrolment check).
   - `26f1001842@ds.study.iitm.ac.in` style prefixes are parsed by versioned server parser (`iitm-bs-v1`) into `admissionYear` (`2026`) and `entryTerm` (`January` for `f1`; `f2`/`f3` provisional behind `IITM_PARSER_ENABLE_PROVISIONAL_TERMS`). Numeric sequence digits are NEVER persisted cleanly to public profile metadata or exposed in API DTOs/logs.

3. **Google People API Birthday Scope & 18+ Policy (`D-P12-03`)**
   - Request `https://www.googleapis.com/auth/user.birthday.read` in the primary `Continue with IITM Google` signup flow (`GOOGLE_BIRTHDAY_SCOPE_ENABLED`, default `true`) alongside pre-consent notice explaining age-only private use.
   - Server fetches `people/me?personFields=birthdays`, accepts only `PROFILE`/`ACCOUNT` structured full dates (`year > 0 && month > 0 && day > 0`, Gregorian calendar valid, non-conflicting), computes age in `Asia/Kolkata` timezone (`calculateAgeYearsInTimeZone`), and records `dob_source = 'GOOGLE_PROFILE_BIRTHDAY'`.
   - Under-18 is permanently rejected (`ageStatus = 'rejected'`, `403`/ineligible lifecycle). Verified 18+ completes `ageStatus = 'approved'` automatically without showing manual DOB form.
   - Declined permission, partial/missing/conflicting People API dates, or API outages fail safe to manual DOB fallback (`StepAgeForm`) with optional incremental `birthday_retry` authorization.
   - Manual `USER_DECLARED_DOB` submissions keep `pending` human review per `ADR-017`, while existing OTP/manual-review users preserve their prior status without overwriting stronger evidence.

---

## Consequences

- Qualifying IITM BS Google users with a complete 18+ Google profile birthday move directly from OAuth consent into the 3-step adaptive onboarding flow (`IITM Google` → `Identity & Age` review / immediate Profile setup).
- Additive schema migration `20261217000000_iitm_smart_identity_onboarding` stores complete provenance fields cleanly while keeping `accounts.password_hash` optional and existing password + OTP registration intact.
- Google OAuth `user.birthday.read` scope review / OAuth verification in Google Cloud Console must be completed prior to public production release; until then, disabling `GOOGLE_BIRTHDAY_SCOPE_ENABLED=false` safely keeps institutional Google auth working with manual DOB fallback.
