# THE INTERVAL: PIXEL SIGNAL — Phase 4 Implementation Report

**Branch:** `design/pixel-signal-foundation`  
**Starting HEAD:** `043ab5e071f8e3caee1bb343d5128c7152a27b9c` (preserved cleanly; uncommitted workspace)  
**Scope:** Production Global Shell, Public/Member/Mobile Navigation, Public Footer, Brand Lockup Integration, Opt-In Shared UI Component Variants, and `/design-system` HTTP 404 Isolation.

---

## 1. Summary of Changes

### Shell & Brand Modules Modified or Added
- `apps/web/lib/shell-routes.ts` *(Added)* — Explicit `classifyShellRoute()` classification (`public`, `auth`, `member`, `dev`).
- `apps/web/components/SiteChromeGuard.tsx` *(Modified)* — Consumes `classifyShellRoute(pathname)` to render global chrome on `public`/`auth`/`member` and omit it cleanly on `/__dev/*`.
- `apps/web/components/Navbar.tsx` *(Modified)* — Pixel Signal public & member headers, unified `md` (`768px`) mobile drawer breakpoint (fixing `640–767px` dual button+hamburger overlap), compact tablet member header with `Account` dropdown (fixing `768px` nav collision), live session/eligibility verified indicator, and zero decorative arrows.
- `apps/web/components/BottomNav.tsx` *(Modified)* — Pixel Signal mobile bottom navigation (`62px` height, `#0D172A`, `min-h-[44px]` targets, `#1677F2` active top bar, `aria-current="page"`).
- `apps/web/components/PublicFooter.tsx` *(Modified)* — Minimal `#070B16` footer respecting `isMemberWorkspaceRoute()`.
- `apps/web/components/brand/{Logo,Wordmark,index}.ts` *(Modified)* — Integrates `PixelSignalMark` + Electric Blue wordmark dot while preserving legacy `symbolConcept` support.
- `apps/web/app/layout.tsx` & `apps/web/app/globals.css` *(Modified)* — Skip-link contrast updated (`#1263CC`) and mobile media queries aligned to `@media (max-width: 767.98px)` (eliminating the `767px` 1px navigation dead zone).
- `apps/web/app/design-system/{page.tsx,DesignSystemClient.tsx}` *(Modified / Split)* — Moved `/design-system` to a dynamic Server Component guard so production builds return genuine HTTP 404.

### Shared UI Primitives Enhanced (`apps/web/components/ui/`)
- Added `PasswordInput.tsx` (`44×44px` accessible reveal toggle).
- Updated `Button.tsx`, `Input.tsx`, `Badge.tsx`, `Tabs.tsx`, `Dialog.tsx`, `EmptyState.tsx`, `IntervalEmptyComposition.tsx`, `PageHeader.tsx`, `Avatar.tsx`, `StructuredListRow.tsx`, `Skeleton.tsx`, `Divider.tsx`, `MutualMatchDialog.tsx`, and `index.ts` with opt-in `theme="pixel-signal"` variants alongside preserved `'legacy'` defaults.

### Page Bodies & Backends Preserved Untouched
- Zero page bodies redesigned (`/`, `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`, `/login`, `/onboarding`, `/discover`, `/likes`, `/matches`, `/chats`, `/profile`).
- Zero NestJS API, Prisma schema, auth, OAuth, WebSocket, LiveKit, or R2 files altered.

---

## 2. Visual Evidence Archive

- **Pre-migration Baseline:** `docs/design/pixel-signal/phase4/baseline/` (17 screenshots across `/`, `/eligibility`, `/safety`, `/login`, `/onboarding`, `640px`, `767px`, `768px`, `1440px`, `390px`).
- **Post-migration Captures:** `docs/design/pixel-signal/phase4/after/` (28 screenshots across `/`, `/eligibility`, `/safety`, `/login`, `/onboarding`, and `/__dev/pixel-signal/shell-audit` spanning `1920×1080`, `1440×900`, `1024×768`, `768×1024`, `767×1024`, `640×800`, `390×844`, `360×800`).

---

## 3. Defects Discovered & Fixed During QA

1. **Pre-migration `640–767px` dual controls (`Navbar.tsx`):** Fixed by aligning desktop public action containers cleanly to `hidden md:flex` matching `md:hidden` hamburger trigger. Verified resolved at `640×800` and `767×1024`.
2. **Pre-migration `768px` tablet member nav collision (`Navbar.tsx`):** Fixed by switching `<1024px` right cluster to compact shield icon + `Account` menu dropdown (`0` overlap measured across `1024`, `900`, `820`, `768`).
3. **Discovered `767px` 1px mobile `BottomNav` dead zone (`globals.css`):** Fixed `@media (max-width: 767px)` -> `@media (max-width: 767.98px)` for `.nav-mobile-bar` and `.app-main-content`, verified at `767×1024` (`BottomNav` height `62px`, `TopNav` hidden) and `768×1024` (`TopNav` visible, `BottomNav` hidden).
4. **Static `/design-system` prerendering in `next build`:** Replaced client-only `notFound()` with a Server Component `force-dynamic` wrapper, verified returning `HTTP 404` under `next start`.

---

## 4. Known Scope Boundaries & Next Phase

- Existing page bodies (`/`, `/eligibility`, `/safety`, `/login`, `/onboarding`, `/discover`, `/likes`, `/matches`, `/chats`, `/profile`) still retain Mineral Night content styling until Phases 5–9 adopt `theme="pixel-signal"` page by page.
- Google OAuth remains intentionally absent (`D-PS-02`) pending a separate approved authentication epic.
