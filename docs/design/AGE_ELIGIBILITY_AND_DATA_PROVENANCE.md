# Age Eligibility and Data Provenance

**Affected Files:**
- [schema.prisma](file:///i:/saymyname/packages/database/prisma/schema.prisma) (`identity.account_eligibility`, `identity.accounts`, `identity.external_identities`)
- [eligibility.ts](file:///i:/saymyname/packages/validation/src/eligibility.ts)
- [identity.service.ts](file:///i:/saymyname/services/api/src/modules/identity/identity.service.ts)

---

## 1. Tracked Provenance Columns

| Concept | Database Column | Accepted Values |
|---|---|---|
| Email ownership method | `accounts.email_verification_method` | `'google_workspace_oidc'`, `'email_otp'` |
| Workspace hosted domain | `external_identities.hosted_domain` | Verified Google `hd` claim (e.g., `study.iitm.ac.in`) |
| Programme source | `account_eligibility.programme_source` | `'institutional_email'`, `'user_selected'` |
| Entry cohort metadata | `admission_year`, `entry_term`, `cohort_source`, `email_parser_version` | Integer year, `'January' \| 'May' \| 'September'`, `'institutional_email'`, `'iitm-bs-v1'` |
| DOB source | `account_eligibility.dob_source` | `'GOOGLE_PROFILE_BIRTHDAY'`, `'USER_DECLARED_DOB'` |
| DOB permission tracking | `account_eligibility.dob_permission_status` | `'granted'`, `'denied'`, `'partial'`, `'unavailable'`, `'invalid'`, `'conflicting'`, `'wrong_source'`, `'not_requested'` |
| Student credential source | `account_eligibility.credential_source`, `credential_verified_at` | `'IITM_ISSUED_STUDENT_EMAIL'`, `'MANUAL_REVIEW'` |

## 2. Age Policy & Timezone Handling
- Age calculation uses `calculateAgeYearsInTimeZone(dateOfBirth, 'Asia/Kolkata')`, eliminating off-by-one UTC vs IST midnight drift and leap-year subtraction bugs.
- **Under-18:** Immediately marked `ageStatus = 'rejected'`, logged (`verification.age_rejected_under18`), creates rejected audit `VerificationCase`, and routes to `VERIFICATION_REJECTED` regardless of Google or manual path. Repeated Google sign-ins cannot reset a rejected status.
- **Adult (18+) via `GOOGLE_PROFILE_BIRTHDAY`:** Marks `ageStatus = 'approved'`, records `VerificationCase (checkType='age', providerCode='google_profile_birthday', status='approved')`, and skips manual DOB input. Note: provenance accurately reflects Google profile data, NOT government ID verification.
- **Adult (18+) via `USER_DECLARED_DOB` (fallback):** Preserves `ADR-017` manual review (`ageStatus = 'pending'`) unless approved via reviewer queue.

## 3. Confidentiality Guarantees
- `IdentityService.toSafeEligibilityDto()` explicitly removes `dateOfBirth`, `reviewNotes`, and `verifiedBy` from `/identity/me`, `/identity/login`, and `/identity/google/callback` payloads.
- Numeric local-part student sequences are never persisted to any column or displayed publicly.
- `/privacy` has been updated to disclose Google `user.birthday.read` usage and institutional email parsing rules cleanly.
