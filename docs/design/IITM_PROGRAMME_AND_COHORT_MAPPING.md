# IITM Programme and Cohort Mapping

**Source of Truth:** [eligibility.ts](file:///i:/saymyname/packages/validation/src/eligibility.ts) & [iitm-identity-parser.ts](file:///i:/saymyname/packages/validation/src/iitm-identity-parser.ts)

---

## 1. Authoritative Branch Domain Mapping (Phase 1 Four Families)

| Exact Email Domain | Programme Code | Contract Enum (`ProgrammeFamily`) | Canonical Name |
|---|---|---|---|
| `ds.study.iitm.ac.in` | `ds` | `data_science_applications` | BS in Data Science and Applications |
| `es.study.iitm.ac.in` | `es` | `electronic_systems` | BS in Electronic Systems |
| `ae.study.iitm.ac.in` | `ae` | `aeronautics_space` | BS in Aeronautics and Space Technology |
| `mg.study.iitm.ac.in` | `mg` | `management_data_science` | BS in Management and Data Science |

- `study.iitm.ac.in` (root study domain) remains allowlisted for domain eligibility while mapping `programmeFamily = null` (`confidence: 'domain_only'`) if no branch subdomain is present, preserving manual fallback track selection safely.
- Campus/faculty/alumni/external domains (`@iitm.ac.in`, `@smail.iitm.ac.in`, `@gmail.com`, `@evilstudy.iitm.ac.in`) are strictly rejected using exact hostname equality (`Set.has(domain)`).

## 2. Google Workspace `hd` Verification Matrix
`isApprovedIitmGoogleWorkspaceIdentity({ email, hd })` requires:
1. Valid email local-part and exact match against `APPROVED_IITM_BS_EMAIL_DOMAINS` (plus optional `APPROVED_IITM_BS_EXTRA_DOMAINS` ending in `study.iitm.ac.in`).
2. Non-empty `hd` claim present in `APPROVED_IITM_BS_EMAIL_DOMAINS` (or `GOOGLE_ALLOWED_HOSTED_DOMAINS`).
3. Boundary consistency: `emailDomain === hd || emailDomain.endsWith('.' + hd)`.

## 3. Cohort Fields Semantics
- Derived cohort fields are named strictly `admissionYear` and `entryTerm` (representing initial joining cohort, e.g., `2026` / `January`) — never `currentYear` or `currentTerm`, as IITM BS learners progress asynchronously.
- Onboarding UI displays the detected programme cleanly (`Detected programme: BS in Data Science and Applications`) with a `Report incorrect mapping` support link (`/support?topic=programme-mapping`) instead of a mandatory dropdown when auto-detected.
