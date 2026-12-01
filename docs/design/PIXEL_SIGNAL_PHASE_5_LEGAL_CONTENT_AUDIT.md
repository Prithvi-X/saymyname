# THE INTERVAL: PIXEL SIGNAL — Phase 5 Legal & Product Content Preservation Audit

**Routes Audited:** `/privacy`, `/terms`, `/eligibility`, `/safety`, `/support`  
**Audit Method:** Direct comparison of pre-Phase-5 page sources against `packages/validation/src/eligibility.ts`, `services/api/src/modules/{identity,verification,safety,retention}`, `apps/web/lib/discover-state.ts`, and `apps/web/lib/public-config.ts`.

---

## 1. Original Legal Section Inventory & Substantive Preservation

### `/privacy` (`apps/web/app/privacy/page.tsx`)
All four pre-existing sections and every substantive disclosure were preserved intact during Phase 5 visual restructuring into `LegalDocumentLayout`:
1. **`1. Account & Institutional Verification Data`** (`#account-verification`): Collection of approved IITM BS email, salted cryptographic password hash, 18+ check outcome, programme family + pathway level (`Foundation`, `Diploma`, `Degree`), private Cloudflare R2 storage for verification evidence with time-bounded retention schedules, and confirmation that government-issued ID documents are not collected in the current release.
2. **`2. Dating Profile & Media Controls`** (`#profile-media`): Profile publication boundaries (chosen display name never email prefix or roll number, optional academic context, coarse city/state, interests, prompts, private R2 portraits served via short-lived signed links, zero GPS coordinates).
3. **`3. Private Communications & Security Logging`** (`#private-communications`): Mutual-match scope for DMs, voice notes, audio rooms, and Relationship Mode; no default call recording; no advertising sharing or ML training on private communications.
4. **`4. Governance & Privacy Requests`** (`#governance-requests`): Discover pause, like withdrawal, unmatch, Relationship Mode exit, active session revocation, ongoing pre-launch legal entity / grievance officer publication disclosure, and conditional `getConfiguredSupportEmail()` display (falling back cleanly to `/support` without inventing emails).

### `/terms` (`apps/web/app/terms/page.tsx`)
All four pre-existing clauses were preserved intact:
1. **`1. Independent Platform Status`** (`#independent-status`): Explicit non-ownership/non-endorsement/non-affiliation disclaimer regarding IIT Madras.
2. **`2. Strict 18+ & Enrolment Eligibility`** (`#eligibility-criteria`): 18+ and 4-track BS requirement, linking `/eligibility`, denial/suspension for misrepresentation.
3. **`3. Respectful Conduct & Anti-Scraping Rules`** (`#respectful-conduct`): Prohibition on harassment, external distribution of private photos/chats, impersonation, and automated scraping.
4. **`4. Service Availability & Pre-Launch Legal Finalisation`** (`#service-finalisation`): Structured phased rollout and pending formal operating entity & binding dispute review disclosure.

---

## 2. Verified Implementation Accuracy Checks (`/eligibility`, `/safety`, `/support`)

| Area | Code Source of Truth | Page Statement Status |
|---|---|---|
| Four Programme Families | `packages/validation/src/eligibility.ts` (`ELIGIBLE_PROGRAMMES`) & `lib/discover-state.ts` | Exact match: `BS in Data Science and Applications`, `BS in Electronic Systems`, `BS in Aeronautics and Space Technology`, `BS in Management and Data Science` |
| Email Domain Allowlist | `packages/validation/src/eligibility.ts:26-30` | Exact match: `@study.iitm.ac.in`, `@ds.study.iitm.ac.in`, `@es.study.iitm.ac.in`; `@iitm.ac.in` & `@smail.iitm.ac.in` excluded |
| Email OTP vs Enrolment Review | `identity.service.ts` + `verification.service.ts` | Accurately explains OTP confirms inbox ownership only; age + student verification enter manual/adapter `pending review` |
| Consent & Safety Controls | `safety.service.ts`, `dating.service.ts`, `together.service.ts`, `calling` | Accurately describes mutual-match gate, like withdrawal before match, server-atomic Block, Unmatch vs Report (`6` categories), Relationship Mode bilateral enter / unilateral exit, private R2 links |
| Support Email Config | `apps/web/lib/public-config.ts` (`getConfiguredSupportEmail`) | Dynamic conditional render; no fake email hardcoded (`SUPPORT_EMAIL` / `NEXT_PUBLIC_SUPPORT_EMAIL` unset in current env — truthfully disclosed on `/support` & `/privacy`) |

---

## 3. Discrepancies & Items Requiring Legal / Product Approval (`REQUIRES APPROVAL`)

Per Phase 5 §9.D / §10 / §18 rules, zero legal meaning was altered unilaterally. The following items are recorded for legal & product approval before open public launch:

1. **Formal Operating Entity, Registered Address & Grievance Officer (`/privacy` §4 & `/terms` §4):** Both pages currently disclose that formal operating entity and statutory grievance officer details are pending pre-launch legal review. Publication requires an approved legal entity & designated grievance officer contact.
2. **Explicit Numerical Retention Windows in `/privacy`:** Backend `IdentityService` (`graceDays: 30`), `VerificationService` (`retentionUntil: 30 days`), and `SafetyService` (`legalHoldUntil: 180 days`) enforce concrete numeric schedules, while current `/privacy` text states only `"time-bounded retention schedules"`. Publishing `"30-day account deletion grace & verification evidence schedule, extended up to 180 days under safety legal hold"` requires formal legal sign-off.
3. **Effective / Last-Updated Date Stamp (`/privacy` & `/terms`):** Current source files contained no published effective date (`LegalDocumentLayout` displays truthful pre-launch review status rather than inventing a date). Set an official `Last Updated` / `Effective Date` upon legal sign-off.
4. **External Emergency / Helpline Resources (`/safety`, `/support`):** None currently exist in the codebase and none were invented. Confirm whether official jurisdictional support resources should be reviewed & approved before launch.
5. **Configured Support Mailbox (`SUPPORT_EMAIL` / `NEXT_PUBLIC_SUPPORT_EMAIL`):** Currently unset in `.env.local`; setting an actively monitored mailbox in deployment secrets/config is required prior to public beta launch.
