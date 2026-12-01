# SayMyName Pixel Signal — Global Footer Fix Report

**Date:** 2026-12-01  
**Repository:** `I:\saymyname`  
**Branch:** `design/pixel-signal-foundation`  
**Base HEAD:** `8635d2cffd2dd004d66694f049c7d277216316f4` (working tree changes remain uncommitted locally; **zero commits, pushes, merges, or deployments occurred for this task**).

---

## 1. Root Cause of Footer Placement & Visibility Defects

Investigation across `SiteChromeGuard.tsx`, `PublicFooter.tsx`, `shell-routes.ts`, `globals.css`, `layout.tsx`, and route layouts identified four compounding layout defects:

1. **Over-broad visibility guard in `PublicFooter.tsx`:** Previously `PublicFooter` only returned `null` for `isMemberWorkspaceRoute(pathname)`, causing the large 3-column public footer to render unnecessarily on all authentication/onboarding routes (`/login`, `/onboarding`, `/forgot-password`, `/reset-password`) and `/design-system`.
2. **Detached `mt-16` margin & mismatched `body` background (`#0B0D10`):** `PublicFooter` carried `mt-16` (`64px` top margin) outside the page containers, creating a `64px` dark stripe above the footer border (`gapAboveFooter: 64` measured in BEFORE Playwright checks) exposing the `#0B0D10` body background beneath `#070B16` page sections.
3. **Hardcoded `min-height` & unconditional `padding-bottom` on `.app-main-content` (`globals.css`):** `.app-main-content` enforced `min-height: calc(100vh - 66px); padding-bottom: 24px;` (desktop) and `min-height: calc(100vh - 128px); padding-bottom: 76px;` (mobile `<= 767.98px`) across *every* route.
   - On short public pages (such as `/not-found` at `1440×900`), `<main>` alone exceeded `100vh - 66px`, pushing the footer completely below the fold (`footerTop: 967`, `footerBottom: 1163`) instead of resting cleanly at the bottom of the viewport.
   - On public and auth mobile pages, the unused `76px` `BottomNav` clearance stacked with `mt-16` (`64px`) to create a `140px` blank gap above the footer.
   - On mobile `/chats` (`390×844`), `.app-main-content`'s extra `76px` `padding-bottom` stacked underneath `/chats`'s own `h-[calc(100dvh-64px)] overflow-hidden` container, increasing `scrollHeight` to `921px` (`77px` unintended overflow).
4. **Inconsistent horizontal width & mobile vertical sprawl:** `PublicFooter` previously used `.container-wide` (`max-width: 1200px`, fixed `32px` side padding even on `360px` mobile), misaligning the footer edges from the `Navbar` (`container-app`, `max-width: 1344px`, responsive `16px/24px/40px` gutters) and inflating mobile footer padding.

---

## 2. Route-Based Visibility Matrix

Centralized via `shouldShowPublicFooter(pathname)` in `apps/web/lib/shell-routes.ts` and enforced in both `SiteChromeGuard.tsx` and `PublicFooter.tsx`:

### Routes Where Public Footer IS Displayed (`1` instance per page)
- `/` (Homepage)
- `/eligibility`
- `/safety`
- `/privacy`
- `/terms`
- `/support`
- Public `not-found` fallback paths (`app/not-found.tsx`, via `'public'` shell classification)

### Routes Where Public Footer is HIDDEN (`0` instances)
- **Authentication & Onboarding:** `/login`, `/onboarding`, `/forgot-password`, `/reset-password`, `/register` (preserves redirect behaviour)
- **Authenticated Member Workspace:** `/discover`, `/likes`, `/matches`, `/chats` (and nested `/chats/*`), `/profile`
- **System / Error / Dev Routes:** `/design-system` (server `notFound()` in production), `/__dev/*` development preview routes, `error.tsx`, and `global-error.tsx`

---

## 3. Layout Ownership & Component Changes

