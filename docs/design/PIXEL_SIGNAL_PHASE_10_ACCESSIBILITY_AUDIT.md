# THE INTERVAL: PIXEL SIGNAL — Phase 10 Accessibility Audit

**Target Standard:** WCAG 2.2 AA  
**Verification Methods:** Programmatic luminance/contrast verification, semantic DOM/ARIA static assertions (`pixel-signal-phase10-audit.test.ts`), and Chromium Playwright DOM + keyboard inspection (`baseline-metrics.json`, `after-metrics.json`, `phase10-verify-chats-profile.mjs`).

---

## 1. Colour Contrast Audit (`Verified` / `Fixed`)

| Pair / Control | Ratio Before | Ratio After | Threshold & Verdict | Status |
|---|---|---|---|---|
| `#FFFFFF` on `#1263CC` (`interactiveBlue` CTA) | `5.70:1` | `5.70:1` | `>= 4.5:1` (Normal text AA) | `Verified` |
| `#FFFFFF` on `#0F56B5` (Primary CTA hover) | `6.96:1` | `6.96:1` | `>= 4.5:1` | `Verified` |
| `#FFFFFF` on `#1677F2` (`reset-password/page.tsx:79` hover link) | **`4.24:1`** (`FAIL`) | **`6.96:1`** (`hover:bg-[#0F56B5]`) | `>= 4.5:1` (Normal text AA) | `Fixed` |
| `#EB37A8` heart icon on `#1263CC` (`warm` Like / Like Back button) | **`1.53:1`** (`FAIL`) | **`4.82:1`** stroke `#FFE5F4` / **`3.46:1`** fill `#FFB3DE` | `>= 3.0:1` (UI components 1.4.11) | `Fixed` |
| `#F1F5FB` Chalk on `#070B16` Void / `#0D172A` Coal / `#14213A` Iron | `17.96` / `16.36` / `14.67:1` | Same | `>= 4.5:1` | `Verified` |
| `#B6C3D6` Silver on `#070B16` / `#0D172A` | `11.01` / `10.03:1` | Same | `>= 4.5:1` | `Verified` |
| `#8797B0` Ash on `#070B16` / `#0D172A` / `#14213A` / `#1B2C49` | `6.63` / `6.04` / `5.41` / `4.71:1` | Same | `>= 4.5:1` | `Verified` |
| `#98A7C0` Ash-Elevated on `#223659` Elevated | `4.96:1` | Same | `>= 4.5:1` | `Verified` |
| `#6BB5FF` Accent Blue on `#070B16` / `#0D172A` / `#14213A` / `#1B2C49` | `9.06` / `8.25` / `7.40` / `6.44:1` | Same | `>= 4.5:1` | `Verified` |
| `#77C5A1` on `#132B24` / `#E6BC69` on `#2E2412` / `#F07878` on `#34161D` | `7.35` / `8.54` / `5.99:1` | Same | `>= 4.5:1` | `Verified` |
| `#6489C4` control border on `#070B16` / `#48699B` on `#0D172A` | `5.54:1` / `3.21:1` | Same | `>= 3.0:1` (UI borders 1.4.11) | `Verified` |
| `#5CB8FF` focus ring on `#0D172A` | `8.32:1` | Same | `>= 3.0:1` (Focus indicator) | `Verified` |

---

## 2. Accessibility Defects Found & Resolved

### Issue A11Y-01 — Nested `<main>` Landmarks (`High` · `Fixed`)
- **Routes Affected:** `/discover`, `/likes`, `/matches`, `/profile`, `/onboarding`
- **Root Cause:** `SiteChromeGuard` already wraps routes inside `<main id="main-content" tabIndex={-1}>`, while those five pages rendered an inner `<main>` element.
- **Fix Made:** Replaced inner `<main>` containers on `discover/page.tsx`, `likes/page.tsx`, `matches/page.tsx`, `profile/page.tsx`, and `onboarding/page.tsx` with `<div ...>`, restoring a single top-level `<main id="main-content">` landmark on every production route (verified `nestedMain: false`, `hasMain: true` via production HTTP HTML checks).

