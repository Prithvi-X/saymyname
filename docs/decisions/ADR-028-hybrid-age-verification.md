# ADR-028: Hybrid Age 18+ Verification (Google Birthday + Self-Declared Fallback)

- **Status:** Accepted (explicitly approved by product owner on 2026-12-20)
- **Date:** 2026-12-20
- **Supersedes (age gate only):** Manual-review-only age hold for 18+ self-declared DOB in D-P2-01.

## Context
Google's `https://www.googleapis.com/auth/user.birthday.read` scope requires Google app verification before it can be requested for all production users. Holding every verified IIT Madras BS student with a manually entered 18+ DOB inside a manual review queue blocked onboarding completely.

## Decision
Adopt a two-tier **Hybrid A + C** age 18+ verification model using the existing `account_eligibility.dob_source` provenance column (no schema migration required):

1. **Tier 1 — Google Profile Birthday (`dobSource = 'GOOGLE_PROFILE_BIRTHDAY'`):**
   - Primary automated path when `GOOGLE_BIRTHDAY_SCOPE_ENABLED=true`.
   - Under 18 → permanently `rejected` (`403 Forbidden`).
   - 18+ → immediately `approved` and eligible for the **Age Verified** badge.
2. **Tier 2 — Manual DOB Fallback (`dobSource = 'USER_DECLARED_DOB'`):**
   - Under 18 → permanently `rejected` (`403 Forbidden`).
   - 18+ → immediately `approved` (no manual review hold) so verified IITM BS students can enter the app without waiting.
   - Tracked distinctly as `USER_DECLARED_DOB` (`ageVerifiedBadge: false`); never falsely labelled as Google-verified.

## Safeguards
- Official IIT Madras BS institutional email domain (`@ds`/`@es`/`@ae`/`@mg.study.iitm.ac.in`) remains mandatory.
- Programme selection is locked server-side and in the UI to the verified institutional email domain.
- Under-18 DOB submissions remain permanently rejected and trigger session/match revocation.
- Audit logs record `verification.age_self_declared_approved` vs `verification.age_google_verified` separately for moderation and future re-verification.

## Residual Risk
Self-declared 18+ fallback accepts user-asserted DOB until Google approves `user.birthday.read`. Moderation must prioritise under-18 reports immediately.
