# Pixel Signal Redesign — Current State Audit (Phase 0)

**Project:** SayMyName.in (`I:\saymyname`)  
**Git Branch / Starting Commit:** `main` @ `043ab5e071f8e3caee1bb343d5128c7152a27b9c`  
**Worktrees Present (Untouched):** `I:\saymyname` (`main`), `I:\saymyname-landing` (`landing-page-repositioning`), `I:\saymyname-rate-limiting` (`security/api-rate-limiting`), `I:\saymyname-ui-redesign` (`product-ui-visual-overhaul`)  
**Working Tree Before Edits:** Clean for tracked source files; untracked reference folders/files only (`design/The_Shaking_Floor_Round_2_*`, `design/contact-sheet.png`, `design/reference-pack.html`, `new-design insp/`)  
**Audit Method:** Read-only code & token inspection + live local Next.js inspection at `http://127.0.0.1:3005` (`1440x900`, `768x1024`, `390x844`) + inspection of verified `(app)` screenshots under `docs/implementation/ui-overhaul/screenshots/`  

---

## 1. Repository Architecture & Tech Stack

### Workspace Layout
- `apps/web` (`@saymyname/web`): Next.js `15.1.0` (App Router, React `19.0.0`, Tailwind CSS `3.4.19`, TypeScript `5.8.0`).
- `apps/mobile`: Existing workspace directory (out of Phase 0 web redesign scope).
- `services/api` (`@saymyname/api`): NestJS modular monolith (`Identity`, `Verification`, `Profiles`, `Dating`, `Messaging`, `Realtime`, `Safety`, `Calling`, `Together`, `Retention`, `Health`).
- `packages/design-tokens` (`@saymyname/design-tokens`): Shared TS + CSS custom properties (`styles/tokens.css`, `src/colors.ts`, `src/typography.ts`, `src/spacing.ts`).
- `packages/contracts` (`@saymyname/contracts`), `packages/validation` (`@saymyname/validation`), `packages/database` (`@saymyname/database` / Prisma).

### Styling, Fonts, Icons & Media Architecture
- **Global Stylesheet & Tokens:** `apps/web/app/globals.css` imports `@saymyname/design-tokens/css` + Tailwind base/components/utilities + custom `.smn-*`, `.btn-*`, `.badge-*`, `.container-*`, and `@keyframes smn-threshold-*` utilities.
- **Font Loading:** Self-hosted `Instrument Sans` (`400`–`700`, normal & italic `.woff2` + `OFL.txt` in `apps/web/app/fonts/`) loaded via `next/font/local` (`--font-instrument-sans`), verified active in live browser inspection.
- **Icons:** Custom inline SVG icon library in `apps/web/components/icons.tsx` (no external Lucide/Heroicons package dependency).
- **Theme Management:** Dark-only currently (`lightColors = darkColors` alias in `packages/design-tokens/src/colors.ts`, superseding Document 03 light warm editorial palette with Document 10 "Mineral Night").
- **Auth & BFF Boundary:** Next.js `middleware.ts` enforces edge JWT signature presence on `/discover`, `/likes`, `/matches`, `/chats`, `/profile`; `app/(app)/layout.tsx` validates authoritative `/api/v1/identity/me` lifecycle state (`ACTIVE_MEMBER`); `/api/auth/*` and `/api/bff/v1/*` proxy to NestJS using `HttpOnly` cookies + double-submit `smn_csrf` header; WebSocket connects via single-use `/api/auth/ws-ticket`; LiveKit uses `livekit-client` `^2.25.0`; voice notes stream via same-origin `/api/bff/v1/messaging/media/:mediaId/stream`.
- **Landing Feature Flag:** `LANDING_PAGE_EDITORIAL_ENABLED` defaults to `'false'` (`LegacyHomePage` in `apps/web/app/page.tsx`); `'true'` renders `components/landing/LandingPage.tsx` (with pre-rendered 3D-led `.avif`/`.webp` assets in `public/images/landing/3d/`).

---

## 2. Complete Route Inventory

### Page Routes (17 Routes Across Public, Auth, Onboarding & Authenticated Member Flows)