### Issue A11Y-02 — Unreachable Keyboard Upload Control (`High` · `Fixed`)
- **Route & File Affected:** `/profile` -> [PhotoManagerSection.tsx](file:///i:/saymyname/apps/web/components/profile/PhotoManagerSection.tsx) (`+ Upload Portrait` and all 6 empty `Add Portrait` dropzone tiles) + [StepProfileSetup.tsx](file:///i:/saymyname/apps/web/components/onboarding/StepProfileSetup.tsx)
- **Reproduction:** Tabbing through the Photos section skipped `<input type="file" className="hidden" />` because `display: none` omits inputs from the keyboard focus sequence.
- **Fix Made:** Changed `<input type="file">` to `className="sr-only peer"` preceding the styled button/tile `<span>` with `peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[#5CB8FF]` (`focus-within` ring on tile cards). Playwright verified `display: block` and `canReceiveFocus: true`.

### Issue A11Y-03 — Dialog Escape Focus Restoration Dropped by Loading `disabled` Attribute (`Medium` · `Fixed`)
- **Route Affected:** `/profile` -> `Peer Preview` trigger button (`[data-testid="open-peer-preview-btn"]`)
- **Root Cause:** Setting native HTML `disabled={isLoadingPreview}` while fetching preview forced browser focus onto `<body>` before `<Dialog>` mounted, causing `previousFocusRef.current` to save `<body>` instead of the button.
- **Fix Made:** Replaced `disabled={isLoadingPreview}` with `aria-disabled={isLoadingPreview || undefined}` and click handler guard in `profile/page.tsx`. Playwright `phase10-verify-chats-profile.mjs` verified closing via `Escape` restores `document.activeElement` directly to `open-peer-preview-btn` (`restoredToTrigger: true`).

### Issue A11Y-04 — Missing `<h1>` on `/chats` Empty/Error/Ended & Mobile Thread Views (`Medium` · `Fixed`)
- **Route Affected:** `/chats` -> [chats/page.tsx](file:///i:/saymyname/apps/web/app/(app)/chats/page.tsx) & [IntervalEmptyComposition.tsx](file:///i:/saymyname/apps/web/components/ui/IntervalEmptyComposition.tsx)
- **Fix Made:** Added optional `titleTag?: 'h1' | 'h2'` to `IntervalEmptyComposition` (`titleTag="h1"` on `/chats` error, empty, and ended-connection pages, plus `/profile` error state), and rendered an `sr-only md:hidden` `<h1>` for active mobile chat threads. Playwright verified `visibleH1s: 1` across routes (`chats` populated mobile thread preserves desktop `h1` when list visible and `sr-only md:hidden` on mobile).

### Issue A11Y-05 — Prompt Response Textarea Label & Tailwind Spinner `prefers-reduced-motion` (`Medium` · `Fixed`)
- **Files Affected:** [ProfileEditorSection.tsx](file:///i:/saymyname/apps/web/components/profile/ProfileEditorSection.tsx), [globals.css](file:///i:/saymyname/apps/web/app/globals.css), [Button.tsx](file:///i:/saymyname/apps/web/components/ui/Button.tsx), [VoiceNotePlayer.tsx](file:///i:/saymyname/apps/web/components/VoiceNotePlayer.tsx)
- **Fix Made:** Added explicit `aria-label` on each dynamic prompt response `<textarea>`, and disabled `.animate-spin` and `.animate-pulse` under `@media (prefers-reduced-motion: reduce)` (`motion-reduce:animate-none` + global media rule).

---

## 3. Remaining Non-Blocking Notes (`Not verified` / `Non-blocking`)
- **Screen-Reader VoiceOver / NVDA Live Walkthrough (`Not verified`):** DOM semantics, ARIA attributes (`role="dialog"`, `aria-modal`, `role="tablist"`, `aria-selected`, `aria-live="polite"`, `role="alert"`), and keyboard navigation were verified programmatically and via Playwright, whereas physical AT (NVDA/VoiceOver) speech output was not manually tested.
- **Full `Tab` Cycle Across Every Modal Form (`Partially verified`):** Verified `Dialog` focus trap code, `Escape` closing, and `Peer Preview` focus restoration in Chromium; exhaustive multi-modal Tab traversal across Together games/dates modals was inspected in code rather than exhaustively automated.
