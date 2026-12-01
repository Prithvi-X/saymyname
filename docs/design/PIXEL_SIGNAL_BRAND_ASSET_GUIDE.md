# THE INTERVAL: PIXEL SIGNAL — Brand Asset Guide (Phase 2)

**Status:** Phase 2 Master Asset System Approved for Preview  
**Component Location:** `apps/web/components/pixel-signal/PixelSignalMark.tsx`  
**Coexistence Rule:** Existing `components/brand/Logo.tsx`, `Symbol.tsx`, `Wordmark.tsx`, and `ThresholdMark.tsx` remain **unmodified** on all live routes until Phase 3+ migrations.

---

## 1. Visual Evolution: Interval Brackets + Central Pixel Signal

`PixelSignalMark` evolves SayMyName's architectural opposing brackets into the Pixel Signal visual language:
- **Opening & Closing Brackets:** Precision geometric stepped arms framing an interior negative void (the Interval).
- **Central Signal Pixel:** A sharp square dot (`rx=0`) positioned symmetrically at the aperture center `(21, 21, 6×6)` — rendered by default in rare **Signal Rose (`#EB37A8`)** on full-color builds, or configurable via `centerTone` (`'rose' | 'blue' | 'cyan'`).
- **Vector Purity:** Explicit `viewBox="0 0 48 48"`, zero external raster images, zero SVG filters/blurs, sharp `0px` pixel corners.

---

## 2. Official Variations

| Variant (`variant`) | Intended Context | Gradient Usage | Notes |
|---|---|---|---|
| `color` | Default digital hero & dark UI headers (`>= 32px`) | Directional Blue/Cyan `<linearGradient>` per bracket | Pair with dark Void/Night/Coal backgrounds |
| `mono-white` | Single-ink dark mode chrome, watermarks, accessible fallbacks | None (`#F1F5FB` solid) | Crisp AAA visibility across `#070B16`..`#223659` |
| `mono-dark` | Light documents, printable artifacts, inverted cards | None (`#070B16` solid) | Maintains crisp contrast on Chalk/White fills |
| `compact` | High-legibility `16px–24px` micro icons, mobile compact headers | None (`#1677F2`, `#35C8F4`, `#EB37A8` solid) | Thicker arm geometry (`7px` step) & wider center dot (`8×8` in `48` viewBox) so `16px` stays sharp |
| `static` | Favicons, PWA app icons, `data:image/svg+xml` bundles | None (zero `<defs>`) | Pure solid-fill paths safe for strict favicon parsers |

---

## 3. Scale, Proportions & Clear Space

- **Evaluated Size Ladder:** `16px`, `24px`, `32px`, `48px`, `64px`, `96px`, `128px`.
- **Minimum Size Rule:** Never render below **`16px × 16px`**. Use `variant="compact"` for `16px–24px` slots; use `color` or `mono-white` for `>= 28px`.
- **Clear Space:** Maintain an unobstructed margin of **`>= 0.5×` mark width** on all four sides (`16px` around a `32px` mark).
- **Wordmark Lockup (`PixelSignalLockup`):** Pairs `PixelSignalMark` with SayMyName's existing `Wordmark` (`Instrument Sans`-derived path geometry) separated by `0.35×` height (`gap-2.5` at `md`) without altering company spelling or wordmark letterforms.

---

## 4. Accessibility Usage

- **Interactive / Standalone Brand Graphic (`decorative={false}`, default):** Emits `role="img"`, `aria-label`, and semantic `<title>`.
- **Adjacent to Text Link / Lockup Wordmark (`decorative={true}`):** Emits `aria-hidden="true"` so screen readers announce the brand name once without redundant SVG announcements.

---

## 5. Incorrect Usage (Do-Nots)

- Do **not** stretch non-uniformly or round bracket/pixel corners (`rx > 0` breaks Pixel Signal geometry).
- Do **not** place CSS drop-shadow glows on `mono-white`, `mono-dark`, `compact`, or `static` variants.
- Do **not** place `color` on medium/light backgrounds (`#1677F2`/`#35C8F4` contrast drops below UI clarity). Use `mono-dark` on light surfaces.
- Do **not** embed `PixelSignalMark` inside normal form inputs, list item bullets, or button decorations.
