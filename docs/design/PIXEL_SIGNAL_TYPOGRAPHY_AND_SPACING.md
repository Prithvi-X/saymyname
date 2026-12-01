# THE INTERVAL: PIXEL SIGNAL — Typography, Spacing & Layout Foundations

**Status:** Approved Phase 1 Foundation  
**Code Ownership:** `packages/design-tokens/src/pixel-signal.ts`, `packages/design-tokens/styles/tokens.css`, `apps/web/app/globals.css`

---

## 1. Typeface Pairing

| Role | Stack | Runtime Loading | Notes |
|---|---|---|---|
| **Display & UI** | `var(--font-instrument-sans), 'Instrument Sans', system-ui, sans-serif` | Self-hosted via `next/font/local` in `apps/web/app/layout.tsx` (weights `400..700`) | Zero external Google Fonts network requests (CSP & offline safe) |
| **Monospace Metadata / Eyebrows** | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` | Local fallback stack | Used sparingly for structural IDs, BS programme codes (`BS-DSA`, `BS-ES`, `BS-AST`, `BS-MDS`), and uppercase eyebrows |

---

## 2. Responsive Typography Scale

Fluid `clamp()` custom properties prevent cramped mobile headings while delivering confident editorial scale on wide desktop viewports:

| Token | CSS Variable | Mobile Size | Desktop Size | Clamp Formula | Weight | Line Height | Tracking |
|---|---|---|---|---|---|---|---|
| `heroDisplay` | `--smn-ps-type-hero` | `38px` | `64px` (spec `60–72px`) | `clamp(2.375rem, 1.5rem + 3.2vw, 4.25rem)` | `700` | `1.04` | `-0.03em` |
| `pageTitle` | `--smn-ps-type-page` | `30px` | `44px` (spec `40–48px`) | `clamp(1.875rem, 1.45rem + 1.6vw, 2.75rem)` | `700` | `1.10` | `-0.025em` |
| `sectionHeading` | `--smn-ps-type-section` | `22px` | `28px` (spec `26–32px`) | `clamp(1.375rem, 1.2rem + 0.7vw, 1.875rem)` | `600` | `1.20` | `-0.02em` |
| `profileName` | `--smn-ps-type-profile` | `21px` | `24px` (spec `22–28px`) | `clamp(1.3125rem, 1.2rem + 0.45vw, 1.625rem)` | `600` | `1.22` | `-0.015em` |
| `cardTitle` | `--smn-ps-type-card` | `18px` | `20px` | `clamp(1.125rem, 1.05rem + 0.25vw, 1.25rem)` | `600` | `1.30` | `-0.01em` |
| `bodyLarge` | `--smn-ps-type-body-lg` | `16px` | `18px` | `clamp(1rem, 0.96rem + 0.2vw, 1.125rem)` | `400` | `1.60` | `0em` |
| `body` | `--smn-ps-type-body` | `16px` | `16px` | `1rem` | `400` | `1.60` | `0em` |
| `secondary` | `--smn-ps-type-secondary` | `14px` | `14px` | `0.875rem` | `400` | `1.50` | `0em` |
| `metadata` | `--smn-ps-type-meta` | `12px` | `13px` | `0.8125rem` | `500` | `1.40` | `0.01em` |
| `eyebrow` | `--smn-ps-type-eyebrow` | `11px` | `12px` | `0.75rem` | `600` | `1.30` | `0.10em` |

**Legibility Rules:**
- Long-form copy (`policy`, `eligibility`, `about`, `safety`, empty-state explanations) must stay within `55–72` characters per line (`max-width: var(--smn-ps-container-reading)` = `760px`).
- Never shrink form input text below `16px` (`1rem`) on mobile to avoid iOS Safari auto-zoom.

---

## 3. Responsive Breakpoints & Container Utilities

| Tier | Breakpoint | Gutter (`--smn-ps-gutter`) | Target Use |
|---|---|---|---|
| Mobile | `360px – 767px` | `16px` | Single-column workspaces, stacked CTAs, mobile bottom navigation |
| Tablet | `768px – 1279px` | `24px` | Split-pane or compact two-column cards; prevents mid-tier crowding |
| Desktop | `1280px – 1599px` | `32px` | Standard 12-column editorial & app shells |
| Wide Desktop | `>= 1600px` | `48px` | Hero arrival stages and dual-column Discover / Together views |

**Additive Layout Helpers (`apps/web/app/globals.css`):**
- `.ps-container-wide` (`1400px` max) — landing stage & marketing sections
- `.ps-container-shell` (`1280px` max) — authenticated workspaces (`/discover`, `/likes`, `/matches`, `/chats`)
- `.ps-container-reading` (`760px` max) — editorial/legal/eligibility documents
- `.ps-container-form` (`460px` max) — auth & onboarding focused cards

---

## 4. Geometry, Touch Targets & Safe Areas (Audit Remediation Rules)

Phase 0 responsive audits identified four structural failure modes to eliminate across Phase 2–4 component migrations:

1. **Corner Radii Discipline (Mixed Structural vs Pixel Geometry):**
   - Structural buttons/inputs: `--smn-ps-radius-control` (`8px`, tight `6px`)
   - Cards & panels: `--smn-ps-radius-panel` (`12px`, range `10–14px`)
   - Member media & avatars: `--smn-ps-radius-media` (`14px`)
   - Pixel light blocks: `--smn-ps-radius-pixel` (`0px` strict crisp edges)
2. **Touch Targets (`44px` minimum):**
   - Every mobile button, icon control, close button, and bottom-nav link must satisfy `.ps-touch-target` (`min-width: 44px; min-height: 44px`), and primary CTAs use `--smn-ps-control-height: 48px`.
3. **Viewport-Safe Photo Cards & Short Landscape / Laptop Heights (`1280x720`):**
   - Avoid brittle fixed pixel heights like `h-[460px]` that overflow on short laptop viewports. Prefer `max-height: clamp(320px, 52dvh, 480px)` with `aspect-[4/5]` or flexible scrollable inner panes (`min-h-0 flex-1`).
4. **Sticky Bottom Nav & Safe-Area Clearance:**
   - Authenticated mobile views with a sticky bottom bar must reserve `padding-bottom: calc(76px + env(safe-area-inset-bottom, 0px))` (`pixelSignalLayout.safeArea.bottomNavClearance`) so primary action buttons and chat composers are never occluded.
