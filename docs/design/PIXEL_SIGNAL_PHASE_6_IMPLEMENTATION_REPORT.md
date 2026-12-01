# Pixel Signal Phase 6 — Implementation Report

> Phase 6.1 Authentication & Onboarding Final QA, Documentation and Closure

## 1. Branch and Starting HEAD

- **Branch**: `design/pixel-signal-foundation`
- **Starting HEAD**: `043ab5e071f8e3caee1bb343d5128c7152a27b9c`
- **No commits, pushes, merges, or deployments made** — all changes remain in the working tree.

## 2. Files Created & Modified in Phase 6 + 6.1

### Auth Shell and Shared Modules

| File | Purpose |
|---|---|
| `apps/web/components/auth/AuthSplitShell.tsx` | Two-variant auth shell (`split` / `quiet`) |
| `apps/web/components/auth/index.ts` | Barrel export |
| `apps/web/lib/onboarding-helpers.ts` | Pure validation, step mapping, constants (`shortLabel: 'Acct'` polished in 6.1) |

### Modular Onboarding Components

| File | Purpose |
|---|---|
| `apps/web/components/onboarding/OnboardingAlert.tsx` | 4-variant alert (`danger`/`warning`/`info`/`success`) |
| `apps/web/components/onboarding/OnboardingProgress.tsx` | 5-step horizontal progress bar |
| `apps/web/components/onboarding/StepAccountForm.tsx` | Step 01: IITM email + password registration |
| `apps/web/components/onboarding/StepEmailOtpForm.tsx` | Step 02: 6-digit OTP verification |
| `apps/web/components/onboarding/StepAgeForm.tsx` | Step 03: 18+ age gate |
| `apps/web/components/onboarding/StepStudentTrackForm.tsx` | Step 04: Programme/pathway/evidence |
| `apps/web/components/onboarding/StepVerificationReview.tsx` | Step 04B: Review / needs-info / rejected |
| `apps/web/components/onboarding/StepProfileSetup.tsx` | Step 05: 5-tab profile + publish (`flex-wrap` sub-tabs fixed in 6.1) |
| `apps/web/components/onboarding/index.ts` | Barrel export |

### Shared UI, Dev Harness & Tests

| File | Purpose |
|---|---|
| `apps/web/components/ui/PasswordInput.tsx` | Accessible 44×44px password visibility toggle |
| `apps/web/app/%5F%5Fdev/pixel-signal/auth-audit/page.tsx` | Dev-only visual harness over real extracted onboarding components |
| `apps/web/test/pixel-signal-phase6-auth.test.ts` | 5 unit/render/redirect/hygiene test cases |
| `apps/web/test/pixel-signal-components.test.ts` | Updated unmigrated/migrated page lists |
| `apps/web/test/pixel-signal-prototypes.test.ts` | Updated unmigrated/migrated page lists |

### Production Routes Migrated (and Preserved)

| Route | Action | Key Implementation Details |
|---|---|---|
| `/login` | Rewritten (`apps/web/app/login/page.tsx`) | `AuthSplitShell variant="split"`, `PasswordInput`, `EMAIL_NOT_VERIFIED` OTP resume link, `?deleted=1` confirmation, zero Google OAuth |
| `/forgot-password` | Rewritten (`apps/web/app/forgot-password/page.tsx`) | `AuthSplitShell variant="quiet"`, approved IITM domain validation, generic anti-enumeration success |
| `/reset-password` | Rewritten (`apps/web/app/reset-password/page.tsx`) | `AuthSplitShell variant="quiet"`, conditional token input (hidden when `?token=` present), two `PasswordInput` fields |
| `/onboarding` | Modularized (`apps/web/app/onboarding/page.tsx`) | Reduced from 1,371 lines to ~530 lines preserving authoritative backend `lifecycleState` machine and R2 uploads |
| `/register` | Unchanged (`apps/web/app/register/page.tsx`) | Safe redirect logic preserved verbatim |

