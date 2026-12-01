# THE INTERVAL: PIXEL SIGNAL — Phase 10 Application-Wide Audit

**Branch:** `design/pixel-signal-foundation`  
**HEAD:** `043ab5e071f8e3caee1bb343d5128c7152a27b9c` (`feat(chats): elevate /chats to THE INTERVAL UI, unblocked sending, and batched inbox queries`)  
**Audit Status:** `Verified` (frontend unit/SSR suites, clean production build, HTTP isolation, mocked Chromium QA, backend compiled unit suite) | `Not verified` (live end-to-end PostgreSQL/R2/Redis/LiveKit runtime)

---

## 1. Inspected Route Inventory

### Public Routes (`Verified`)
- `/` ([apps/web/app/page.tsx](file:///i:/saymyname/apps/web/app/page.tsx)) — Production Pixel Signal homepage
- `/eligibility` ([apps/web/app/eligibility/page.tsx](file:///i:/saymyname/apps/web/app/eligibility/page.tsx))
- `/safety` ([apps/web/app/safety/page.tsx](file:///i:/saymyname/apps/web/app/safety/page.tsx))
- `/privacy` ([apps/web/app/privacy/page.tsx](file:///i:/saymyname/apps/web/app/privacy/page.tsx))
- `/terms` ([apps/web/app/terms/page.tsx](file:///i:/saymyname/apps/web/app/terms/page.tsx))
- `/support` ([apps/web/app/support/page.tsx](file:///i:/saymyname/apps/web/app/support/page.tsx))
- `/not-found` ([apps/web/app/not-found.tsx](file:///i:/saymyname/apps/web/app/not-found.tsx)), `/error` ([apps/web/app/error.tsx](file:///i:/saymyname/apps/web/app/error.tsx)), `/global-error` ([apps/web/app/global-error.tsx](file:///i:/saymyname/apps/web/app/global-error.tsx))

### Authentication & Onboarding Routes (`Verified`)
- `/login` ([apps/web/app/login/page.tsx](file:///i:/saymyname/apps/web/app/login/page.tsx)) — Email + password authentication only; zero unimplemented Google OAuth controls.
- `/register` ([apps/web/app/register/page.tsx](file:///i:/saymyname/apps/web/app/register/page.tsx)) — Server HTTP `307` redirect to `/onboarding` preserving safe `stage`, `email`, and internal `returnUrl`.
- `/onboarding` ([apps/web/app/onboarding/page.tsx](file:///i:/saymyname/apps/web/app/onboarding/page.tsx)) — 5-step verified registration, email OTP, 18+ age gate, 4-track IITM BS verification, and profile setup.
- `/forgot-password` ([apps/web/app/forgot-password/page.tsx](file:///i:/saymyname/apps/web/app/forgot-password/page.tsx))
- `/reset-password` ([apps/web/app/reset-password/page.tsx](file:///i:/saymyname/apps/web/app/reset-password/page.tsx))

### Authenticated Member Routes (`Verified`)
- `/discover` ([apps/web/app/(app)/discover/page.tsx](file:///i:/saymyname/apps/web/app/(app)/discover/page.tsx))
- `/likes` ([apps/web/app/(app)/likes/page.tsx](file:///i:/saymyname/apps/web/app/(app)/likes/page.tsx))
- `/matches` ([apps/web/app/(app)/matches/page.tsx](file:///i:/saymyname/apps/web/app/(app)/matches/page.tsx))
- `/chats` ([apps/web/app/(app)/chats/page.tsx](file:///i:/saymyname/apps/web/app/(app)/chats/page.tsx))
- `/profile` ([apps/web/app/(app)/profile/page.tsx](file:///i:/saymyname/apps/web/app/(app)/profile/page.tsx))

### Isolated Dev-Only Routes (`Verified HTTP 404 in Production`)
- `/__dev/pixel-signal` and sub-routes (`shell-audit`, `auth-audit`, `phase7-audit`, `phase8-audit`, `phase9-audit`, `prototypes/*`)
- `/design-system` ([apps/web/app/design-system/page.tsx](file:///i:/saymyname/apps/web/app/design-system/page.tsx))

---

## 2. Design Token, Visual Language & Content Discipline (`Verified`)
- **Pixel Signal Palette & Semantic Tokens:** Inspected [pixel-signal.ts](file:///i:/saymyname/packages/design-tokens/src/pixel-signal.ts), [tokens.css](file:///i:/saymyname/packages/design-tokens/styles/tokens.css), [tailwind.config.ts](file:///i:/saymyname/apps/web/tailwind.config.ts), and [globals.css](file:///i:/saymyname/apps/web/app/globals.css). Surface hierarchy (`#070B16` Void, `#0A1430` Night, `#0D172A` Coal, `#14213A` Iron, `#1B2C49` Slate, `#223659` Elevated), typography scale (`Instrument Sans` + `JetBrains Mono`), and interactive Cobalt (`#1263CC` / `#0F56B5`) vs Brand Signal Blue (`#1677F2`) separation are consistent across migrated production routes.
- **Pixel Identity:** `PixelSignalField`, `PixelSignalMark`, `ConnectionSignalStudy`, and `PixelConnectionIndicator` remain restrained without sparkles, magic-wand icons, fake social counters, fake user online presence, or unnecessary gradients. Zero `sage` legacy Tailwind references remain.
- **Form Focus Styling Consistency:** Added consistent `focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF]` and accessible prompt labels in [ProfileEditorSection.tsx](file:///i:/saymyname/apps/web/components/profile/ProfileEditorSection.tsx).

---

## 3. Application-Wide Defects Found & Resolved (`Fixed`)
1. **Broken Route Link in Onboarding Step 5 (`StepProfileSetup.tsx`):** Replaced `<Link href="/guidelines">` (non-existent `404` route) with `<Link href="/safety">Safety Guidelines</Link>`.
2. **Duplicate / Contradictory Discovery Controls on `/profile` (§7.1):** Removed duplicate `Include in Discovery Queue` checkbox from [PreferencesSection.tsx](file:///i:/saymyname/apps/web/components/profile/PreferencesSection.tsx), derived effective paused status from `isPaused || (isPublished && !preferences.showInDiscovery)` in `/profile`, and synced `showInDiscovery: true` when publishing/resuming from Header or `Visibility`.
3. **Frontend vs Server Publication Gate Mismatch (§7.3):** Removed the discrepant `70%` header-only block on `/profile` `Publish to Discover` so both Header and `Visibility` buttons match the authoritative server `publishProfile()` contract (approved `18+` & student eligibility + clean display name + `>= 1` portrait + consent).
4. **Unapproved Statutory Deletion Framing (§7.2):** Updated `"30-Day DPDP Grace"` badge in [AccountSecuritySection.tsx](file:///i:/saymyname/components/profile/AccountSecuritySection.tsx) (UI text) to neutral `"30-Day Purge Window"` matching `IdentityService.deleteAccount()` behaviour while logging legal policy wording as `Requires external or legal approval`.
5. **Runtime Guard on `ThreadHeader.tsx`:** Guarded `Array.isArray(togetherGameSessions)` and `Array.isArray(togetherVirtualDates)` to avoid `.some()` crashes if malformed data arrives before array hydration.
6. **Accessible `h1` & `main` Landmarks:** See [PIXEL_SIGNAL_PHASE_10_ACCESSIBILITY_AUDIT.md](file:///i:/saymyname/docs/design/PIXEL_SIGNAL_PHASE_10_ACCESSIBILITY_AUDIT.md).