| Route | Auth / Gate | Layout | Primary Components / Purpose | Key States |
|---|---|---|---|---|
| `/` | Public | `RootLayout` | Conditional: `LegacyHomePage` (`LANDING_PAGE_EDITORIAL_ENABLED=false`, default) or `LandingPage` (8 editorial bands when `'true'`) | Visitor vs signed-in CTA routing |
| `/eligibility` | Public | `RootLayout` | `EligibilityPage` — Phase 1 18+ rule, 4 approved BS families, In-Scope vs Out-of-Scope, verification boundary | Static guide + CTA to `/onboarding` |
| `/safety` | Public | `RootLayout` | `SafetyPage` — `CTRL-01..06` technical enforcement + 5 privacy commitments | Links to `/privacy` & `/support` |
| `/privacy` | Public | `RootLayout` | `PrivacyPage` — 4 structured data/privacy sections + conditional `SUPPORT_EMAIL` | Configured support email vs honest fallback |
| `/terms` | Public | `RootLayout` | `TermsPage` — Independent platform status, 18+ & BS rules, anti-scraping, pre-launch governance | Static legal copy |
| `/support` | Public | `RootLayout` | `SupportPage` — Recovery card (`/forgot-password`), review status card (`/onboarding`), support channel card | Configured email vs unconfigured notice |
| `/design-system` | Dev / Flagged (`404` status in prod) | `RootLayout` | `DesignSystemPage` — Mineral Night & Document 10 showcase | Note: currently renders UI while returning HTTP `404` status |
| `/login` | Public (guests/returning) | `LoginLayout` -> `RootLayout` | `LoginFormContent` — split identity/form card, `ThresholdMark`, email/password + show toggle | Empty, validation, `401`, `429`, `EMAIL_NOT_VERIFIED` OTP shortcut, `?deleted=1` notice |
| `/register` | Public | Server Redirect | `RegisterRedirectPage` — validates & preserves safe `stage`, `email`, `returnUrl` -> redirects to `/onboarding` | Canonical alias |
| `/onboarding` | Public -> Partial Auth | `OnboardingLayout` -> `RootLayout` | 5-step state machine (`register`, `otp`, `age`, `student`, `review`, `profile`, `suspended`) | Validation, 60s resend cooldown, OTP limit, underage reject, non-gov-ID R2 evidence upload, pending review, draft profile save, R2 photo upload & publish |
| `/forgot-password` | Public | `ForgotPasswordLayout` -> `RootLayout` | `ForgotPasswordPage` — neutral non-enumerating recovery request + non-prod `devResetToken` link | Validation, rate-limit, neutral confirmation |
| `/reset-password` | Public (token) | `ResetPasswordLayout` -> `RootLayout` | `ResetPasswordFormContent` — token + new password + confirm | Token missing/expired, validation, success (`Return to Sign In`) |
| `/discover` | `ACTIVE_MEMBER` | `MemberAppLayout` | `DiscoverPage` — candidate gallery, Pass/Like, full profile modal, `MutualMatchDialog`, Report/Block modals, right session rail | Loading skeleton, ready queue, empty feed, paused, `profile_incomplete`, broken photo fallback |
| `/likes` | `ACTIVE_MEMBER` | `MemberAppLayout` | `LikesPage` — `Tabs` (`Received` / `Sent`), `StructuredListRow`, Like Back / Pass / Withdraw, Inspect modal, `MutualMatchDialog`, Block/Report | Loading, empty (`IntervalEmptyComposition`), paused, one/many, `?tab=sent` |
| `/matches` | `ACTIVE_MEMBER` | `MemberAppLayout` | `MatchesPage` — split directory + detail workbench, photo selector, Unmatch / Block / Report dialogs | Loading, `emptyKind` (`initial` vs search), mobile detail slide-over |
| `/chats` | `ACTIVE_MEMBER` | `MemberAppLayout` | 2-pane thread list + active conversation, WebSocket + reconnect reconciliation, `VoiceNotePlayer` + recorder, `AudioCallOverlay`, `TogetherModals` (`Games`, `Virtual Dates`, `Relationship Mode`), Unmatch/Block/Report | Offline/reconnecting/connected, empty, unmatched/blocked, live calling phases, Together active states |
| `/profile` | `ACTIVE_MEMBER` | `MemberAppLayout` | `ProfilePage` — 6 `Tabs`: `overview`, `edit`, `photos`, `preferences`, `visibility`, `account` (sessions + step-up delete) | Hydrating, dirty unsaved bar, upload progress, photo limits, publish gate, pause toggle, delete confirmation |

### System, API BFF & Reviewer Inventory
- **Error / Boundary / Metadata Files (`6`):** `app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`, `app/(app)/loading.tsx`, `app/robots.ts`, `app/sitemap.ts`.
- **Next.js BFF Route Handlers (`14`):** `api/auth/{csrf,forgot-password,login,logout,me,refresh,register,resend-otp,reset-password,revoke-others,verify-otp,ws-ticket}/route.ts`, `api/bff/v1/identity/me/route.ts`, `api/bff/v1/[...path]/route.ts`.
- **Reviewer / Staff Web Routes (`0`):** None exist in `apps/web`. Manual verification operates via `ReviewerGuard`-protected API routes (`services/api/src/modules/verification/verification.controller.ts`) and CLI `scripts/review-verification-queue.mjs`.

