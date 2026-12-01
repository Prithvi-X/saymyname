# SayMyName Pixel Signal — Release Gate: Support Configuration & Assistive Technology QA

**Document Date:** 2026-12-01  
**Branch:** `design/pixel-signal-foundation`  
**HEAD:** `043ab5e071f8e3caee1bb343d5128c7152a27b9c`  
**Overall Gate Status:** `OPEN / NOT VERIFIED FOR PRODUCTION`

---

## 1. Support Contact Configuration Check

### 1.1 Environment Inspection Result (No Secret Values Exposed)
Non-secret key inspection across `.env.local`, `services/api/.env.local`, and `apps/web/.env.local`:
- `SUPPORT_EMAIL`: **empty / unset**
- `NEXT_PUBLIC_SUPPORT_EMAIL`: **empty / unset**

### 1.2 Current Application Fallback Behaviour (`PASS` for Non-Deceptive Behaviour)
- `apps/web/lib/public-config.ts` (`getConfiguredSupportEmail()`): returns `null` when both `SUPPORT_EMAIL` and `NEXT_PUBLIC_SUPPORT_EMAIL` are blank or lack `@`.
- `apps/web/app/support/page.tsx` (lines 166–184): renders the direct `mailto:` contact link only when `supportEmail` is configured; otherwise displays neutral fallback guidance (`"A dedicated direct support email address has not yet been published in this environment."`) without fabricating placeholder addresses.
- `apps/web/app/privacy/page.tsx` (lines 91–113) and `apps/web/components/PublicFooter.tsx` (lines 117–128): conditionally suppress `mailto:` links and display truthful fallback text when `supportEmail` is `null`.

### 1.3 Action Required
- **Gate Action:** Before staging beta or any public launch, provision a monitored institutional support/safety mailbox and set `SUPPORT_EMAIL` (and `NEXT_PUBLIC_SUPPORT_EMAIL` if client-rendered) in staging and production deployment secrets. Verify live rendering on `/support`, `/privacy`, and footer across SSR and hydrated renders.

---

## 2. Automated Accessibility Baseline (Already Verified)

The following programmatic and automated DOM/visual checks are verified as passing:
1. **WCAG 2.2 AA Contrast & Token Invariants (`pixel-signal-tokens.test.ts`):** All semantic Pixel Signal foreground/background pairings, border separation, and Signal Blue (`#1677F2`) brand-vs-accessible CTA separation pass programmatic checks.
2. **Focus Indicator Coverage:** Consistent `.ps-focus-ring` classes applied across interactive links, buttons, tabs, inputs, accordions (`<details>/<summary>`), filter controls, and dialog actions in migrated routes (`apps/web/app`, `apps/web/components`).
3. **Production Clean Build & Verification (`task-11150`, `task-11151`):**
   - `@saymyname/design-tokens` typecheck + build: **PASS**
   - `@saymyname/web` typecheck: **PASS**
   - Web unit & component suite: **81 / 81 PASS** (`6` suites)
   - `apps/web/.next/BUILD_ID`: built `2026-12-01T10:04:39Z` after latest web source modification (`2026-12-01T09:57:05Z`).

---

## 3. Manual Assistive-Technology & Keyboard QA Protocol (`NOT VERIFIED`)

Automated contrast and Playwright layout checks cannot substitute for real screen-reader and keyboard testing on OS/device hardware. Physical/OS assistive-technology execution was **NOT RUN / NOT VERIFIED** in this environment and must be signed off by human QA prior to launch.

### Checklist for Staging / Pre-Launch Execution

| Test Pass | Target Platform | Scenarios to Verify | Current Status |
| --- | --- | --- | --- |
| **AT-01: Keyboard-Only Navigation & Focus Management** | Windows Edge/Chrome (`Tab` / `Shift+Tab` / `Enter` / `Space` / `Esc`) | 1. Public header, footer, FAQ `<details>`, login & 5-stage onboarding progression.<br>2. Discover photo carousel buttons, card menu, Report/Block modal focus trap & focus restoration on `Esc`.<br>3. Filter drawer open/apply/close.<br>4. Likes tab switching (`Received` / `Sent`), withdraw dialog.<br>5. Chats thread list, composer send, voice recorder controls, Audio Call overlay focus return, Together dialogs, Profile tabs. | **NOT VERIFIED** |
| **AT-02: NVDA Screen Reader Sweep** | Windows + NVDA + Chrome/Edge | Verify landmark regions (`header`, `nav`, `main`, `footer`), form field labels & error associations (`aria-describedby` / live region announcements on validation error), modal `role="dialog"` / `aria-modal="true"`, unread count & badge clarity, image `alt` text on Discover/Matches/Profile photos. | **NOT VERIFIED** |
| **AT-03: VoiceOver Desktop & iOS Safari Sweep** | macOS + VoiceOver / iOS Safari (`390px`) | Verify swipe order across `BottomNav`, touch target sizing (`>= 44px`), mobile Chats split-view back-button focus announcement, VoiceNotePlayer slider/play state announcement, Audio Call incoming banner & accept/decline focus order. | **NOT VERIFIED** |
| **AT-04: Android TalkBack & Touch Target Sweep** | Android + TalkBack + Chrome (`360px`–`412px`) | Verify mobile drawer/menu announcements, onboarding DOB & BS track selection controls, keyboard inset behavior when virtual keyboard opens in Chat composer. | **NOT VERIFIED** |
| **AT-05: OS `prefers-reduced-motion` Check** | Desktop & Mobile OS reduced motion enabled | Verify Pixel Signal ambient artwork, modal transitions, and focus transitions suppress non-essential motion cleanly. | **NOT VERIFIED** |

---

## 4. Closure Criteria

1. Configure monitored `SUPPORT_EMAIL` across staging and production environments and verify non-fallback display on `/support`, `/privacy`, and footer.
2. Execute AT-01 through AT-05 on target staging devices/OS combinations and resolve any discovered screen-reader or focus-trap defects before clearing the release gate.
