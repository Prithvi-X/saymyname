# THE INTERVAL: PIXEL SIGNAL — Visual Playground Review (Phase 2)

**Status:** Verified in Development (`/__dev/pixel-signal`) across 6 Viewports  
**Production Safety:** Route enforces `notFound()` whenever `NODE_ENV === 'production'`, declares `robots: { index: false, follow: false }`, and is omitted from `apps/web/app/sitemap.ts`.  
**Existing Pages:** All live pages (`/`, `/login`, `/onboarding`, `/eligibility`, `(app)/*`, `Navbar`, `BottomNav`) remain unmigrated on Mineral Night.

---

## 1. Viewport Coverage & Responsive Verification

Tested `http://127.0.0.1:3005/__dev/pixel-signal` cleanly with **0 console errors**, **0 failed HTTP requests**, and **0 horizontal overflow**:

| Viewport | `html`/`body` Width | `maxChildRight` | Result |
|---|---|---|---|
| `1920 × 1080` | `1914.4px` | `1914.4px` | PASS (`<= 1920px`) |
| `1440 × 900` | `1434.4px` | `1434.4px` | PASS (`<= 1440px`) |
| `1024 × 768` | `1018.4px` | `1018.4px` | PASS (`<= 1024px`) |
| `768 × 1024` | `762.4px` | `762.4px` | PASS (`<= 768px`) |
| `390 × 844` | `384.8px` | `384.8px` | PASS (`<= 390px`) |
| `360 × 800` | `354.4px` | `354.4px` | PASS (`<= 360px`) |

---

## 2. Visual Sections & Design Comparisons Reviewed

1. **Interactive Workbench (`00`):** Verified runtime switching of `variant`, `intensity`, `pixelScale`, `pinkAccent`, and `motion`. Confirmed `pinkAccent="none"` removes all rose tones cleanly.
2. **Background Variants (`01`):**
   - `auth`: Replicates the upper-left electric-blue source, central-left cascade, lower-left rose bloom, and clean right negative-space balance matching `Futuristic Member Sign In Interface.png`.
   - `public`: Expands the atmospheric crest softly across top-stage sections.
   - `member`: Suppresses center density (`0.42×`) so feeds/lists keep clear contrast.
   - `ambient`: Minimal micro shimmer (`0.32×`) for isolated feature callouts.
3. **Intensity (`02`), Scale (`03`) & Pink Discipline (`04`):** Confirmed `medium` intensity + `mixed` scale + `default` pink (`none` / `subtle` / `default`) preserve clear visual balance without pink overtaking the dark-blue stage.
4. **Brand Mark Matrix (`05`):** Inspected `color`, `mono-white`, `mono-dark` (on `#F1F5FB`), `compact`, and `static` across `16px`, `24px`, `32px`, `48px`, `64px`, `96px`, `128px`, alongside existing `Logo` / `Symbol` (`apps/web/components/brand/`) and `PixelSignalLockup`.
5. **Motion (`06`):** Compared `motion="static"` (default) vs `motion="subtle"` (pure CSS opacity drift) vs `prefers-reduced-motion` static equivalents.
6. **Authentication Reference Composition (`07`):** Verified split dark canvas (`Two identities. One quiet interval.`), solid Coal Sign-In panel (`#0D172A`), thin blue border halo, accessible Cobalt `Sign In →` button (`#1263CC` hover `#0F56B5`, 5.70:1+ contrast), and explicit design-only `Continue with Google` (`Design Placeholder Only`) element.
7. **Pixel Influence Explorations (`08`):** Verified `ConnectionSignalStudy`, `PixelDissolutionStudy`, `PixelLoadingIdentity`, 5 unified `PixelEmptyStateStudy` presets, and `PixelConnectionIndicator` (`connecting`, `connected`, `reconnecting`).

---

## 3. Issues Caught & Resolved During Playground Verification

1. **Mobile `360×800` Eyebrow Over-Illumination:** Initial `MOBILE_PIXEL_CELLS` extended behind `PHASE 1 · VERIFIED IIT MADRAS...`. Refined `dyTop` / quiet band (`y: 215..700`) so upper pixels stay above the eyebrow and text contrast stays clear.
2. **Mobile Google Placeholder Badge Wrapping:** Fixed `DESIGN PLACEHOLDER ONLY` wrapping outside a fixed `h-11` flex box by switching to `min-h-[44px] py-2 flex-wrap gap-2 whitespace-nowrap`.
3. **Mobile Card Bottom Opacity & Arrow Wrap:** Upgraded Section 7 Sign-In card surface to opaque `#0D172A` with `flex-wrap whitespace-nowrap` footer links so lower-left bloom pixels never bleed behind small link text.

---

## 4. Recommended Page-Specific Defaults (For Future Phase 3+ Migrations)

- **`/login`, `/onboarding`, `/forgot-password`, `/reset-password`:** `variant="auth"`, `intensity="medium"`, `pixelScale="mixed"`, `pinkAccent="default"`, `motion="static"`.
- **`/`, `/eligibility`, `/safety`:** `variant="public"`, `intensity="medium"`, `pixelScale="mixed"`, `pinkAccent="subtle"`, `motion="static"`.
- **`/discover`, `/likes`, `/matches`, `/chats`, `/profile`:** `variant="member"`, `intensity="low"`, `pixelScale="medium"`, `pinkAccent="none"`, `motion="static"`.
- **Empty States / Callouts:** `variant="ambient"`, `intensity="low"`, `pixelScale="micro"`, `pinkAccent="subtle"`, `motion="static"`.

---

## 5. Remaining Note for Phase 3 Transition

- `/__dev/pixel-signal` remains **development-only** (`NODE_ENV === 'production' -> notFound()`). Remove or replace `/__dev/pixel-signal` cleanly when production Pixel Signal page migrations complete unless an internal styleguide route is explicitly approved.
