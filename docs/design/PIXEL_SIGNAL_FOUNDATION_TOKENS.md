# THE INTERVAL: PIXEL SIGNAL — Phase 1 Foundation Tokens

**Status:** Approved Phase 1 Foundation (Additive, Non-Breaking)  
**Branch:** `design/pixel-signal-foundation`  
**Primary Sources:** `new-design insp/SayMyName_Pixel_Signal_Full_Website_Redesign_Specification_v1.0.docx` (§05), `new-design insp/Futuristic Member Sign In Interface.png`, Document 10 (`THE INTERVAL`), WCAG 2.2 AA  
**Code Ownership:**
- `packages/design-tokens/src/pixel-signal.ts` (exported via `packages/design-tokens/src/index.ts`)
- `packages/design-tokens/styles/tokens.css` (`--smn-ps-*` custom properties)
- `apps/web/tailwind.config.ts` (`theme.extend.colors.ps`, `boxShadow.ps-*`, `borderRadius.ps-*`)
- `apps/web/test/pixel-signal-tokens.test.ts` (automated WCAG 2.2 AA validation)

---

## 1. Namespace & Preservation Strategy

Phase 1 introduces **zero visual regressions** to existing runtime routes. All existing Mineral Night CSS variables (`--smn-stage`, `--smn-surface-base`, `--smn-accent-iris`, `--color-*`) and Tailwind utility classes (`void`, `coal`, `iron`, `slate`, `iris`, `ember`, `success`, `warning`, `danger`) are preserved verbatim.

All Pixel Signal tokens live in the additive `--smn-ps-*` CSS namespace and `theme.extend.colors.ps.*` Tailwind namespace so Phase 2+ routes and components can opt in incrementally without breaking legacy routes mid-migration.

### Bugfix Applied in Phase 1
- Resolved two undefined `sage` Tailwind class references (`bg-sage/*`, `text-sage`, `border-sage/*`) in:
  - `apps/web/app/login/page.tsx` (`accountDeleted` notice -> `bg-success/10 border-success/35 text-success`)
  - `apps/web/components/AudioCallOverlay.tsx` (`connected` badge -> `bg-success/15 text-success border-success/35`)

---

## 2. Color Architecture & Token Mapping

### 2.1 Surface & Structural Hierarchy
| Token Role | TypeScript Path (`pixelSignalPalette` / `pixelSignalColors`) | CSS Variable | Hex / Value | Usage |
|---|---|---|---|---|
| Canvas Void | `void` / `bg.canvas` | `--smn-ps-void` | `#070B16` | Deepest midnight canvas backdrop |
| Stage Night | `night` / `bg.night` | `--smn-ps-night` | `#0A1430` | Atmospheric gradient stage & auth hero field |
| Base Surface | `coal` / `surface.base` | `--smn-ps-coal` | `#0D172A` | Primary app container & input background |
| Raised Card | `iron` / `surface.card` | `--smn-ps-iron` | `#14213A` | Standard panels, cards, list containers |
| Interactive Hover | `slate` / `surface.hover` | `--smn-ps-slate` | `#1B2C49` | Hover/selected state for cards & rows |
| Elevated Popover | `elevated` / `surface.elevated` | `--smn-ps-elevated` | `#223659` | Tooltips, dropdowns, floating overlays |
| Hairline Divider | `edge` / `border.subtle` | `--smn-ps-edge-subtle` | `#2B4266` | Subtle structural card/section rules (decorative only) |
| Default Border | `edgeDefault` / `border.default` | `--smn-ps-edge-default` | `#48699B` | Visible boundaries on Void/Night/Coal (`>=3.2:1`) |
| Control Border | `edgeControl` / `border.control` | `--smn-ps-edge-control` | `#6489C4` | Accessible WCAG 1.4.11 input/control outlines across all surfaces (`>=3.4:1`) |
| Focus Ring | `focusRing` / `border.focus` | `--smn-ps-focus-ring` | `#5CB8FF` | High-visibility keyboard `:focus-visible` indicator (`>=5.6:1`) |

### 2.2 Brand vs Accessible Interactive Accent Separation

Programmatic WCAG 2.2 luminance validation showed that raw **Brand Electric Blue (`#1677F2`)** paired with crisp `#FFFFFF` button text measures **4.24:1** (and **3.87:1** with Chalk `#F1F5FB`), failing the `4.5:1` threshold for normal body-sized CTA labels. Likewise, `#1677F2` text directly on Coal (`#0D172A`, **4.22:1**) or Iron (`#14213A`, **3.79:1**) fails `4.5:1` for small inline links.

To honor the Pixel Signal Electric Blue aesthetic without violating WCAG 2.2 AA, tokens are strictly separated by role:

