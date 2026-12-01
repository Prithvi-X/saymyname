# Pixel Signal Redesign — Decisions, Conflicts & Open Questions

---

## 1. Confirmed Facts & Authoritative Boundaries

- **Product & Security Authorities Unchanged:** Document 01 (`D-01`..`D-10`), Phase 2–5 Decision Register (`D-P2-00`..`D-P2-05`, `D-P35-01`..`D-P35-03`), `ADR-016`..`ADR-025`, and `AGENTS.md` override aesthetic preferences. Eligibility (18+ & 4 IITM non-campus BS tracks), manual review, R2 private photo rules, mutual-match chat gating, calling/Together consent, and `1100`-char / `5MB`/`60s` limits remain frozen.
- **Visual Direction Authority:** `SayMyName_Pixel_Signal_Full_Website_Redesign_Specification_v1.0.docx` supersedes **only** the conflicting visual clauses of Document 10 v1.0 (controlled pixel light fields, deep midnight navy `#070B16`–`#1B2C49`, Signal Blue `#1677F2`, Signal Cyan `#35C8F4`, rare Signal Rose `#EB37A8`), while keeping `THE INTERVAL` concept, `Instrument Sans`, `4–12px` architectural radii, and strict prohibition on random particles, uniform grids, decorative pixel rules, and widespread glassmorphism.
- **Confirmed Missing Capabilities (Verified in Codebase):**
  1. **Zero Web Admin/Reviewer Pages:** Reviewer queue/evidence/decision exist solely as `ReviewerGuard`-protected REST endpoints and CLI `scripts/review-verification-queue.mjs`.
  2. **Zero Google OAuth Backend/BFF Support:** Neither `@saymyname/api` nor `/api/auth/*` implements Google OAuth.

---

## 2. Document Conflicts Reconciled

| Conflict Area | Earlier Source | Pixel Signal v1.0 | Audit Resolution |
|---|---|---|---|
| **Pixel Fields & Blue/Rose Palette** | Doc 10 v1.0 banned pixels, bright blue/pink accents, and used `#0B0D10` Void + `#8580C4` Iris + `#E18A62` Ember. | Explicitly introduces controlled Pixel Signal compositions, `#070B16` navy Void, `#1677F2`/`#35C8F4` Blue/Cyan, and rare `<1.5%` `#EB37A8` Rose. | Follow Pixel Signal v1.0 (`Authority §02`); retain Mineral Night principles (calm surfaces, `Instrument Sans`, no pixel noise/checkers). |
| **Navigation & Auth Surface Glass** | `globals.css` (`smn-glass-nav`, `smn-glass-overlay`, `smn-ambient-breathe`) added backdrop blur and 14s ambient animation post-Doc 10. | Requires opaque dark member chrome (`Navbar`, `BottomNav`, `Dialog`) and static default backgrounds, permitting restrained translucency **only** on the split Auth/Hero form overlay. | Strip `.smn-glass-nav`, `.smn-glass-overlay`, and `.smn-ambient-breathe` during Phase 1/4 foundation cleanup. |
| **Route Architecture (`/register` vs `/onboarding`)** | Pixel Signal §12/§13 describes Step 1..5 Sign Up pages + Verification status. | Repo routes `/register` via permanent redirect (`apps/web/app/register/page.tsx`) into unified state-driven `/onboarding`. | Keep canonical `/onboarding` + `/register` redirect cleanly without fragmenting URLs unless requested. |

---

## 3. Architectural & Design Recommendations (Pre-Implementation)

1. **Pixel Background Implementation Technique:** Implement `PixelSignalField` using a **layered SVG cluster matrix + CSS linear dark radial masks** (zero HTML per-pixel `div` sprawl, zero continuous `requestAnimationFrame` canvas loop, native SVG `shape-rendering="crispEdges"`, instant `prefers-reduced-motion` compatibility, `< 8 KB` inline/component footprint) paired optionally with pre-rendered desktop/mobile `.webp`/`.avif` lighting backdrops if photographic softness around crisp pixels needs extra smoothness.
2. **Modularize Three Monolithic Pages While Redesigning:** Split `onboarding/page.tsx` (1371 lines), `chats/page.tsx` (3246 lines), and `profile/page.tsx` (1918 lines) into clean typed subcomponents matching Pixel Signal views so component tests stay maintainable and zero UI logic duplicates.
3. **Tablet (`768–1023px`) Chrome Fix as P0:** Fix the `Navbar.tsx` collision bug on tablet immediately in Phase 4 by keeping secondary metadata (`Display Name`, `Safety` label) collapsed until `lg` (`1024px`) and aligning visitor header breakpoints strictly at `md` (`768px`).

---

## 4. Open Questions Requiring Human Product / Design Decision Before Implementation (`NEED APPROVAL`)

| ID | Question | Options / Context |
|---|---|---|
| **`D-PS-01`** | **Primary Signal Blue CTA Button Text Contrast (`#1677F2`)** | Pixel Signal Table §07 specifies `"dark readable text where contrast allows"`; on `#1677F2`, pure white (`#FFFFFF` ~4.33:1, `>= 4.5:1` if darkened slightly to `#1266D4` or bold >= 18.67px large text) vs dark `#070B16` (~4.22:1). Confirm exact accessible Signal Blue shade + label contrast (`#FFFFFF` on `#1366D6` = **5.43:1 WCAG AA pass**!). |
| **`D-PS-02`** | **Google Sign-In Button on `/login` (`Futuristic Member Sign In Interface.png`)** | Reference artwork shows `"Continue with Google"`. Zero OAuth backend exists today (`D-P2-02`). Confirm: **Omit Google Sign-In during Pixel Signal UI redesign** (recommended per Spec §11/§21) OR commission separate backend Google OAuth + institutional-domain + account-linking security epic first? |
| **`D-PS-03`** | **Homepage Feature Flag (`LANDING_PAGE_EDITORIAL_ENABLED`)** | Currently `apps/web/app/page.tsx` ships TWO separate homepages (`LegacyHomePage` default `false` vs `LandingPage` w/ `two-lights` 3D assets when `'true'`). Confirm unifying `/` onto **one** canonical Pixel Signal Homepage (retiring `LegacyHomePage` + older `two-lights` Ember imagery) once Phase 5 lands. |
| **`D-PS-04`** | **Approved Vector Master for Logo & Interval Mark** | Pixel Signal §21 notes the reference PNG's glow-bracket mark is illustrative. Confirm evolving existing `Symbol.tsx` Concept A / `ThresholdMark` into the clean Pixel Signal master vector SVG rather than using rasterized mockup graphics. |
| **`D-PS-05`** | **Verification Reviewer Web UI** | No staff web UI exists in `apps/web`. Confirm keeping verification review strictly CLI/API (`scripts/review-verification-queue.mjs`) during this redesign, OR scoping a separate operational admin route later. |