- **`apps/web/lib/shell-routes.ts`:** Added exported helper `shouldShowPublicFooter(pathname)` so public footer eligibility has a single deterministic source of truth without altering `classifyShellRoute`.
- **`apps/web/components/SiteChromeGuard.tsx`:** Wrapped non-dev chrome in a true viewport-height flex-column document container (`<div data-shell-root={routeKind} className="min-h-[100dvh] flex flex-col bg-[#070B16] text-[#F1F5FB]">`), conditioned `<PublicFooter />` on `shouldShowPublicFooter(pathname)`, and let `<main id="main-content" className="app-main-content focus:outline-none">` grow naturally as `flex-1`.
- **`apps/web/app/globals.css`:**
  - Updated `body` background to `var(--smn-ps-void, #070B16)` and `min-height: 100dvh` (keeping legacy `--smn-stage: #0B0D10` token untouched).
  - Replaced hardcoded `.app-main-content` `calc(100vh - ...)` heights and unconditional `24px`/`76px` `padding-bottom` rules with clean flex ownership (`flex: 1 1 0%; display: flex; flex-direction: column; min-width: 0;`). (Verified all five member pages in `apps/web/app/(app)/` already apply their own explicit mobile `BottomNav` bottom clearance.)
- **`apps/web/components/PublicFooter.tsx`:**
  - Guarded with `if (!shouldShowPublicFooter(pathname)) return null;`.
  - Replaced `mt-16` with `w-full shrink-0` so the footer sits flush in document flow (`position: static`, `gapAboveFooter: 0`).
  - Aligned container to `.container-app` (`max-width: 1344px`, `16px/24px/40px` responsive horizontal gutters) and refined responsive vertical spacing (`py-8 sm:py-10 lg:py-12`, `gap-7 md:gap-8`, `min-h-[38px] md:min-h-[32px]` link rows, wrapping copyright bar).
- **Public & Fallback Flex Expansion:** Added `flex-1` to root containers in `apps/web/app/page.tsx`, `apps/web/app/eligibility/page.tsx`, `apps/web/app/safety/page.tsx`, `apps/web/app/support/page.tsx`, and `apps/web/components/public/LegalDocumentLayout.tsx`; centered `apps/web/app/not-found.tsx` and `apps/web/app/error.tsx` cleanly via `my-auto w-full`.

---

## 4. Duplicate Footer Verification

- Audited all files in `apps/web/app/` and `apps/web/components/` for `PublicFooter` and `<footer>` usages.
- Production `PublicFooter` (`data-testid="production-public-footer"`) has one global owner (`SiteChromeGuard.tsx`), while standalone dev prototypes under `components/pixel-signal/prototypes/` remain isolated to `/__dev/*`.
- Both SSR unit assertions (`apps/web/test/pixel-signal-footer.test.ts`) and live Playwright DOM checks confirmed `footerCount === 1` on every eligible public page and `footerCount === 0` on every auth, member, system, and dev route.

---

## 5. Automated Build & Test Verification

| Check | Command | Result |
| --- | --- | --- |
| **Web TypeScript check** | `npm --prefix apps/web run typecheck` | **PASS** (exit `0`, `0` errors) |
| **Full Web test suite** | `Set-Location apps/web; node --test test/*.test.ts` | **PASS** (`85 / 85` tests across `6` suites, including `4` new tests in `pixel-signal-footer.test.ts`; `0` fail, `0` skipped) |
| **Production Next.js build** | `npm --prefix apps/web run build` (Next.js `15.5.29`) | **PASS** (`33 / 33` static pages generated, exit `0`) |
| **Git hygiene** | `git diff --check` | **PASS** (exit `0`) |

---

## 6. Playwright Viewport & DOM Positioning Results (`next start`, production mode)

Measured against freshly built production server (`127.0.0.1:3005`) backed by live local API (`127.0.0.1:4000`) and ephemeral synthetic `ACTIVE_MEMBER` accounts (cleaned up immediately after capture):