| Accent Role | TypeScript Token | CSS Variable | Hex | Permitted Usage |
|---|---|---|---|---|
| **Brand Signal Blue** | `brand.blue` | `--smn-ps-blue-brand` | `#1677F2` | Brand mark signal, luminous pixel clusters, atmospheric glows, active indicators (`>=3.3:1` UI) |
| **Interactive Cobalt** | `interactive.primaryBg` | `--smn-ps-blue-interactive` | `#1263CC` | Accessible filled CTA button default (`5.70:1` w/ `#FFFFFF`, `5.21:1` w/ `#F1F5FB`) |
| **Interactive Hover** | `interactive.primaryHover` | `--smn-ps-blue-interactive-hover` | `#0F56B5` | Primary CTA hover fill (`6.96:1` w/ `#FFFFFF`) |
| **Interactive Active** | `interactive.primaryActive` | `--smn-ps-blue-interactive-active` | `#0D4A9E` | Primary CTA pressed fill (`8.43:1` w/ `#FFFFFF`) |
| **Inline Link Blue** | `text.accent` | `--smn-ps-text-accent` | `#6BB5FF` | Small inline links & interactive text labels (`6.44–9.06:1` across Void..Slate) |
| **Ice Cyan** | `brand.cyan` / `interactive.cyanBg` | `--smn-ps-cyan` | `#35C8F4` | Secondary energy highlights & dark-ink cyan pills (`10.03:1` w/ `#070B16`) |
| **Signal Rose (Brand)** | `brand.rose` | `--smn-ps-rose-brand` | `#EB37A8` | Rare (`<1.5%` budget) mutual-signal pixels & graphic highlights (`>=3.24:1` UI) |
| **Signal Rose (Text)** | `text.rose` | `--smn-ps-text-rose` | `#FF7CC9` | Legible small labels on dark cards (`6.86:1` on Iron, `5.97:1` on Slate) |
| **Bridge Orchid** | `brand.orchid` / `text.orchid` | `--smn-ps-orchid` / `--smn-ps-text-orchid` | `#835BE7` / `#B296FF` | Gradient harmonic bridge between Blue and Rose; `#B296FF` for legible small text |

### 2.3 Functional States
- **Success (`--smn-ps-success`):** `#77C5A1` on `#132B24` subtle fill (**7.35:1**)
- **Warning (`--smn-ps-warning`):** `#E6BC69` on `#2E2412` subtle fill (**8.54:1**)
- **Danger (`--smn-ps-danger`):** `#F07878` on `#34161D` subtle fill (**5.99:1**)

---

## 3. Script-Verified WCAG 2.2 AA Contrast Matrix

Measured programmatically by `apps/web/test/pixel-signal-tokens.test.ts` (38 semantic pairs, 100% pass):