---

## 3. Shared Component Inventory (`apps/web/components/`)

- **Brand (`4` primitives):** `Logo`, `Symbol` (`A`/`B`/`C`), `Wordmark`, `ThresholdMark` (`aligned` / `separated`).
- **UI Primitives (`13` modules):** `Button`, `Input`, `Badge`, `Avatar`, `Dialog`, `Divider`, `Tabs`, `EmptyState`, `IntervalEmptyComposition`, `MutualMatchDialog`, `PageHeader`, `Skeleton`, `StructuredListRow`.
- **Shell & Feature Modules (`8` modules):** `Navbar`, `BottomNav`, `PublicFooter`, `MemberSessionHydrator`, `AudioCallOverlay`, `VoiceNotePlayer`, `TogetherModals` (3 modals), `icons.tsx`.
- **Editorial Landing Sections (`8` sections, gated):** `LandingPage`, `LandingHero`, `AcrossCitiesSection`, `ProductPreview`, `HowItWorksSection`, `ProgrammeSection`, `TrustSection`, `ShareSection`.

---

## 4. Design System Audit: Current (`Mineral Night`) vs Target (`Pixel Signal v1.0`)

| Dimension | Current Repository (`Mineral Night`) | Pixel Signal v1.0 Specification | Gap / Conflict |
|---|---|---|---|
| **Void / Stage** | `#0B0D10` (`--smn-stage`) | `#070B16` | Shift neutral dark-charcoal base to deep midnight navy stage |
| **Ambient Stage / Coal** | `#12161B` | `#0A1430` (Night Art Stage) / `#0D172A` (Coal Surface) | Split decorative art backdrop from readable opaque `#0D172A` surfaces |
| **Raised / Active / Border** | `#1A2027` / `#252D37` / `#343D48` | `#14213A` / `#1B2C49` / `#2B4266` | Align secondary surfaces and panel dividers to cool navy tones |
| **Text Ramp** | Chalk `#F0F1EE`, Silver `#B6BDC4`, Ash `#8B949E` | Chalk `#F1F5FB`, Silver `#B6C3D6`, Ash `#8797B0` | Subtle cool-white shift; verify WCAG 2.2 AA (`4.5:1` / `3:1`) over rendered pixel zones |
| **Primary Accent** | Iris `#8580C4` (purple-violet) | Signal Blue `#1677F2` + Signal Cyan `#35C8F4` | Replace purple-violet controls with electric blue/cyan primary CTA and focus/active indicators |
| **Emotional / Secondary Accent** | Ember `#E18A62` (peach-terracotta) | Signal Rose `#EB37A8` (<1.5% normal screens) + Bridge Orchid `#835BE7` (artwork only) | Reserve Rose for rare pixel bloom, mutual match resolution, and genuine Like confirmation |
| **Pixel Visual Language** | Strictly banned (`.smn-hero-plane-*` flat planes & CSS blur only) | Authored macro/medium/micro square light path + subtle rose bloom on auth/hero anchors only | Build deterministic lightweight SVG/raster-hybrid background component with `prefers-reduced-motion` static fallback |
| **Surface Glass / Motion** | `smn-glass-nav`, `smn-glass-overlay`, `smn-glass-control`, 14s `smn-ambient-breathe` | Solid opaque app shell & member surfaces; subtle translucent card permitted ONLY on auth hero overlay; static default (no ambient breathing loop) | Remove `.smn-glass-nav` & `.smn-ambient-breathe`; replace with opaque Pixel Signal chrome |

---

## 5. Observed Visual, UX, Responsive & Technical Defects

