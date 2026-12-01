# THE INTERVAL: PIXEL SIGNAL — Phase 3 Component Mapping

Maps validated Phase 3 prototype components back to `apps/web` production modules in preparation for Phase 4+ migrations. **No production files were altered in Phase 3.**

---

## 1. Navigation & Brand Mapping

| Phase 3 Prototype Component | Target Production Location | Migration Strategy | Notes |
|---|---|---|---|
| `PixelSignalPublicHeader` | `apps/web/components/Navbar.tsx` (visitor branch) | **Refactor & Unify** | Align mobile toggle strictly at `md` (`768px`), remove `sm:flex` partial break |
| `PixelSignalMemberHeader` + `PixelSignalMemberMobileNav` | `apps/web/components/Navbar.tsx` (member branch) + `BottomNav.tsx` | **Refactor** | Apply `768px` tablet collision fix (collapse display name & verbose pills below `lg`) |
| `PixelSignalMark` + `PixelSignalLockup` | `apps/web/components/brand/{Logo,Symbol,ThresholdMark}.tsx` | **Integrate / Promote** | Replace Mineral Night Iris emblem tones once approved; keep `Wordmark` clean paths |
| `PixelSignalField` | `apps/web/components/pixel-signal/PixelSignalField.tsx` | **Reuse Directly** | Production-ready Server Component (`auth`, `public`, `member`, `ambient`) |

---

## 2. Auth, Onboarding & Core UI Primitives

| Phase 3 Prototype Element | Target Production Location | Strategy | Notes |
|---|---|---|---|
| Sign-In card + `Show`/`Hide` `44px` button | `apps/web/app/login/page.tsx` + new `PasswordInput` | **Refactor + Extract** | Extract shared `44×44px` `PasswordInput` across `/login`, `/onboarding`, `/reset-password` |
| `ps-onboarding-stepper` (5-col single row) | New `components/auth/PixelProgressStepper.tsx` + `app/onboarding/page.tsx` | **Extract & Replace** | Eliminates `2+2+1` mobile wrap; pair with modular step extraction (`onboarding` monolith) |
| Cobalt Primary CTA + Bordered Control Inputs | `apps/web/components/ui/{Button,Input}.tsx` | **Upgrade Tokens** | Swap `--smn-accent-iris` fills cleanly to `--smn-ps-blue-interactive` (`#1263CC`) & `#6489C4` borders |
| Google Visual Button | Omit OR guard behind feature flag (`D-PS-02`) | **Decision Pending** | Do NOT ship a fake Google button in production without verified OAuth API + BFF routes |

---

## 3. Member Workspaces (`Discover`, `Chats` & Related)

| Phase 3 Prototype Element | Target Production Location | Strategy | Notes |
|---|---|---|---|
| Profile-first `PrototypeDiscover` layout + `Filters` drawer | `apps/web/app/(app)/discover/page.tsx` | **Refactor Layout** | Keep real cursor/idempotency/MutualMatch hooks; remove duplicate rail & pill spam; keep mobile `Pass`/`Like` high above `BottomNav` |
| `PixelEmptyStateStudy` presets | `apps/web/components/ui/IntervalEmptyComposition.tsx` | **Consolidate** | Replace oversized rectangle empty cards cleanly across Discover, Likes, Matches, Chats |
| Clean split/single-view `PrototypeChats` + `⋯` Safety Menu | `apps/web/app/(app)/chats/page.tsx` (modularized) | **Split & Refactor** | Preserve WebSocket, VoiceNote, `AudioCallOverlay` (`Call`), and `TogetherModals` (`Together`) contracts verbatim |
| `PixelConnectionIndicator` | `apps/web/components/AudioCallOverlay.tsx` | **Integrate** | Pair cleanly with existing `badgeStyles` (`bg-success/15 text-success border-success/35`) |
| `PortraitArtwork` | Keep dev-only | **Prototype Mock Only** | Production continues using authenticated signed R2 image URLs + `Avatar` fallback initials |
