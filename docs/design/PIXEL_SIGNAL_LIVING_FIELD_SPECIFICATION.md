# Pixel Signal: Living Field — Interaction Specification

**Product:** SayMyName.in | THE INTERVAL  
**Scope:** Unified interactive pixel background before login (`MODE A` / `MODE B`) paired with calm quiet surfaces in the authenticated member workspace (`MODE C`) and isolated error/dev routes (`MODE D`).

---

## 1. Visual & Behavioural Modes

| Mode | Routes | Intensity | Pointer Proximity | Max Displacement | Trail Pool | Background Click Ripple | Parallax Layers (px) | Ambient Motion | Form Hover Dampening |
|---|---|---|---|---:|---|---:|---|---|---|
| `public-interactive` | `/` | `high` | Yes (`215px`) | `3.5px` | Up to `10` (`420ms`) | Safe background only (`740ms`) | `[2, 4, 6]` | CSS opacity drift | No |
| `public-interactive` | `/eligibility`, `/safety` | `low` | Yes (`175px`) | `2.2px` | Up to `7` (`360ms`) | Safe background only (`680ms`) | `[1.5, 2.5, 3.5]` | CSS opacity drift | No |
| `public-interactive` | `/support` | `low-medium` | Yes (`185px`) | `2.5px` | Up to `8` (`380ms`) | Safe background only (`700ms`) | `[1.5, 3, 4]` | CSS opacity drift | No |
| `public-interactive` | `/privacy`, `/terms` | `very-low` | Yes (`165px`) | `0px` | Disabled | Disabled | `[0, 0, 0]` | Disabled (`0`) | Yes (`0.5x`) |
| `auth-interactive` | `/login` | `medium` | Yes (`195px`) | `2.8px` | Up to `8` (`380ms`) | Safe background only (`700ms`) | `[1.5, 3, 4.5]` | CSS opacity drift | Yes (`0.25x`) |
| `auth-interactive` | `/onboarding`, `/forgot-password`, `/reset-password`, `/register` | `medium` | Yes (`180px`) | `2.2px` | Up to `7` (`350ms`) | Safe background only (`680ms`) | `[1.2, 2.4, 3.6]` | CSS opacity drift | Yes (`0.22x`) |
| `member-quiet` | `/discover`, `/likes`, `/matches`, `/chats`, `/profile` | `zero` | Disabled | `0px` | Disabled | Disabled | `[0, 0, 0]` | Disabled | N/A |
| `static` | `/_not-found`, `error.tsx`, `/__dev/*`, `/design-system` | `zero` | Disabled | `0px` | Disabled | Disabled | `[0, 0, 0]` | Disabled | N/A |

---

## 2. Core Behaviours

- **Cursor Proximity Illumination:** Cosine distance falloff over eligible pre-indexed SVG `<rect>` cells within `proximityRadius`; blue/cyan cells dominate (`1.0x`), while pink bloom cells respond at reduced scale (`0.3x`–`0.45x`) to preserve pink as a rare emotional accent.
- **Limited Displacement:** Nearby pixels shift subtly toward pointer up to `2.2–3.5px` (`maxDisplacementPx`), returning smoothly to `translate3d(0,0,0)` on settle or pointer leave.
- **Short-Lived Bounded Trail:** Circular fixed pool of `<= 10` square SVG `<rect>` elements stamped only when pointer moves `>= 20px` outside suppressed form zones; fades smoothly to `0` over `350–420ms`.
- **Safe Square-Pixel Click Ripple:** `8`-pixel symmetric square ring expanding `14 -> 80px` over `680–740ms` ONLY on non-interactive background `pointerdown` targets (`!target.closest(INTERACTIVE_SELECTOR)`).
- **Restrained 3-Layer Parallax:** Translates background lighting (`[data-ps-bg-gradient]`), main lattice (`desktop/mobile-pixel-lattice`), and foreground micro lattice (`desktop/mobile-foreground-lattice`) independently without moving text, marks, navigation, forms, or footers.
- **Device & Accessibility Adaptation:**
  - `prefers-reduced-motion: reduce`: disables pointer illumination, displacement, trails, ripples, parallax, and ambient CSS drift; preserves calm static pixel artwork.
  - Coarse touch pointers (`pointer: fine` false): disables cursor hover/trails/parallax; retains static composition plus optional safe empty-background tap ripple on non-legal routes (`ambient` touch scroll undisturbed).
