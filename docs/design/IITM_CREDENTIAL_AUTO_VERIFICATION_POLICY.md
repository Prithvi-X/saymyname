# IITM Credential Auto-Verification Policy

**Supersedes routine manual upload for verified IITM Google accounts** ([ADR-027](../decisions/ADR-027-iitm-smart-identity-onboarding.md)).

---

## 1. Policy Summary

Under product-owner approval (`D-P12-02`), authenticated possession of an active, email-verified, Google Workspace-managed IIT Madras BS student account (`@ds/es/ae/mg.study.iitm.ac.in` with matching verified `hd` claim) is accepted as SayMyName's standard institutional student credential without requiring routine student ID card uploads or manual human queue approval.

## 2. Mandatory Conditions Before Auto-Approval (`IITM_ISSUED_STUDENT_EMAIL`)

All six checks must pass server-side:
1. Cryptographically verified Google OIDC ID token (`jose` JWKS verification of `iss`, `aud`, `azp`, `exp`, `iat`, `nonce`, `sub`).
2. `email_verified === true`.
3. Institutional email matches an exact approved BS branch domain (`ds/es/ae/mg.study.iitm.ac.in`).
4. Verified Workspace hosted domain (`hd`) matches the email domain or parent `study.iitm.ac.in`.
5. No existing `suspended`, `deleted`, or under-18 `rejected` account status.
6. Unique `(provider='google', providerSubject)` binding and unambiguous email resolution (no automatic merging into unlinked accounts).

## 3. Evidence Honesty Boundary
- `credentialSource` is recorded explicitly as `IITM_ISSUED_STUDENT_EMAIL` alongside `credentialVerifiedAt` and a completed `VerificationCase` (`providerCode: 'iitm_issued_student_email'`).
- This policy **never** falsely claims real-time registrar/LMS enrolment status in the current term; it attests to institutional mailbox issuance and verified Workspace control.
- Existing non-Google OTP/manual-review accounts and flagged/restricted/needs-information cases retain their existing states and are never downgraded or bypassed.