| Route | Viewport(s) Tested | Footer Count | `gapAboveFooter` | Horizontal Overflow | Positioning / Notes |
| --- | --- | --- | --- | --- | --- |
| `/` | `1920×1080`, `1440×900`, `1024×768`, `768×1024`, `430×932`, `390×844`, `390×540`, `360×800` | `1` | `0px` (all 8 viewports) | `false` (all 8) | Follows CTA section cleanly (`mainBottom === footerTop`); aligned with Navbar `container-app`. |
| `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support` | `1440×900`, `390×844` (plus `768×1024`, `360×800` on `/privacy`) | `1` | `0px` (all) | `false` (all) | Long legal/informational pages end cleanly above footer top border with zero overlay. |
| Short public page (`/not-found`) | `1440×1080`, `1440×900`, `390×844` | `1` | `0px` (all) | `false` (all) | Pushed naturally to viewport bottom (`footerBottom === 1080` on `1080p`, `900` on `900p`). |
| `/login`, `/onboarding`, `/forgot-password`, `/reset-password` | `1440×900`, `390×844` | `0` | N/A | `false` (all) | Focused auth canvas; `scrollHeight === 900` (`1440×900`) and `844` (`390×844`) on `/login`, `/forgot-password`, `/reset-password`. |
| `/discover`, `/likes`, `/matches`, `/chats`, `/profile` | `1440×900`, `390×844` | `0` | N/A | `false` (all) | `BottomNav` intact on mobile; `/chats` mobile `scrollHeight` improved from `921px` to `845px` (eliminating `77px` phantom body overflow; remaining `1px` comes from Navbar `border-b`). |

---

## 7. Screenshots Captured (`docs/design/pixel-signal/footer-fix/`)

28 total screenshots captured and inspected across `public/`, `auth/`, and `member/`:

- **Public (`docs/design/pixel-signal/footer-fix/public/`):**
  - Before: `before-home-desktop-1440.png`, `before-home-mobile-390.png`, `before-privacy-desktop-1440.png`, `before-not-found-desktop-1440.png`
  - After: `home-desktop-1440.png`, `home-tablet-768.png`, `home-mobile-390.png`, `home-mobile-360.png`, `eligibility-desktop-1440.png`, `eligibility-mobile-390.png`, `privacy-desktop-1440.png`, `privacy-mobile-390.png`, `terms-desktop-1440.png`, `terms-mobile-390.png`, `support-desktop-1440.png`, `support-mobile-390.png`, `not-found-short-desktop-1440.png`
- **Auth (`docs/design/pixel-signal/footer-fix/auth/`):**
  - Before: `before-login-desktop-1440.png`, `before-login-mobile-390.png`
  - After: `login-desktop-1440.png`, `login-mobile-390.png`, `onboarding-mobile-390.png`
- **Member (`docs/design/pixel-signal/footer-fix/member/`):**
  - Before: `before-discover-mobile-390.png`, `before-chats-mobile-390.png`
  - After: `discover-mobile-390.png`, `matches-mobile-390.png`, `chats-mobile-390.png`, `profile-mobile-390.png`

---

## 8. Confirmations & Remaining Limitations

1. **Legal, Affiliate & Support Copy Preserved:** Confirmed no IIT Madras disclaimer text, cohort description, route destination, copyright wording, or neutral unconfigured `SUPPORT_EMAIL` fallback text was altered (`pixel-signal-footer.test.ts`).
2. **No Git Publish Actions Executed:** No `git commit`, `git push`, branch merge, or hosting deployment was performed for this task.
3. **Backend & Schema Untouched:** Zero edits to `services/api/` or `packages/database/`.
4. **Remaining Notes / Limitations:**
   - Mobile `/chats` measures `scrollHeight: 845px` inside an `844px` viewport (`1px` from `Navbar` `border-b` added below `h-[64px]`), with zero functional scrolling or BottomNav occlusion.
   - Because no remote R2 object upload is performed during synthetic member QA, synthetic member avatars render their initial fallbacks (`Avatar`) cleanly in member screenshots.
   - Pre-existing operational/legal/staging-provider release gates documented in `PIXEL_SIGNAL_RELEASE_READINESS_FINAL.md` remain unchanged.