## 3. Browser QA Tooling & Coverage

- **Tooling**: Direct local **Playwright 1.65.1** (`chromium`, headless, `deviceScaleFactor: 2`, dark scheme) running against local Next.js dev and production (`next start`) servers. No additional AI browser subagents were invoked.
- **Viewports Tested**:
  - `1440×900` (Desktop)
  - `1024×768` (`lg:` split activation boundary)
  - `768×1024` (Tablet)
  - `767×900` (Mobile-tablet breakpoint check)
  - `390×844` (Mobile)
  - `360×800` (Narrow mobile)
  - `390×540` (Reduced-height mobile keyboard simulation on `/login`)
- **Breakpoint Findings (`767px` vs `768px` vs `1024px`)**:
  - On `/login`, `AuthSplitShell` uses `lg:grid-cols-12` (`1024px+`) for the desktop hero split and displays the compact identity strip below `1024px` (`767px`, `768px`, `1023px`), with zero overflow (`scrollWidth === clientWidth`) across every tested width.

## 4. Visual Polish Issues Identified & Resolved in Phase 6.1

1. **Step 05 Profile Sub-Tabs Clipping on 390px/360px Mobile** (**Resolved**):
   - Initial Playwright audit flagged `clippedInputs: 1` on `onboarding-profile-390x844.png` because `"Photos & Publish"` scrolled off-edge in `overflow-x-auto`.
   - Fixed `apps/web/components/onboarding/StepProfileSetup.tsx` to use `flex-wrap` (`pb-2.5`), confirmed `clippedInputs: 0` across `390×844` and `360×800`.
2. **Completed Step 01 Progress Label Ellipsis on Narrow Mobile** (**Resolved**):
   - Completed Step 01 rendered `✓ Acco...` on `390px`/`360px` mobile.
   - Updated `STEP_META[0].shortLabel` in `apps/web/lib/onboarding-helpers.ts` from `'Account'` to `'Acct'`; verified clean non-truncated `✓ Acct` in Steps 02–05 mobile screenshots.
3. **Dev Overlay Pill in Error State Captures** (**Resolved**):
   - Initial dev-mode error captures on `/reset-password` displayed Next.js's bottom-left `1 Issue` badge. Re-captured clean error/success/mobile screenshots against production `next start` so zero developer overlays appear in any saved evidence.

## 5. Screenshot Evidence (`docs/design/pixel-signal/phase6/after/`)

Total **46 PNG files** (baseline directory `docs/design/pixel-signal/phase6/baseline/` preserved untouched):

- **Login (8)**: `login-{1440x900,1024x768,768x1024,767x900,390x844,360x800}.png`, `login-reduced-height-390x540.png`, `login-error-otp-resume-1440x900.png`
- **Onboarding (20)**:
  - Entry / Step 01 Account (8): `onboarding-{1440x900,1024x768,768x1024,767x900,390x844,360x800}.png`, `onboarding-account-{1440x900,390x844}.png`
  - Step 02 Email OTP (2): `onboarding-email-{1440x900,390x844}.png`
  - Step 03 Age 18+ (2): `onboarding-age-{1440x900,390x844}.png`
  - Step 04 BS Track (2): `onboarding-bs-track-{1440x900,390x844}.png`
  - Step 04B Review (2): `onboarding-review-{1440x900,390x844}.png`
  - Step 05 Profile (4): `onboarding-profile-{1440x900,390x844,360x800}.png`, `onboarding-profile-photos-1440x900.png`
- **Forgot Password (8)**: `forgot-password-{1440x900,1024x768,768x1024,767x900,390x844,360x800}.png`, `forgot-password-ratelimit-1440x900.png`, `forgot-password-success-1440x900.png`
- **Reset Password (10)**: `reset-password-{1440x900,1024x768,768x1024,767x900,390x844,360x800}.png`, `reset-password-with-token-{1440x900,390x844}.png`, `reset-password-error-1440x900.png`, `reset-password-success-1440x900.png`

