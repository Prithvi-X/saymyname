# SayMyName Pixel Signal — Release Gate: Legal, Governance & Human Approval Register

**Document Date:** 2026-12-01  
**Branch:** `design/pixel-signal-foundation`  
**HEAD:** `043ab5e071f8e3caee1bb343d5128c7152a27b9c`  
**Governance Rule (`AGENTS.md`):** Automated agents cannot self-approve legal disclosures, eligibility scope, verification policies, retention periods, phase exits, or production launches.

**Approved Items:** `0 / 8`  
**Overall Legal & Governance Gate:** `PENDING HUMAN APPROVAL`

---

## 1. Current Pre-Launch Disclosure Posture Observed in Code

- **`/terms` (`apps/web/app/terms/page.tsx`):** Carries `statusLabel="Pre-launch terms status · Formal entity & dispute provisions pending final legal review"` and Section 4 explicitly states formal operating entity disclosures and consumer dispute provisions are undergoing pre-launch legal review prior to public launch.
- **`/privacy` (`apps/web/app/privacy/page.tsx`):** Carries `statusLabel="Pre-launch policy status · Formal entity & statutory update date pending final review"`, commits to zero government ID collection in the current release, zero ads/ML training on private messages/calls, and notes formal operating entity & statutory grievance officer publication details are pending legal review.
- **`/safety` (`apps/web/app/safety/page.tsx`) & `/support` (`apps/web/app/support/page.tsx`):** Accurately describe mutual-match messaging gates, explicit invitation/acceptance for calling & Together features, independent Relationship Mode exit, server-side bi-directional block enforcement, coarse city/state privacy, and unconfigured `SUPPORT_EMAIL` fallback handling.
- **Retention Schedules (`services/api/src/modules/retention/retention-purge.service.ts` & `verification.service.ts`):**
  - `RETENTION_UNMATCH_DAYS`: default `30` days
  - `RETENTION_BLOCK_DAYS`: default `90` days
  - `RETENTION_ACCOUNT_DELETE_DAYS`: default `30` days (`deletedAt` purge window)
  - `RETENTION_AUTH_CLEANUP_DAYS`: default `7` days
  - Verification evidence `retentionUntil`: `30` days from creation (`verification.service.ts:358`)

---

## 2. Formal Release Approval Register

| Approval ID | Item | Required Decision / Artifact | Implementation Reference | Current Status |
| --- | --- | --- | --- | --- |
| **APR-01** | **Operating Legal Entity & Governing Jurisdiction** | Finalize registered legal entity name, registered address, governing law, and dispute resolution clause; replace pre-launch status banners in `/terms` and `/privacy`. | `apps/web/app/terms/page.tsx`, `apps/web/app/privacy/page.tsx` | **PENDING HUMAN APPROVAL** |
| **APR-02** | **Statutory Grievance Officer & Privacy Contact Publication** | Appoint Grievance Officer (DPDP Act / IT Rules compliance), publish official contact details, and configure monitored grievance/support inbox. | `apps/web/app/privacy/page.tsx`, `apps/web/lib/public-config.ts` | **PENDING HUMAN APPROVAL** |
| **APR-03** | **Monitored Support Mailbox & Incident Escalation Runbook** | Provision operational `SUPPORT_EMAIL` / `NEXT_PUBLIC_SUPPORT_EMAIL` mailbox, verify MX/SPF/DKIM receipt, and approve moderation/safety escalation SLA. | `.env.local`, `apps/web/app/support/page.tsx`, `PublicFooter.tsx` | **PENDING HUMAN APPROVAL** |
| **APR-04** | **18+ & IITM BS Verification Policy & Reviewer Governance** | Formally approve manual reviewer authorization model (`ReviewerGuard` key rotation/access), reviewer SLA, non-government-ID evidence allowlist (`student_enrolment_letter`, `iitm_portal_screenshot`, `term_fee_receipt`), and 30-day evidence retention schedule. | `services/api/src/modules/verification/verification.service.ts`, `verification.controller.ts` | **PENDING HUMAN APPROVAL** |
| **APR-05** | **IIT Madras Non-Affiliation & Independent Trademark Review** | Counsel review of all IIT Madras BS programme descriptions and non-affiliation disclaimers across `/`, `/eligibility`, `/terms`, `/support`, and email templates. | `apps/web/app/eligibility/page.tsx`, `apps/web/components/PublicFooter.tsx`, `identity.service.ts` | **PENDING HUMAN APPROVAL** |
| **APR-06** | **Data Retention, Purge & Legal Hold Sign-Off** | Sign off on automated purge intervals (`30d` deleted account grace, `30d` unmatch quarantine, `90d` block quarantine, `7d` expired auth tokens, `30d` verification evidence TTL) and confirm `DISABLE_RETENTION_WORKER` / `RETENTION_DRY_RUN` target env settings. | `services/api/src/modules/retention/retention-purge.service.ts` | **PENDING HUMAN APPROVAL** |
| **APR-07** | **LiveKit Audio Calling & Third-Party Subprocessor Sign-Off** | Approve DPAs and cloud data-region posture for Vercel/host, PostgreSQL, Redis, Cloudflare R2, Resend, and LiveKit Cloud, confirming no default audio call recording. | `services/api/src/modules/calling/calling.service.ts`, `livekit-provider.adapter.ts` | **PENDING HUMAN APPROVAL** |
| **APR-08** | **Human Phase Gate & Production Release Authorization** | Explicit written authorization from Product/Founder owner after closing Staging Infrastructure, Support Config, and Manual AT QA gates. | `AGENTS.md` | **PENDING HUMAN APPROVAL** |

---

## 3. Blockers & Boundary Compliance

- No legal entity names, grievance officer identities, or support mailboxes were invented or hard-coded.
- No phase exit or production release approval is claimed by this audit.
