# Pixel Signal: Living Field — System Architecture

**Module Ownership:** `apps/web/lib/living-field-config.ts`, `apps/web/lib/living-field-controller.ts`, `apps/web/components/pixel-signal/LivingFieldContext.tsx`, `apps/web/components/pixel-signal/PixelSignalField.tsx`, `apps/web/components/SiteChromeGuard.tsx`.

---

## 1. Existing Components Reused

- **`PixelSignalField`** (`apps/web/components/pixel-signal/PixelSignalField.tsx`) remains a **100% pure Server Component** (zero `'use client'`, zero React hooks, zero `Math.random()`), preserving full deterministic SSR output and static `member` / `ambient` / `public` / `auth` variants.
- **`pixel-field-data.ts`** retains deterministic orthographic grid geometry (`DESKTOP_PIXEL_CELLS` 1600x1000, `MOBILE_PIXEL_CELLS` 430x880).
- **`SiteChromeGuard`** mounts one `<LivingFieldProvider>` inside `<AuthProvider>`, wiring route classification (`shell-routes.ts`) and live auth state into the active preset without duplicating shells or altering backend/BFF behavior.

---

## 2. Single-Controller Lifecycle Architecture

1. **Pure Configuration (`living-field-config.ts`):** `resolveLivingFieldPreset(pathname, { isErrorBoundary, isActiveMemberSession })` + `applyCapabilityOverrides(preset, capabilities)` return immutable presets cleanly decoupled from rendering code.
2. **Singleton Coordinator (`LivingFieldController`):**
   - Instantiated once inside `LivingFieldProvider`.
   - Discovers active decorative hosts (`[data-pixel-signal-field="true"][data-ps-interactive="1"]`) on mount, route transition, and `#main-content` DOM updates via a scoped `MutationObserver` (never activating inside `[aria-labelledby="error-boundary-heading"]` or `[aria-labelledby="not-found-heading"]`).
   - Attaches **at most one** set of `window`/`document` listeners (`pointermove`, `pointerdown`, `pointerleave`, `resize`, `scroll`, `focusin`, `focusout`, `visibilitychange`).
3. **Coalesced `requestAnimationFrame` Loop:**
   - Multiple pointer events coalesce into `(clientX, clientY)` with `1.5px` deadband filtering and schedule **at most one** `rAF`.
   - Frame updates mutate SVG attributes (`fill-opacity`, `x`, `y`, `width`, `height`) and GPU `translate3d` styles directly on preallocated nodes — **zero React `setState` calls per frame**.
   - Auto-sleeps (`rafId = null`) whenever parallax, ripples, trails, and excited pixels finish settling.
4. **Member Quiet & Visibility Cleanup:**
   - Navigating from `/login` or `/onboarding` to `/discover` (`ACTIVE_MEMBER` redirect fix verified cleanly in `apps/web/app/login/page.tsx`) calls `ctrl.setPreset(memberQuiet)` which cancels any `rAF`, resets every pixel & parallax layer to resting defaults, clears trail/ripple pools, sets `[data-living-ambient="0"]`, and removes **all** `window`/`document` listeners.
   - Logging back out cleanly restores single-controller interactivity on public routes without listener duplication.
   - Document `visibilitychange === 'hidden'` immediately pauses frames and clears transient effects.