### Critical / High-Priority UI & Code Bugs
1. **Member Navbar Overlap on Tablet (`768px`, observed in `discover-tablet-768.png` & `chats-tablet-768.png`):** At `md` (`768px`), `Navbar` displays all 5 member links alongside `"Say My Name."` logo, `"Verified"` badge, and `"Sign Out"`, causing `"Say My Name."` to collide into `"Discover"` and `"Profile"` to overlap the green `"Verified"` badge.
2. **Undefined `sage` Tailwind Token (Verified in Code):** `apps/web/app/login/page.tsx:122` (`?deleted=1` banner) and `apps/web/components/AudioCallOverlay.tsx:56` (`connected` badge) use `bg-sage/...`, `text-sage`, `border-sage/...` — `sage` is undefined in `tailwind.config.ts` (which defines `success`), resulting in unstyled transparent badge/banner colors.
3. **Header Breakpoint Mismatch (`sm` vs `md` in `final_step_99.png`):** On `640px`–`767px`, `Sign In`/`Register` (`sm:flex`) appear at the same time as the mobile hamburger toggle (`md:hidden`).
4. **Google OAuth Non-Existent in Auth Architecture:** `Futuristic Member Sign In Interface.png` depicts `"Continue with Google"`, but repo search confirms zero Google OAuth implementation in Web BFF or NestJS Identity (`D-P2-02` locks password + Email OTP). Cannot be rendered unless separately approved and implemented.
5. **`/design-system` HTTP Status & Rule Drift:** Live inspection confirmed `/design-system` renders the full showcase while returning an HTTP `404` status (client/server render mismatch around `notFound()`), duplicates the brand header below `Navbar`, and lists button sizes (`Compact 36px`, `Large 52px`) that actually render `40px` and `48px`.

### Layout, Responsive & Content Noise Defects
6. **Below-the-Fold Primary Forms on Mobile (`390x844`):** On `/login`, `/onboarding`, `/forgot-password`, and `/reset-password`, stacking the full left hero block (bordered `ThresholdMark` box + headings + copy + lock notice + disclaimer) above the form pushes inputs and primary submit buttons below `844px`.
7. **`/onboarding` Progress & Mobile Height Drift:** 5-step indicator wraps into a 2x2+1 orphan grid on `390px` mobile; submit button shrinks to `44px` below `48px` inputs; long `Verification Rules` panel crowds the viewport alongside Step 1 form.
8. **Discover Mobile & Side-Rail Redundancy (`discover-desktop.png`, `discover-mobile-390.png`):** Giant `3:4` media container pushes candidate name and `Pass`/`Like` actions off the first mobile fold; right side rail duplicates active filters (`Age 19-28 · 4 tracks`) and photo switcher (`Photos (2)`) already visible in header & main card; repeated `Verified` badges appear in both top nav and every card.
9. **Profile Overview Checklist & Card Nesting (`before/profile-desktop.png`):** Simultaneously displays `86% Complete` readiness meter, `6 of 7 complete` checklist, `Verified Identity Tier` card, and `Live Discover Card Preview` card, exceeding Pixel Signal §10 `1 + 1 + 1` density limits.
10. **Chats Header Wrapping & Icon Density (`chats-mobile-390.png`, `chats/page.tsx`):** Mobile header wraps Safety (`Flag`/`Shield`) and `Together`/`Call`/`Info` actions across multiple tight rows; `Badge` stack (`Verified` + `Partner Space` + `Game Ready` + `Date Planned`) clutters thread titles.
11. **Public Page Consistency & Action Drift:** `/eligibility` and `/safety` eyebrows sit nearly flush against the mobile sticky header; `/eligibility` track code labels (`BS-DSA`) differ from `/` (`BS · DS`) and nest chip rows inside cards; `/support` buttons render `40px` tall (`size="sm"`) vs `48px` elsewhere, and `"Verification Review Status"` copy says *"Sign in..."* while linking to `/onboarding`; `/reset-password` omits password visibility toggle and `"Back to Sign In"` link; Password `"Show"` button on `/login` is only `28px` tall (`< 44px` touch target).

---

## 6. Product, Privacy & Security Constraints That Must Not Change

- **Cohort & Eligibility:** Strict 18+ age gate and exclusively the four approved IIT Madras non-campus BS families (`D-01`, `D-02`, `D-P2-01`, `D-P2-03`). Institutional email confirms inbox ownership only; manual reviewer verification gates Discovery.
- **Privacy Boundaries:** Exact DOB, institutional email/prefix, roll numbers, and verification documents never appear in public profiles or feeds; profiles use coarse city/state only; portraits stay in private R2 storage behind short-lived signed URLs; no raw image URLs or stock portraits (`D-P2-04`).
- **Auth & Sessions:** Keep password + Email OTP + Forgot/Reset Password, `HttpOnly` BFF cookies, `smn_csrf` protection, rate-limiting headers (`Retry-After` / `RateLimit-*` from `security/api-rate-limiting`), and step-up deletion.
- **Consent & Safety:** Mutual match gate before messaging; explicit invitations/acceptance for audio calls, games, and virtual dates; dual opt-in + independent exit for Relationship Mode; explicit accessible buttons (never swipe-only) for Like/Pass/Report/Block/Unmatch; no dark patterns, fake counts, timers, streaks, read receipts, or partner surveillance.
