# THE INTERVAL: PIXEL SIGNAL — Engine Architecture (Phase 2)

**Status:** Phase 2 Implementation Complete  
**Components:**
- `apps/web/components/pixel-signal/pixel-field-data.ts`
- `apps/web/components/pixel-signal/PixelSignalField.tsx`
- `apps/web/components/pixel-signal/PixelSignalStudies.tsx`
- `apps/web/app/globals.css` (`.smn-ps-field-drift-*`, `.smn-ps-load-*`, `@media (prefers-reduced-motion: reduce)`)

---

## 1. Hybrid Vector + Atmospheric CSS Architecture

`PixelSignalField` is implemented as a **Server-Component-compatible**, zero-JavaScript-hook composite:

1. **Atmospheric Lighting Bed (`<div>` CSS Radial Gradients):**
   - Base canvas: Void (`#070B16`)
   - Upper-left directional beam: Electric Blue (`#1677F2`) + Ice Cyan (`#35C8F4`) crest falling off cleanly through midnight navy (`#0A1430`)
   - Lower-left emotional bloom: Controlled Rose (`#EB37A8`) + Orchid transition (`#835BE7`) anchored below center-left pixel clusters (scaled to zero when `pinkAccent="none"`)
   - Quiet right-side preservation: Right-half gradient layers remain near-black so foreground forms and text retain native Void/Coal contrast
2. **Deterministic Orthographic SVG Lattice (`<svg>`):**
   - Desktop/tablet lattice (`viewBox="0 0 1600 1000"`, `hidden md:block`, `preserveAspectRatio="xMinYMid slice"`) aligned to an architectural `40px` macro / `20px` medium / `10px` micro square grid.
   - Dedicated mobile lattice (`viewBox="0 0 430 880"`, `block md:hidden`, `preserveAspectRatio="xMidYMin slice"`) with custom `26px` / `14px` / `8px` proportions — avoiding naive uniform shrinking of desktop coordinates.
   - Determinism: Computed via fixed deterministic index hash math (`hash2d`) — **zero `Math.random()`**, zero hydration skew, reproducible across builds.

Why **SVG + CSS** instead of `<canvas>` or WebGL:
- **Zero client JS bundle weight:** Works cleanly inside Next.js React Server Components (`'use client'` not required).
- **Crisp vector edges at every DPI:** `1px` seams and sharp `0px` pixel corners stay razor-sharp across `1x`, `2x`, and `3x` Retina displays.
- **Zero resize-observer layout thrash:** Native SVG `viewBox` framing + CSS media breakpoints respond instantaneously.

---

## 2. Typed Component API & Safe Normalization

```ts
export interface PixelSignalFieldProps {
  variant?: 'auth' | 'public' | 'member' | 'ambient';
  intensity?: 'low' | 'medium' | 'high';
  pixelScale?: 'macro' | 'medium' | 'micro' | 'mixed';
  pinkAccent?: 'none' | 'subtle' | 'default';
  motion?: 'static' | 'subtle';
  className?: string;
}
```

Every optional string prop passes through explicit normalization helpers (`normalizeVariant`, `normalizeIntensity`, `normalizeScale`, `normalizePinkAccent`, `normalizeMotion`), defaulting cleanly to `auth` / `medium` / `mixed` / `default` / `static` on invalid inputs.

---

## 3. Variant Matrix

| Variant | Spatial Profile | Intensity Multiplier | Intended Future Scope |
|---|---|---|---|
| `auth` | Upper-left blue diagonal source → center-left cascade → lower-left rose bloom → quiet right column (`x >= 880` unobstructed) | `1.0×` | `/login`, `/onboarding`, `/forgot-password`, `/reset-password` |
| `public` | Wider diagonal atmospheric arc with balanced top halo and calm right/mid contrast zones | `0.92×` | `/` landing, `/eligibility`, `/safety` |
| `member` | Perimeter-only quiet wash (`x <= 520` non-bloom filter, gentle edges only) prioritizing content legibility | `0.42×` | `/discover`, `/likes`, `/matches`, `/chats`, `/profile` shells |
| `ambient` | Minimal micro/medium low-contrast whisper omitting bright mid-screen macro blocks | `0.32×` | Isolated feature callouts & empty-state cards |

---

## 4. Responsive, Accessibility & Reduced-Motion Strategy

- **Mobile adaptation:** On `<768px`, the dedicated `MOBILE_PIXEL_CELLS` composition pulls primary Electric Blue energy into `y: 0..290`, clears the middle (`y: 300..670`) where stacked headlines and form controls live, and anchors subtle rose modules below `y: 680` near the footer margin.
- **Zero click or keyboard interception:** Container enforces `aria-hidden="true"`, `pointer-events-none`, `select-none`, `overflow-hidden`, and `<svg focusable="false">`.
- **Motion discipline:** `motion="static"` by default. `motion="subtle"` adds slow `9s–15s` CSS opacity modulation (`.smn-ps-field-drift-0/1/2`) strictly within `app/globals.css`, automatically disabled (`animation: none !important; opacity: 1 !important`) inside `@media (prefers-reduced-motion: reduce)`.
- **Performance:** Zero external images, zero SVG `<filter>` Gaussian blur bottlenecks inside pixel tiles, deterministic static `<rect>` set (~136–180 desktop rects total before variant culling), zero React hooks.
