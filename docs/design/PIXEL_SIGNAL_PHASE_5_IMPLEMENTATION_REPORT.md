# THE INTERVAL: PIXEL SIGNAL — Phase 5 Implementation Report

**Branch:** `design/pixel-signal-foundation`  
**Starting HEAD:** `043ab5e071f8e3caee1bb343d5128c7152a27b9c` (preserved cleanly; uncommitted workspace)  
**Scope:** Migration of all six production public routes (`/`, `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`) plus error/not-found boundaries (`not-found.tsx`, `error.tsx`, `global-error.tsx`). Auth routes, member workspace routes, APIs, DB, OAuth, LiveKit, WebSockets, and R2 remained untouched.

---

## 1. Files Created & Modified

- **Created:**
  - `apps/web/components/public/PublicPageHeader.tsx`
  - `apps/web/components/public/PublicSection.tsx`
  - `apps/web/components/public/LegalDocumentLayout.tsx`
  - `apps/web/components/public/index.ts`
  - `apps/web/components/landing/LegacyHomePageArchive.tsx`
  - `apps/web/test/pixel-signal-phase5-public.test.ts`
  - `docs/design/pixel-signal/phase5/baseline/` (`12` baseline PNG captures)
  - `docs/design/pixel-signal/phase5/after/` (`34` post-migration captures)
  - `docs/design/PIXEL_SIGNAL_PHASE_5_PUBLIC_WEBSITE_SPECIFICATION.md`
  - `docs/design/PIXEL_SIGNAL_PHASE_5_LEGAL_CONTENT_AUDIT.md`
  - `docs/design/PIXEL_SIGNAL_PHASE_5_IMPLEMENTATION_REPORT.md`
- **Modified:**
  - `apps/web/app/page.tsx` (`179 B` route JS / `106 kB` First Load JS; canonical Pixel Signal Homepage)
  - `apps/web/app/eligibility/page.tsx` (`179 B` / `106 kB`)
  - `apps/web/app/safety/page.tsx` (`179 B` / `106 kB`)
  - `apps/web/app/privacy/page.tsx` (`179 B` / `106 kB`)
  - `apps/web/app/terms/page.tsx` (`179 B` / `106 kB`)
  - `apps/web/app/support/page.tsx` (`179 B` / `106 kB`)
  - `apps/web/app/not-found.tsx`, `apps/web/app/error.tsx`, `apps/web/app/global-error.tsx`
  - `apps/web/test/pixel-signal-components.test.ts`, `apps/web/test/pixel-signal-prototypes.test.ts` (scoped production page-body exclusion tests forward cleanly to unmigrated auth & member pages)

---

## 2. Verification Results Summary

- **Design Tokens (`@saymyname/design-tokens`):** `typecheck` & `build` PASS.
- **Web TypeScript (`@saymyname/web`):** `tsc --noEmit` PASS.
- **Unit Tests (`apps/web/test/*.test.ts`):** `60/60` PASS across `6` suites (`0` failed/skipped), including `4` new Phase 5 public-route & legal preservation tests.
- **ESLint & Next.js Production Build (`npm run --workspace=@saymyname/web build`):** PASS (`33/33` routes compiled; all 6 public pages compiled as static pure Server Components at `179 B` / `106 kB` First Load JS; `/robots.txt` & `/sitemap.xml` built cleanly).
- **`git diff --check`:** PASS (`0` whitespace/conflict issues).
- **Production `next start` Server Probe (`127.0.0.1:3016`):**
  - Public & Auth (`200 OK`): `/`, `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`, `/login`, `/forgot-password`, `/reset-password`, `/onboarding` (`10/10` PASS).
  - Protected Member Redirects (`307 -> /login`): `/discover`, `/likes`, `/matches`, `/chats`, `/profile` (`5/5` PASS).
  - `/register*` Redirect Safety: `4/4` PASS.
  - Dev/Archive Isolation (`HTTP 404`): `/design-system`, `/__dev/pixel-signal`, `/__dev/pixel-signal/shell-audit`, `/__dev/pixel-signal/prototypes*` (`9/9` PASS); `/non-existent` (`404`); `/sitemap.xml` (`200`, `has_dev=false`); `/robots.txt` (`200`).
- **Live Browser & Multi-Viewport Audit (`127.0.0.1:3006`):**
  - Covered `1440×900`, `1024×768`, `768×1024`, `390×844`, `360×800` across all 6 routes, plus `1920×1080`, `900×900`, `820×900`, `767×1024`, `640×800`, `430×932`, `375×812` on `/`, plus `/non-existent-route-check` (`404` boundary).
  - `0` console errors, `0` page errors, `0` failed HTTP responses (other than intentional `404`), `0` horizontal overflow, `0` header collisions, `0` decorative arrows.
  - Interactive `/privacy` TOC (desktop anchor scroll + mobile `<details>` toggle) and `/support` `<details>` FAQ expansion verified live.

---

## 3. Issue Classification

- **Resolved:** Unified dual `/` homepage rendering into canonical Pixel Signal homepage while preserving rollback archives; eliminated arrow suffixes on `/support` & `/`; unified narrow long-form reading layout across `/privacy` & `/terms`; converted all 6 public pages to lightweight Server Components (`179 B` page JS).
- **Accepted (In Scope):** Auth & member workspace pages remain Mineral Night until Phases 6–9; Google OAuth stays absent (`D-PS-02`).
- **Requires Approval:** Legal entity/grievance officer publication, explicit `30/180`-day retention phrasing in `/privacy`, effective date stamp, external support resource decisions, and production `SUPPORT_EMAIL` secret provisioning (detailed in `PIXEL_SIGNAL_PHASE_5_LEGAL_CONTENT_AUDIT.md`).
- **Blockers:** None.
