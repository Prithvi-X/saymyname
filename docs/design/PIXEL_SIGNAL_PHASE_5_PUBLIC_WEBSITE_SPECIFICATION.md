# THE INTERVAL: PIXEL SIGNAL — Phase 5 Public Website Specification

**Branch:** `design/pixel-signal-foundation`  
**Status:** Implemented Across All Six Production Public Routes + Error / Not-Found Boundaries  
**Shared Modules:** `apps/web/components/public/{PublicPageHeader,PublicSection,LegalDocumentLayout,index}.ts`

---

## 1. Shared Public Architecture

Every public page renders inside the single Phase 4 global shell (`SiteChromeGuard` -> `Navbar`, `<main id="main-content">`, `PublicFooter`, `BottomNav` gated for `ACTIVE_MEMBER`). None duplicate headers, footers, or logos.

| Reusable Primitive | Role | Server / Client | Layout Width |
|---|---|---|---|
| `PublicPageHeader` | Consistent page eyebrow, `H1` (`2rem–2.65rem`), description, optional aside motif, optional low-intensity `PixelSignalField` | Server Component | `standard` (`1040px`) or `wide` (`1344px`) |
| `PublicSection` | Alternating Void (`#070B16`) / Deep Night (`#0A1430/55`) sections with subtle `#2B4266` horizontal rules | Server Component | `standard` (`1040px`) or `wide` (`1344px`) |
| `LegalDocumentLayout` | Narrow long-form reading container (`max-w-[68ch]`), desktop sticky `Contents` rail, mobile native `<details>` jump bar | Server Component | `1040px` shell / `68ch` reading text |

---

## 2. Page-by-Page Design & Art Direction

| Route | Composition & Information Hierarchy | Pixel Signal Treatment | Primary / Secondary CTAs |
|---|---|---|---|
| `/` | Hero (left headline + right `Consent-First Architecture` signal study) → 3-step `How It Works` editorial columns (`#how-it-works`) → Trust & 4-Track Cohort list → Privacy & Consent 4-point grid → Closing `Begin verification` band | Full `public` `PixelSignalField` (medium, subtle lower-left rose bloom) + `ConnectionSignalStudy` | Primary: `Create Account` (`/onboarding`); Secondary: `Eligibility Guide` (`/eligibility`), `View Eligibility`, `Read Safety Guidelines` (`/safety`) |
| `/eligibility` | Header → Clean editorial structured rows for all 4 official IITM non-campus BS families → 18+ & Email-vs-Enrolment review distinction → Withheld identifiers & Independent platform panel | Subtle `ambient` low-intensity header field only | `Create Account` (`/onboarding`), `Read Safety Guidelines` (`/safety`) |
| `/safety` | Header + calm `ConnectionSignalStudy` aside → Matching & Private Interest vs Messaging/Calls/Together → Ruled `Blocking / Reporting / Unmatching / Exit Relationship Mode` table → Media isolation & location limits | Calm `member` low-intensity header field + `ConnectionSignalStudy` | `Read Privacy Notice` (`/privacy`), `Contact Support` (`/support`) |
| `/privacy` | `LegalDocumentLayout` header + status → 4 numbered legal sections inside crisp `68ch` reading stream + dynamic configured mailbox (`getConfiguredSupportEmail()`) | None behind legal body (reading-first) | Deep-linked anchor sections + `/support` |
| `/terms` | `LegalDocumentLayout` header + status → 4 numbered legal sections inside `68ch` reading stream | None behind legal body (reading-first) | Anchor sections + `/eligibility` |
| `/support` | Header → 2 direct self-service recovery cards (`Reset Password`, `Check Verification Status`) → 7 accessible `<details>` FAQ accordions covering verified topics → Support contact / in-app safety route notice | Subtle `ambient` low-intensity header field | `Reset Password` (`/forgot-password`), `Check Verification Status` (`/onboarding`), `Read Safety Guidelines` (`/safety`) |
| `not-found.tsx`, `error.tsx`, `global-error.tsx` | Centered `#0D172A` recovery surfaces on Void `#070B16` with `PixelSignalMark` and recovery controls (preserving `ChunkLoadError` auto-reload & `reset()` safely) | Centered `PixelSignalMark` (`40–44px`, no noise) | `Return Home`, `Sign In`, `Reload Page`, `Try Again` |

---

## 3. Homepage Feature Flag Consolidation Decision

- Prior to Phase 5, `apps/web/app/page.tsx` conditionally rendered `LandingPage` (`LANDING_PAGE_EDITORIAL_ENABLED === 'true'`) or `LegacyHomePage` (`false`/unset), causing environment divergence.
- **Canonical Rollout Decision:** `apps/web/app/page.tsx` now renders the unified Pixel Signal Homepage unconditionally across all environments (`179 B` client JS, static prerender `○ /`).
- **Rollback Preservation:** Legacy archives remain untouched in `apps/web/components/landing/LegacyHomePageArchive.tsx` and `apps/web/components/landing/LandingPage.tsx`, and `apps/web/lib/landing-flag.ts` remains intact so temporarily restoring either earlier homepage requires only switching the return statement inside `HomePage()`.

---

## 4. SEO & Discoverability

- Every route preserves its verified `metadata` title, description, canonical `alternates`, OpenGraph, and Twitter tags cleanly.
- `apps/web/app/sitemap.ts` indexes strictly `/`, `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`. Zero `__dev` or `/design-system` routes appear in `sitemap.xml`.