## 6. Automated Verification & Production HTTP Results

| Check | Command / Server | Result |
|---|---|---|
| Design tokens typecheck & build | `npx tsc --noEmit; npm run build` (`packages/design-tokens`) | **PASS** |
| Web TypeScript check | `npx tsc --noEmit` (`apps/web`) | **PASS** |
| Web unit tests | `node --test test/*.test.ts` (`apps/web`) | **PASS (65/65 tests, 6 suites, 0 skipped)** |
| ESLint | `npx next lint` / `npx eslint` | **NOT RUN (Blocked by missing config)** — No `eslint.config.*`, `.eslintrc*`, or `@saymyname/web` `lint` script exists in repository |
| Production Next.js build | `npx next build` (`apps/web`) | **PASS (33/33 routes compiled)** |
| Production HTTP check (`next start -p 3005`) | `/login`, `/onboarding`, `/forgot-password`, `/reset-password`, public pages | **PASS (All 10 public routes HTTP 200)** |
| `/register` safe redirect | `/register`, `/register?stage=otp&email=...&returnUrl=/discover`, `/register?returnUrl=https://evil.example/hack` | **PASS (HTTP 307; external URL stripped)** |
| Protected route auth redirects | `/discover`, `/likes`, `/matches`, `/chats`, `/profile` | **PASS (HTTP 307 → `/login?returnUrl=...`)** |
| Dev route isolation in production | `/__dev/pixel-signal*`, `/design-system`, `/sitemap.xml` | **PASS (All 9 dev routes 404; sitemap clean)** |

## 7. Functional State Classification

- **Verified (Browser + Code/Unit Tests)**:
  - `/login` desktop/mobile layout, single header, zero Google OAuth, password visibility toggle (`type` & `aria-pressed`), keyboard `Tab`, empty validation, `?deleted=1` alert, browser-intercepted `EMAIL_NOT_VERIFIED` → OTP resume href, reduced-height `390×540` layout.
  - `/onboarding` Steps 01–05 + 04B rendered cleanly via browser-intercepted `lifecycleState` transitions; OTP empty check, DOB empty check, 4 programme options, 3 pathway options, optional evidence upload input reveal, publication checklist disabled gate without photo.
  - `/forgot-password` invalid domain error, browser-intercepted loading state, generic anti-enumeration success, 429 rate-limit feedback, and network failure alert.
  - `/reset-password` missing token validation, `?token=` hiding manual token input, password mismatch error, browser-intercepted expired token 400 error, loading state, success + "Proceed to Sign In".
  - `/register` safe redirect preservation and external URL stripping in live HTTP and browser navigation.
- **Unverified (Live Backend Persistence)**:
  - End-to-end live database mutation flows (PostgreSQL registration write, real email SMTP/OTP expiry & retry lockout, live R2 presigned PUT upload, backend password reset token verification) were not executed because this QA pass operates safely without creating real member accounts or writing synthetic data to a shared DB; error/transition branches were exercised via local browser-only route interception.
- **Accepted Limitations**:
  - ESLint is unconfigured in `apps/web` (no `eslint.config.*` or `.eslintrc*`).
  - Native mobile virtual keyboard resize cannot be triggered inside headless Chromium; mitigated via `390×540` reduced-height viewport test.
  - Dev-mode Playwright interactive reset-password navigation showed a React dev hydration attribute diff note (`caret-color: transparent` mismatch during focus/screenshot handling); absent in production build renders.

## 8. Phase 7 Status

**Phase 7 has NOT started.** Member application pages (`/discover`, `/likes`, `/matches`, `/chats`, `/profile`) and `Navbar.tsx` / `BottomNav.tsx` remain untouched beyond their Phase 4 global shell baseline.