| Pair ID | Foreground | Background | Ratio | Requirement |
|---|---|---|---|---|
| `text-primary-on-void` | `#F1F5FB` | `#070B16` | **17.96:1** | normal-text (`>=4.5:1`) |
| `text-primary-on-night` | `#F1F5FB` | `#0A1430` | **16.61:1** | normal-text (`>=4.5:1`) |
| `text-primary-on-coal` | `#F1F5FB` | `#0D172A` | **16.36:1** | normal-text (`>=4.5:1`) |
| `text-primary-on-iron` | `#F1F5FB` | `#14213A` | **14.67:1** | normal-text (`>=4.5:1`) |
| `text-primary-on-slate` | `#F1F5FB` | `#1B2C49` | **12.77:1** | normal-text (`>=4.5:1`) |
| `text-primary-on-elevated` | `#F1F5FB` | `#223659` | **11.03:1** | normal-text (`>=4.5:1`) |
| `text-secondary-on-void` | `#B6C3D6` | `#070B16` | **11.01:1** | normal-text (`>=4.5:1`) |
| `text-secondary-on-coal` | `#B6C3D6` | `#0D172A` | **10.03:1** | normal-text (`>=4.5:1`) |
| `text-secondary-on-iron` | `#B6C3D6` | `#14213A` | **8.99:1** | normal-text (`>=4.5:1`) |
| `text-secondary-on-slate` | `#B6C3D6` | `#1B2C49` | **7.83:1** | normal-text (`>=4.5:1`) |
| `text-secondary-on-elevated` | `#B6C3D6` | `#223659` | **6.76:1** | normal-text (`>=4.5:1`) |
| `text-muted-on-void` | `#8797B0` | `#070B16` | **6.63:1** | normal-text (`>=4.5:1`) |
| `text-muted-on-coal` | `#8797B0` | `#0D172A` | **6.04:1** | normal-text (`>=4.5:1`) |
| `text-muted-on-iron` | `#8797B0` | `#14213A` | **5.41:1** | normal-text (`>=4.5:1`) |
| `text-muted-on-slate` | `#8797B0` | `#1B2C49` | **4.71:1** | normal-text (`>=4.5:1`) |
| `text-muted-elevated-on-elevated` | `#98A7C0` | `#223659` | **4.96:1** | normal-text (`>=4.5:1`) |
| `cta-primary-text-default` | `#FFFFFF` | `#1263CC` | **5.70:1** | normal-text (`>=4.5:1`) |
| `cta-primary-text-hover` | `#FFFFFF` | `#0F56B5` | **6.96:1** | normal-text (`>=4.5:1`) |
| `cta-primary-text-active` | `#FFFFFF` | `#0D4A9E` | **8.43:1** | normal-text (`>=4.5:1`) |
| `cta-primary-chalk-safe` | `#F1F5FB` | `#1263CC` | **5.21:1** | normal-text (`>=4.5:1`) |
| `cta-cyan-text` | `#070B16` | `#35C8F4` | **10.03:1** | normal-text (`>=4.5:1`) |
| `link-accent-on-void` | `#6BB5FF` | `#070B16` | **9.06:1** | normal-text (`>=4.5:1`) |
| `link-accent-on-coal` | `#6BB5FF` | `#0D172A` | **8.25:1** | normal-text (`>=4.5:1`) |
| `link-accent-on-iron` | `#6BB5FF` | `#14213A` | **7.40:1** | normal-text (`>=4.5:1`) |
| `link-accent-on-slate` | `#6BB5FF` | `#1B2C49` | **6.44:1** | normal-text (`>=4.5:1`) |
| `cyan-text-on-iron` | `#35C8F4` | `#14213A` | **8.19:1** | normal-text (`>=4.5:1`) |
| `rose-text-on-iron` | `#FF7CC9` | `#14213A` | **6.86:1** | normal-text (`>=4.5:1`) |
| `orchid-text-on-iron` | `#B296FF` | `#14213A` | **6.65:1** | normal-text (`>=4.5:1`) |
| `status-success-on-subtle` | `#77C5A1` | `#132B24` | **7.35:1** | normal-text (`>=4.5:1`) |
| `status-warning-on-subtle` | `#E6BC69` | `#2E2412` | **8.54:1** | normal-text (`>=4.5:1`) |
| `status-danger-on-subtle` | `#F07878` | `#34161D` | **5.99:1** | normal-text (`>=4.5:1`) |
| `ui-control-border-on-coal` | `#6489C4` | `#0D172A` | **5.04:1** | ui-component (`>=3:1`) |
| `ui-control-border-on-iron` | `#6489C4` | `#14213A` | **4.52:1** | ui-component (`>=3:1`) |
| `ui-control-border-on-slate` | `#6489C4` | `#1B2C49` | **3.94:1** | ui-component (`>=3:1`) |
| `ui-focus-ring-on-coal` | `#5CB8FF` | `#0D172A` | **8.32:1** | ui-component (`>=3:1`) |
| `ui-focus-ring-on-slate` | `#5CB8FF` | `#1B2C49` | **6.49:1** | ui-component (`>=3:1`) |
| `ui-brand-blue-pixel-on-slate` | `#1677F2` | `#1B2C49` | **3.30:1** | ui-component (`>=3:1`) |
| `ui-brand-rose-pixel-on-elevated` | `#EB37A8` | `#223659` | **3.24:1** | ui-component (`>=3:1`) |

---

## 4. Legacy Glass & Ambient Class Inventory (Pre-Migration Map)

Legacy glass and ambient utility classes in `apps/web/app/globals.css` are **retained in Phase 1** so the live landing page and runtime surfaces retain full visual fidelity until Phase 2 migration:

| Selector (`apps/web/app/globals.css`) | Active Usage | Phase 1 Status | Planned Disposition |
|---|---|---|---|
| `.smn-glass-nav`, `.smn-glass-overlay`, `.smn-glass-control` | Defined in `apps/web/app/globals.css:455-513` (0 current TSX references) | Retained | Remove unused frosted-glass rules after confirming no dynamic consumers in Phase 2 |
| `.smn-surface-elevated` | `apps/web/app/page.tsx:183,289,368`, `onboarding/page.tsx`, `profile/page.tsx`, landing components | Retained | Migrate progressively to Pixel Signal `Coal`/`Iron` + crisp `Edge` / subtle blue elevation in Phase 2–4 |
| `.smn-ambient-hero`, `.smn-ambient-calm`, `.smn-ambient-discover` | `apps/web/app/page.tsx:125` (`.smn-ambient-hero`) | Retained | Replace with Pixel Signal `Void`/`Night` + asymmetric pixel light clusters in Phase 2 |
| `.smn-hero-plane-a`, `.smn-hero-plane-b`, `.smn-ambient-breathe` | `apps/web/app/page.tsx:129,133` | Retained | Replace cropped planes with Pixel Signal geometric clusters in Phase 2 |
