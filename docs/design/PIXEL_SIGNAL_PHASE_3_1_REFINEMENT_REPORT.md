# THE INTERVAL: PIXEL SIGNAL — Phase 3.1 Refinement Report

**Branch & Starting HEAD:** `design/pixel-signal-foundation` @ `043ab5e071f8e3caee1bb343d5128c7152a27b9c`  
**Scope:** Focused chrome cleanup, Presentation Mode architecture, and mobile/desktop viewport layout refinement on dev-only prototypes (`/__dev/pixel-signal/prototypes/*`). Zero production pages, APIs, database schemas, or auth logic altered.  
**Refined Screenshot Archive:** `docs/design/pixel-signal/prototypes/refined/` (`14` presentation-mode PNGs; original Phase 3 screenshots retained untouched).

---

## 1. Root Causes & Architectural Changes

### 1.1 Duplicate Production Chrome Removal (`SiteChromeGuard.tsx` + `app/layout.tsx`)
- **Issue Discovered:** Phase 3 prototype screenshots rendered 3 stacked bars: production `Navbar`, `DEV PREVIEW` switcher bar, and the prototype's own Pixel Signal header (~104–170px vertical distortion), pushing Discover actions and Chats composer off-screen.
- **Root Cause:** `apps/web/app/layout.tsx` rendered `<Navbar />`, `<PublicFooter />`, and `<BottomNav />` unconditionally for all routes, including dev-only `/__dev/*`.
- **Change Made:** Created lightweight client wrapper `apps/web/components/SiteChromeGuard.tsx` referenced cleanly in `apps/web/app/layout.tsx`. For any `/__dev/` pathname (strictly blocked with HTTP `404` in production), it renders `{children}` directly without mounting production `Navbar`, `PublicFooter`, or `BottomNav` (no CSS `display: none` hacks). All production public and authenticated pages retain byte-identical DOM and styling.

### 1.2 Review Mode vs Presentation Mode (`PrototypeChromeContext.tsx` + `PixelSignalPrototypeChrome.tsx`)
- **Review Mode (default without `?mode=presentation`):** Displays a compact developer bar (`Gallery`, `Home`, `Sign In`, `Onboarding`, `Discover`, `Chats`, `Phase 2`, plus `[Presentation Mode]` button) and inline dev helpers (`Prototype State Inspector` in Onboarding, `Preview Empty` in Discover, `Chat State` in Chats).
- **Presentation Mode (`?mode=presentation` or clicking `Presentation Mode`):** Detaches `dev-prototype-chrome` (`count = 0`) and hides all dev inspectors/buttons completely so pages present identically to finished production UI. Navigation links across `PixelSignalPublicHeader` and `PixelSignalMemberHeader` propagate `?mode=presentation`; pressing `Escape` restores Review Mode.

---

## 2. Screen-by-Screen Refinements & Before/After Comparisons

### Prototype 1 — Public Homepage (`PrototypeHome.tsx`)
- **Before (Phase 3):** Clean composition, but mobile/desktop began 104px lower beneath duplicate `Navbar` + `DEV PREVIEW`.
- **After (Phase 3.1):** Single `PixelSignalPublicHeader`, tighter mobile vertical rhythm (`py-8 gap-4`), full-width/accessible CTA buttons above the fold at `390×844` and `360×800`.

### Prototype 2 — Member Sign In (`PrototypeLogin.tsx`)
- **Before (Phase 3):** At `390×844`, vertical stacking of emblem + headline + lock caption pushed the primary `Sign In →` button below the fold.
- **After (Phase 3.1):** Desktop `1440×900` stays faithful to `Futuristic Member Sign In Interface.png`. On `<lg` mobile viewports, the `[·]` mark and headline align side-by-side horizontally (`gap-3.5`), placing Hero + `Sign In` heading + Email + Password + **`Sign In →`** cleanly above the fold (`y = 537.8..585.8px` at `390×844`; `y = 524.1..572.1px` at `360×800`). Non-functional Google button retains explicit `Design Placeholder` marker.

### Prototype 3 — Onboarding (`PrototypeOnboarding.tsx`)
- **Stage & Mode Verification:** Verified all 5 interactive stages (`01 Account`, `02 Email`, `03 Age 18+`, `04 BS Track`, `05 Profile`) individually at `1440×900` and `390×844` in Presentation Mode with `Prototype State Inspector` cleanly removed (`y = 122px` desktop, `y = 106px` mobile single-row stepper).

### Prototype 4 — Discover (`PrototypeDiscover.tsx`)
- **Action-Placement Decision:** Introduced a **persistent sticky mobile action bar (`data-testid="ps-discover-mobile-actions"`, `sticky bottom-[60px] md:static`)** above docked `Mobile Member Prototype Navigation` alongside calibrated portrait height (`h-[220px] sm:h-[270px] md:min-h-[430px]`).
- **Verified Coordinates (Presentation Mode):**
  - `390×844`: `Pass` & `Like` span `y = 728..774px`, cleared `10px` cleanly above `BottomNav` (`y = 784..844px`).
  - `360×800`: `Pass` & `Like` span `y = 684..730px`, cleared `10px` cleanly above `BottomNav` (`y = 740..800px`).
- **Desktop:** Balanced portrait + editorial metadata + inline static `Pass`/`Like` footer without empty whitespace gaps.

### Prototype 5 — Chats (`PrototypeChats.tsx` + `prototypes/chats/page.tsx`)
- **Composer Architecture:** Wrapped Chats inside `h-[100dvh] flex flex-col overflow-hidden` (dev route page wrapper) → `flex-1 min-h-0 flex flex-col` inside `PrototypeChats` so `PixelSignalMemberHeader` (`shrink-0`), `ps-chats-message-stream` (`flex-1 min-h-0 overflow-y-auto`), `ps-chats-composer` (`shrink-0`, expandable `<textarea rows={1}>` + `Mic` + `Send`), and `PixelSignalMemberMobileNav` (`shrink-0 h-[60px]`) lock cleanly inside viewport bounds (`bodyHeight === viewport.height`, zero document scroll).
- **Verified Coordinates:**
  - `390×844`: Composer sits flush at `y = 719.2..784px` directly above `BottomNav` (`784..844px`).
  - `360×800`: Composer sits flush at `y = 675.2..740px` directly above `BottomNav` (`740..800px`).

---

## 3. Remaining Limitations (Static Prototype Scope)

- **Static Local Mock Composer:** Typing into Chats works locally; submitting messages clears the draft without appending real conversation records (`API`/`WebSocket` intentionally disabled).
- **Next.js Dev Indicator Badge:** Next.js renders its built-in circular `N` dev indicator in the bottom-left corner only during `next dev`; absent in `next build` / `next start` production bundles.
- **OS Software Keyboard Events:** Native mobile soft-keyboard resize animations cannot be emulated in headless Chromium; flex `100dvh` / `min-h-0` containment provides structural readiness for keyboard viewport adjustments.
