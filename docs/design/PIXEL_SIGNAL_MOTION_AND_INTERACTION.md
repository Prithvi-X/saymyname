# THE INTERVAL: PIXEL SIGNAL — Motion, Interaction & Reduced-Motion Spec

**Status:** Approved Phase 1 Foundation  
**Code Ownership:** `packages/design-tokens/src/pixel-signal.ts` (`pixelSignalMotion`), `packages/design-tokens/styles/tokens.css`, `apps/web/app/globals.css`

---

## 1. Motion Personality & Timing Tokens

Motion in SayMyName is **measured, crisp, and restrained** — signals lock into place without bouncy springs or distracting loops.

| Tier | Token (`--smn-ps-*`) | Duration | Easing | Usage |
|---|---|---|---|---|
| **Instant** | `--smn-ps-duration-instant` | `80ms` | `--smn-ps-ease-enter` | Pressed state feedback, micro opacity shift |
| **Micro** | `--smn-ps-duration-micro` | `120ms` | `--smn-ps-ease-enter` | Button hover, border highlight, toggle switch, focus halo |
| **Standard** | `--smn-ps-duration-standard` | `180ms` | `--smn-ps-ease-enter` | Tab underlines, filter chips, dropdown open |
| **Context** | `--smn-ps-duration-context` | `260ms` | `--smn-ps-ease-enter` | Modals, confirmation sheets, card advance in Discover |
| **Signature** | `--smn-ps-duration-signature` | `340ms` | `--smn-ps-ease-enter` | Mutual Match threshold celebration, Relationship activation, Interval mark settle |

- **Enter Curve:** `cubic-bezier(0.2, 0.7, 0.2, 1)` (swift arrival, calm settle)
- **Exit Curve:** `cubic-bezier(0.4, 0, 1, 1)` (clean dismissal, max `160ms`)
- **Banned Physics:** No rubbery overshoot springs (`bounce > 0`), no continuous looping ambient flashes inside forms or reading flows.

---

## 2. Standard Interactive Control States

Every clickable or focusable element implements all six deterministic states:

1. **Default:**
   - Primary CTA: `--smn-ps-blue-interactive` (`#1263CC`) fill, `#FFFFFF` text (`5.70:1`), `--smn-ps-radius-control` (`8px`), `min-height: 48px`
   - Secondary CTA: `--smn-ps-iron` (`#14213A`) fill, `1px` `--smn-ps-edge-control` (`#6489C4`) border, `--smn-ps-text-primary` (`#F1F5FB`) text
   - Form Input: `--smn-ps-coal` (`#0D172A`) fill, `1px` `--smn-ps-edge-control` border (`5.04:1`)
2. **Hover:**
   - Primary CTA shifts to `#0F56B5` (`6.96:1`) with subtle external `--smn-ps-glow-blue` (`0 0 24px rgba(22, 119, 242, 0.24)`)
   - Cards elevate background from `Iron` to `Slate` (`#1B2C49`) and crisp border contrast
3. **Active / Pressed (`.ps-control:active:not(:disabled)`):**
   - Primary CTA darkens to `#0D4A9E` (`8.43:1`) with tactile `transform: scale(0.98)` (`80–120ms`)
4. **Keyboard Focus (`.ps-focus-ring:focus-visible`):**
   - Mandatory `2px solid #5CB8FF` outline with `2px` offset + `--smn-ps-focus-halo` (`0 0 0 3px rgba(92, 184, 255, 0.32)`). Never suppress `:focus-visible` outlines.
5. **Disabled:**
   - `opacity: 0.55`, `cursor: not-allowed`, no hover glow, `scale(1)` static press immunity.
6. **Loading / Pending:**
   - Lock button width cleanly to prevent layout jitter, swap icon/label to deterministic spinner/text (`Verifying...`, `Sending...`), keep `aria-busy="true"` + `disabled`.

---

## 3. Reduced Motion (`prefers-reduced-motion: reduce`)

`packages/design-tokens/styles/tokens.css` and `apps/web/app/globals.css` enforce global reduced-motion safety:

- All transitions/animations collapse to `0.01ms` (`animation: none !important` on keyframe classes).
- `.ps-control:active:not(:disabled)` suppresses `transform: scale(0.98)` -> `transform: none !important`.
- State feedback remains explicit via color, border, opacity (`opacity: 1 !important`), and crisp text badges rather than movement.

---

## 4. Glass Class & Legacy Animation Transition Plan

Existing `.smn-glass-nav`, `.smn-glass-overlay`, `.smn-glass-control`, `.smn-surface-elevated`, `.smn-hero-plane-a`, `.smn-hero-plane-b`, and `.smn-ambient-*` selectors in `apps/web/app/globals.css` remain untouched during Phase 1 so `/` keeps its pre-migration Mineral Night rendering. Phase 2 (`app/page.tsx` redesign) will transition active `.smn-ambient-*` and `.smn-hero-plane-*` surfaces to Pixel Signal crisp surfaces and asymmetric pixel clusters before pruning unused legacy classes.
