# THE INTERVAL: PIXEL SIGNAL — Phase 4 Shared UI Component Variants

**Status:** Implemented with Opt-In Coexistence Strategy (`theme?: 'legacy' | 'pixel-signal'`, defaulting cleanly to `'legacy'`)  
**Exports Location:** `apps/web/components/ui/index.ts`

---

## 1. Coexistence & Adoption Strategy

Per Phase 4 isolation rules, **existing Mineral Night page bodies are not migrated yet**. Every upgraded shared UI component preserves its legacy appearance and tokens when `theme` is omitted (`theme = 'legacy'`), while exposing `theme="pixel-signal"` for the global shell and Phase 5–9 incremental page migrations. Zero `--smn-*` legacy CSS variables or dormant utility classes were removed.

---

## 2. Shared Component Variant Inventory

| Component | New / Enhanced Props | Pixel Signal Surface & Border Tokens | Interactive / State Support |
|---|---|---|---|
| `Button` (`Button.tsx`) | `theme`, `variant: 'primary' \| 'secondary' \| 'quiet' \| 'tertiary' \| 'ghost' \| 'destructive' \| 'icon-only' \| 'warm'`, `isLoading` (`aria-busy`) | Primary `#1263CC` (`hover:#0F56B5`, `active:#0D4A9E`, `#FFFFFF`); Secondary `#14213A` + `#48699B`; Quiet transparent; Destructive `#34161D` + `#F07878`; Icon-Only `44×44px` | Default, Hover, Active (`scale(0.98)`), Focus (`.ps-focus-ring` `#5CB8FF`), Disabled (`45%`), Loading spinner |
| `Input` (`Input.tsx`) | `theme`, `rightAction`, `readOnly` styling, `error`, `helperText` | `#070B16` Void fill, `#6489C4` control border (`5.04:1`), `#5CB8FF` focus ring, `#8797B0` distinguishable placeholder, `#F07878` error | Default, Focus, Error (`aria-invalid` + `role="alert"`), Disabled (`#0D172A`), Read-Only (`#0A1430`) |
| `PasswordInput` (`PasswordInput.tsx`) *(New)* | Wraps `Input`, `defaultVisible` | Inherits `Input` tokens + crisp Eye/EyeOff SVG toggle button (`44×44px` hit target) | `aria-pressed`, dynamic `"Show password"` / `"Hide password"`, disabled-safe |
| `Badge` (`Badge.tsx`) | `theme`, `variant: 'verified' \| 'success' \| 'programme' \| 'neutral' \| 'accent' \| 'warning' \| 'danger'` | `verified`/`success`: `#132B24`/`#77C5A1`; `warning`: `#2E2412`/`#E6BC69`; `danger`: `#34161D`/`#F07878`; `accent`: `#0A1430`/`#6BB5FF` | Meaningful semantic states only; `6px` architectural corners (no capsules) |
| `Tabs` (`Tabs.tsx`) | `theme`, `idPrefix`, `ariaLabel`, `TabItem.panelId` | `#2B4266` bottom rule, `#1677F2` active indicator, `#F1F5FB` / `#8797B0` text | Roving `tabIndex`, `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard switching, `aria-controls` |
| `Dialog` (`Dialog.tsx`) | `theme`, max-height scroll containment | `#070B16/85` solid dim backdrop, `#0D172A` panel, `#48699B` border (no heavy blur) | `Escape` close, Tab focus trap, focus restoration, `max-h-[90dvh]` scrollable body |
| `EmptyState` (`EmptyState.tsx`) | `theme`, `pixelArtwork` slot | `#0D172A` panel, `#2B4266` hairline, `#14213A` icon container | Concise copy, optional action button, ready for `PixelEmptyStateStudy` |
| `IntervalEmptyComposition` | `theme` | `#0D172A` container + `#070B16` artwork stage (`PixelEmptyStateStudy`) | Supports `discover`, `paused`, `likes`, `matches`, `chats` presets |
| `PageHeader` (`PageHeader.tsx`) | `theme`, `accent: 'iris' \| 'ember' \| 'neutral' \| 'blue' \| 'rose'` | `#2B4266` rule, `#F1F5FB` H1, `#B6C3D6` copy, `#1677F2` indicator dot | Clean responsive stack with right-aligned action slots |
| `Avatar` (`Avatar.tsx`) | `theme` | `#14213A` container, `#48699B` border, `#132B24`/`#77C5A1` verified badge | Preserves signed URLs provided by callers + clean monogram fallback |
| `StructuredListRow` | `theme` | Default `#0D172A`, Hover `#14213A`, Selected `#1B2C49`, Hairline `#2B4266` | Unchanged list density with optional media and trailing actions |
| `Skeleton` (`Skeleton.tsx`) | `theme` | `#14213A` shimmer fill (`motion-reduce:animate-none`) | Rectangular control/panel radius support |
| `Divider` (`Divider.tsx`) | `theme` | `#2B4266` hairline rule + sentence-case subtle label `#8797B0` | Horizontal divider or labeled rule |
| `MutualMatchDialog` | `theme` | Void `#070B16` match stage using `ConnectionSignalStudy` + `#FF7CC9` label | Balanced `Keep Discovering` + `Open Conversation` CTA actions |

---

## 3. Pixel Signal Brand Integration (`components/brand/`)

- `Logo.tsx` integrates `PixelSignalMark` alongside preserved `Wordmark.tsx` (`brandSystem?: 'pixel-signal' | 'interval'`). When `symbolConcept` (`'A' | 'B' | 'C'`) is explicitly provided (as in legacy `/design-system`), it retains legacy `Symbol.tsx`; otherwise it defaults cleanly to `PixelSignalMark` (`compact` at small sizes `<= 24px`, gradient `color` at `>= 30px`, `centerTone="rose"`) paired with `Wordmark` (`dotColor="#1677F2"`).
- `components/brand/index.ts` also re-exports `PixelSignalMark` and `PixelSignalLockup`.

---

## 4. Phased Page Adoption Pattern (Phases 5–9)

When migrating future pages (`/` in Phase 5, `/login` and `/onboarding` in Phase 6, `/discover` and `/likes` in Phase 7, `/matches` and `/chats` in Phase 8, `/profile` in Phase 9), pages adopt `theme="pixel-signal"` on UI primitives and `PasswordInput` incrementally without requiring a risky big-bang default flip.
