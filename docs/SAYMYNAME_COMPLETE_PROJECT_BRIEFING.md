# SayMyName.in — Complete Project Briefing & Current State

**Last updated:** 2026-12-21  
**Repository:** `Prithvi-X/saymyname`  
**Current `origin/main` HEAD:** `b9dba19` (115 total commits from initial baseline `93be726`)  
**Primary active branch/worktree:** `I:\saymyname` on `design/pixel-signal-foundation` (`b9dba19`)  
**Purpose:** Complete, accurate, end-to-end context document so another AI (e.g., Gemini) or engineer can immediately understand everything built from day one, the exact product we have today, all architectural/security/design decisions, and what remains open or gated.

---

## 1. Executive Summary & Product Constitution

**SayMyName.in** is an independent, dating-first web and mobile platform built exclusively for **verified adults (18+)** currently enrolled in the **four approved IIT Madras non-campus BS programme families**:

1. **BS in Data Science and Applications** (`BS_DSA` — `@ds.study.iitm.ac.in`)
2. **BS in Electronic Systems** (`BS_ES` — `@es.study.iitm.ac.in`)
3. **BS in Aeronautics and Space Technology** (`BS_AST` — `@ae.study.iitm.ac.in`)
4. **BS in Management and Data Science** (`BS_MDS` — `@mg.study.iitm.ac.in`)

*(Root `@study.iitm.ac.in` is retained in the allowlist while residential campus domains `@iitm.ac.in`, `@smail.iitm.ac.in`, personal `@gmail.com`, alumni, other universities, and arbitrary subdomains are rejected.)*

### Non-Negotiable Product Rules
- **Independent platform:** SayMyName.in is **not** owned, operated, sponsored, endorsed, or officially affiliated with IIT Madras.
- **18+ verified adults only:** No minors or unverified accounts may access dating capabilities.
- **Consent-first progression:**
  - A **Like** is **not** permission to message. Private 1:1 messaging requires an active **mutual match** and no block/restriction.
  - **Calls, games, and virtual dates** require explicit invitation and acceptance.
  - **Relationship Mode (Together)** requires two independent affirmative actions; either partner can exit independently without partner approval.
- **Explicit exclusions (Phase 1):** No public social feed, no anonymous chat roulette, no unsolicited stranger DMs, no exact public GPS location tracking, no partner surveillance, no default audio-call recording, and no advertising or AI model training on private messages/calls.
- **Server-side enforcement:** Privacy, eligibility, ownership, match state, and block state are enforced on the server — never trusted from client UI state.
- **Data minimization:** No government ID uploads (no Aadhaar, PAN, or Passport collection).

---

## 2. Full Chronological History (Start → Present)

### Phase 0 & 1 — Specifications, Multi-Agent Coordination & Monorepo Scaffold
- **Commits:** `93be726` → `662fede`
- Established the Product Constitution & Documents 01–09 (`docs/product/SPECIFICATION_INDEX.md`).
- Scaffolded the npm workspaces monorepo:
  - `apps/web` — Next.js `15.5.29` (App Router, BFF auth/API proxy)
  - `apps/mobile` — Expo mobile scaffold
  - `services/api` — NestJS modular monolith backend
  - `packages/contracts` — Shared TypeScript contracts & enums
  - `packages/database` — PostgreSQL + Prisma schema & migrations
  - `packages/design-tokens` — Shared design tokens
  - `packages/validation` — Shared eligibility/email/input validation
- Added `docker-compose.yml` for local PostgreSQL & Redis isolation.

### Phase 2 — Security Hardening, Auth, Verification & Private Media
- **Key ADRs:** `ADR-016` through `ADR-020`
- **Immediate pre-Phase-2 security hotfix (`D-P2-00`):** Removed unconditional `'123456'` OTP backdoor and disabled production self-declared auto-approval. Conducted a read-only non-PII audit of 26 legacy Supabase accounts (zero records deleted or mutated).
- **Auth & BFF (`ADR-018`):** Email + password hashing, persistent hashed OTP challenges (expiry, attempt limits, resend cooldown, single-use), forgot/reset password, and Next.js BFF (`/api/auth/*`) using **`HttpOnly; SameSite=Lax`** cookies + CSRF protection. Zero auth tokens in `localStorage`.
- **Verification adapters (`ADR-017`, `ADR-019`):** Separate `AgeVerificationAdapter` and `StudentEnrolmentAdapter` boundaries; strict BS institutional email allowlist; fail-closed HTTP `503` on persistence failure (never returns mock verification records).
- **Profiles & private R2 media (`ADR-020`):** Profile onboarding drafts, 6-slot portrait uploads to private Cloudflare R2 storage (signed access, never raw storage keys/URLs).

### Phase 3 — Core Dating Loops & Realtime Messaging
- **Key ADRs:** `ADR-021`, `ADR-022`, `ADR-023`
- **Phase 3.1–3.4:** Discover deck (with DOB/age display modes & coarse self-declared city/state), Likes inbox (Received/Sent), Mutual Matches, Unmatch/Block/Report safety flows, Preferences, Visibility pause/resume, and Account/Security settings.
- **Phase 3.5 (Chats & Realtime):** Two-pane desktop split chat layout, WebSocket ticket auth (`/api/auth/ws-ticket`), chronological message deduplication (`clientAssignedUuid` + `sequenceNo`), delivery receipts (no read receipts), transactional outbox relay with leases (`ADR-022`), and authenticated voice-note streaming proxy (`ADR-023`).
- Merged via `9e1a58d` and fixed dating cursor/match transaction handling via **PR #5** (`305ba09`).

### Phase 4 — Audio Calling & Together (Relationship Space)
- **Key ADRs:** `ADR-024`
- **Phase 4.1 (Calling):** LiveKit audio calling integration (`call_sessions` migration), explicit caller/recipient invite/accept/decline/timeout flows, SFU eviction on block/unmatch/revoke (`MATCH22`).
- **Phase 4.2 (Together):** `relationship_proposals` migration, mutual two-action activation, unilateral exit, privacy-respecting design with no surveillance mechanics.

### Phase 5 — Retention, Deletion & Hardening
- **Key ADRs:** `ADR-025`
- Merged via **PR #6** (`3c5175b`).
- Added DPDP-aligned retention, legal hold, and account deletion migration (`20261127000000_phase5_retention_legal_hold_and_deletion`).

### Landing Page Repositioning (Phases 0–5, Agent 2)
- Merged via **PR #1** (`08336c1`).
- Designed and implemented the 8-band public homepage behind `LANDING_PAGE_EDITORIAL_ENABLED` (with fail-closed legacy fallback).
- Produced **Two Lights** WebGL2 SDF shader 3D assets (AVIF/WebP fallbacks), **Open Graph Direction A**, self-hosted `Instrument Sans`, SEO foundation (`sitemap.xml`, `robots.txt`, metadata), zero analytics/tracking, and zero `?src=peer` attribution.
- Explicitly documented all 9 canonical founder decisions (`DEC-LP-01` through `DEC-LP-09`).

### Product UI Visual Overhaul (Document 10: *THE INTERVAL*)
- Merged via **PR #2** (`b9de039`) and **PR #3** (`7d2ffb1`).
- Redesigned member routes (Discover, Likes, Matches, Chats, Profile Overview, Edit Profile, Photos, Preferences, Visibility, Account/Security, Sign In) around structured responsive grids, solid dark surfaces (`Void #0B0D10`, `Coal #12161B`, `Iron #1A2027`, `Slate #252D37`, `Edge #343D48`), `Instrument Sans`, and zero app-wide frosted glass.

### Pixel Signal Evolution, Living Field & Cursor Bundle
- **Living Field (`efe9c3b`, PR #8 `4f6ddaa`):** Shell-governed interactive pixel canvas system:
  - `public-interactive` / `auth-interactive` modes on public & auth routes.
  - **`member-quiet` mode** strictly enforced on authenticated member routes (`/discover`, `/likes`, `/matches`, `/chats`, `/profile`) — zero trails, zero ripples, zero reticles, zero distractions.
  - `LoginCanvas` stepped pixel corners fixed with transparent `clipPath` and flush corner arcs.
- **Pixel Signal Pointer & Cursor Bundle (`d8310f2`, `2f87579` — merged to `main`):**
  - Diagnosed why users with Windows *Animation effects = Off* (`prefers-reduced-motion: reduce`) saw zero pointer response.
  - Added **zero-motion optical hover tier** (`opticalHoverEnabled: true`, `maxIlluminationBoost <= 0.28`) so `reduced-motion` users keep calm stationary illumination while vestibular triggers stay OFF.
  - Added local **`Effects: Auto / Full / Quiet`** footer toggle persisted in `localStorage` (`smn_living_field_pref`, no cookies/tracking).
  - Added card-border pointer spotlight (`[data-ps-spotlight="true"]`, `[data-testid="login-form-panel"]` via `mask-composite: exclude`) and staggered 2-wave orthographic click ripples.
  - Built **`PixelCursorReticle`** with **zero-lag 1:1 direct tracking** (removed `0.28` lerp delay & layout transitions), GPU `scale`, and the **Weighted Lens Square** theme across **all action cursor types**: Arrow (`idle`), Pointer (`action` in Signal Rose `#F2789F`), I-beam (`text`), Wait/Busy (`wait` stepped 8-frame spinner), Crosshair, Move/Grab/Grabbing, Resize (`ew`/`ns`/`nwse`/`nesw`), Zoom in/out, Not-allowed, and Help. Scoped `cursor: none` active ONLY on fine-pointer desktop public/auth routes outside `Quiet` and `reduced-motion` `Auto`.

### Google OIDC, IITM Smart Identity, Connected Homepage Story & Latest Onboarding Fixes
- **Google OIDC (`ADR-026`, `5621fda`):** Server-managed OAuth 2.0 Authorization Code + S256 PKCE via Next.js BFF + NestJS + `jose` JWKS ID-token verification. Additive `identity.external_identities` & `identity.oauth_transactions` migration (`20261213000000_google_oauth_external_identities`). Zero client-side Google SDK scripts.
- **IITM Smart Identity Onboarding (`ADR-027`, `5621fda`, `5981512`, `7e36c87`, `fba92a6`, `310040e`):**
  - Institutional Google Workspace only (`@*.study.iitm.ac.in`), rejecting `@gmail.com` and non-BS domains.
  - Verified ID token Workspace `hd` claim check.
  - Auto-links verified IITM Google Workspace sign-in to matching account (`5981512`).
  - Minimal Google-first entry with expandable email/password form (`7e36c87`), unified `/onboarding` inside `LoginCanvas` shell (`fba92a6`), Google button prioritized with *Recommended* badge (`310040e`).
- **Connected Homepage Story (`9c1760e`, `51ea72e`):**
  - Connected Pixel Signal homepage storytelling (`apps/web/components/landing/story/`), morphing glass header, footer polish, and continuous mutual-match loop animation in homepage finale.
- **BS Track Lock & Hybrid A+C Age Verification (`ADR-028`, `07e6d68`, `4089fbf`):**
  - Locked BS programme selection server-side and in UI to the verified IITM email domain (`07e6d68`); auto-approves enrolment for verified IITM BS domains.
  - **Hybrid A+C Age Verification (`ADR-028`, approved 2026-12-20):**
    - **Tier 1 (`GOOGLE_PROFILE_BIRTHDAY`):** Primary path when `GOOGLE_BIRTHDAY_SCOPE_ENABLED=true`. Under 18 → permanently rejected (`403`). 18+ → approved + Age Verified badge.
    - **Tier 2 (`USER_DECLARED_DOB`):** Fallback while Google `user.birthday.read` verification is pending. Under 18 → permanently rejected (`403`). 18+ → immediately approved without blocking in a manual review queue; tracked distinctly with `ageVerifiedBadge: false` (never misrepresented as Google-verified).
- **Onboarding UX, Reviewer Tooling & Redirect Loop Fixes (`c835520` → `b9dba19`):**
  - Level dropdown + city/state autocomplete with auto-state fill (`c835520`).
  - `ReviewerGuard` account purge endpoint for full history reset (`52dbccc`) and live accounts directory endpoint (`ad6fe5c`).
  - Custom `PixelSelect` dropdown, simplified Diploma level, checklist UX improvements (`a0c1e84`).
  - Stopped OTP bounce-back on register & hardened step transitions (`1510a70`).
  - Active members redirect straight to `/discover` from `/`, `/login`, and `/onboarding` with no flash of Sign In / Create Account forms (`de11447`, `31016c7`, `beba2e1`), and `PixelSelect` applied to evidence select (`beba2e1`).
  - Fixed `/onboarding` ↔ `/discover` redirect loop caused by stale JWT `discoveryEligible` claim (`b9dba19` — current `origin/main` HEAD).

---

## 3. Current Product Inventory

### Monorepo Structure
```text
I:\saymyname
├── apps/
│   ├── web/              # Next.js 15.5.29 App Router + BFF
│   └── mobile/           # Expo mobile app scaffold
├── services/
│   └── api/              # NestJS modular-monolith backend
├── packages/
│   ├── contracts/        # Shared TS DTOs, enums, event contracts
│   ├── database/         # PostgreSQL + Prisma schema & 12 migrations
│   ├── design-tokens/    # Shared color/type/spacing tokens
│   └── validation/       # Strict BS email allowlist & input schemas
├── docs/                 # Product specs (01-09), ADRs (016-028), design & QA reports
├── scripts/              # Utility scripts
└── docker-compose.yml    # Local PostgreSQL & Redis
```

### Web App Pages (`apps/web/app`)
- **Public & Editorial:** `/` (Connected Pixel Signal Homepage), `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`, `/design-system`
- **Auth & Onboarding:** `/login`, `/register`, `/onboarding`, `/forgot-password`, `/reset-password`
- **Authenticated Member Workspace (`(app)/`, `member-quiet` mode):**
  - `/discover` — Primary dating discovery deck
  - `/likes` — Received & Sent Likes
  - `/matches` — Mutual Matches list & actions
  - `/chats` — Two-pane desktop split chat (+ voice notes & safety actions)
  - `/profile` — Profile Overview, Edit Profile, Photos (6 slots), Preferences, Visibility, Account & Security
- **Dev-only Isolation (`/__dev/pixel-signal/*`):** Audit & prototype routes isolated from production.

### Next.js BFF API Routes (`apps/web/app/api`)
- **Auth & Session:** `csrf`, `login`, `logout`, `me`, `refresh`, `register`, `resend-otp`, `verify-otp`, `forgot-password`, `reset-password`, `revoke-others`, `set-password`, `ws-ticket`
- **Google OIDC:** `google/start`, `google/callback`, `google/status`, `google/signup-status`, `google/complete-signup`, `google/unlink`
- **BFF Proxy:** `/api/bff/v1/identity/me`, `/api/bff/v1/[...path]`

### NestJS Backend Modules (`services/api/src/modules`)
1. `health` — Service & dependency health checks
2. `platform` — Cross-cutting config, guards, logging, outbox utilities
3. `identity` — Accounts, sessions, password auth, OTP, Google OIDC + PKCE, account linking
4. `verification` — Age & student enrolment adapters, `ReviewerGuard` directory/purge endpoints, fail-closed persistence
5. `profiles` — Public profiles, onboarding drafts, preferences, visibility, private R2 photos
6. `dating` — Discover deck, Likes, Passes, Mutual Matches
7. `messaging` — 1:1 conversations, text messages, voice-note streaming proxy, delivery receipts
8. `realtime` — WebSocket gateway & transactional outbox relay
9. `calling` — LiveKit audio calling & SFU eviction safety
10. `together` — Mutual Relationship Mode proposals & unilateral exit
11. `safety` — Block, Unmatch, Report, moderation enforcement
12. `retention` — DPDP retention, account deletion, legal hold

### Database Migrations (`packages/database/prisma/migrations` — 12 total)
1. `00000000000000_baseline`
2. `20261124000000_phase2_identity_auth_verification_profiles`
3. `20261125000000_phase3_2_discover_dob_and_indexes`
4. `20261125010000_phase3_2_align_index_names`
5. `20261125020000_phase3_3_likes_inbox_indexes`
6. `20261126000000_phase3_5_messaging_realtime_integrity`
7. `20261126010000_phase3_5_1_outbox_relay_leases`
8. `20261126020000_phase4_1_call_sessions_safety`
9. `20261126030000_phase4_2_relationship_proposals`
10. `20261127000000_phase5_retention_legal_hold_and_deletion`
11. `20261213000000_google_oauth_external_identities`
12. `20261217000000_iitm_smart_identity_onboarding`

---

## 4. Visual Identity & UX Highlights

- **Authority:** Document 10 (*THE INTERVAL*) evolved into the **Pixel Signal** system.
- **Core Palette:**
  - Neutrals: Void `#0B0D10`, Coal `#12161B`, Iron `#1A2027`, Slate `#252D37`, Edge `#343D48`, Chalk `#F0F1EE`, Silver `#B6BDC4`, Ash `#8B949E`
  - Accents: Signal Blue `#1677F2`, Cyan `#35C8F4`, Cobalt `#6BB5FF`, Signal Rose `#F2789F`, Iris `#8580C4`, Ember `#E18A62`
  - Semantic: Success `#77C5A1`, Warning `#E6BC69`, Danger `#F07878`
- **Typography:** Self-hosted `Instrument Sans` (no external Google Font requests).
- **Interaction & Cursor System:**
  - Zero-motion optical hover tier for `prefers-reduced-motion: reduce`.
  - Footer `Effects: Auto / Full / Quiet` toggle (`localStorage`, zero tracking).
  - Border-only pointer spotlight on key panels & staggered 2-wave click ripples.
  - Zero-lag Weighted Lens Square custom cursor across all 16 action states (public/auth routes only; `member-quiet` always calm).
  - Global right-side vertical scrollbar hidden locally (see Section 6 — uncommitted edit in `I:\saymyname`).

---

## 5. Git, Worktrees & Environment State

### Worktrees on This Machine
| Path | Branch | HEAD | Purpose |
|---|---|---|---|
| `I:\saymyname` | `design/pixel-signal-foundation` | `b9dba19` | **Primary active workspace** (matches `origin/main`) |
| `I:\saymyname-cursor-bundle` | `feat/pixel-signal-cursor-bundle` | `2f87579` | Merged cursor bundle worktree (now behind `origin/main`) |
| `I:\saymyname-landing` | `landing-page-repositioning` | `18e881f` | Merged PR #1 landing page worktree |
| `I:\saymyname-rate-limiting` | `security/api-rate-limiting` | `d91efb3` | **Open PR #9** (held pending Redis + secrets) |
| `I:\saymyname-ui-redesign` | `product-ui-visual-overhaul` | `23dc144` | Merged PR #2/#3 UI overhaul worktree |

### Uncommitted Changes in `I:\saymyname` Right Now
- Modified: `apps/web/test/pixel-signal-scroll-cleanup.test.ts` (updated assertion to match hidden global right-side scrollbar)
- Modified: `apps/web/tsconfig.json`
- Untracked local reference/design files (`design/`, `docs/design/pixel-signal/prototypes/final-review/img.zip`, `new-design insp/`) — do not commit blindly.

---

## 6. Open Items, Feature Gates & Known Limitations

1. **API Rate Limiting — PR #9 (`security/api-rate-limiting` @ `d91efb3`):**
   - Open and mergeable, **intentionally held from merging** because `RateLimitKeyService` / `RateLimitingService` fail closed in `NODE_ENV=production` without managed Redis plus `>=32`-char `RATE_LIMIT_HMAC_SECRET` and `RATE_LIMIT_PROXY_SECRET`.
2. **Google `user.birthday.read` Scope Verification (`ADR-027` / `ADR-028`):**
   - Tier 1 (`GOOGLE_PROFILE_BIRTHDAY`) is gated behind Google app verification and `GOOGLE_BIRTHDAY_SCOPE_ENABLED`.
   - Tier 2 (`USER_DECLARED_DOB`) is active per approved `ADR-028` so 18+ IITM BS students are not stuck in manual review; moderation must prioritize under-18 reports.
3. **Production `GOOGLE_OAUTH_ENABLED` & Secrets:**
   - Must stay properly configured per environment; never expose client secrets or tokens in browser bundles or Git.
4. **Analytics, Attribution & Photography (Landing Page Decisions):**
   - `DEC-LP-05`: Analytics and `?src=peer` attribution remain **disabled / deferred** (no cookies, no tracking pixels).
   - `DEC-LP-02`: Photography commissioning deferred (₹0 spent; no placeholder photos used as real members).
5. **Local Scrollbar Test Change:**
   - `apps/web/test/pixel-signal-scroll-cleanup.test.ts` is modified locally (not yet committed) to match the hidden global right-side scrollbar (`5/5` passed in `pixel-signal-scroll-cleanup.test.ts`).
6. **Residual Safety & Compliance Note:**
   - No claim of end-to-end encryption (E2EE), complete anonymity, screenshot prevention, or official IITM affiliation should ever be made in copy or docs unless independently implemented and approved.

---

## 7. Quick-Reference Rules for Any AI Working on This Repo

- Read `AGENTS.md`, `docs/product/SPECIFICATION_INDEX.md`, and relevant ADRs before non-trivial changes.
- Preserve modular-monolith boundaries (one module never writes another module's private tables directly).
- PostgreSQL is the source of truth; Redis is not a substitute for durable records.
- Always run migrations for schema changes; never reset/drop shared or production data.
- Never weaken auth, CSRF, CSP, rate limits, privacy, or `member-quiet` protections to make a build pass.
- Report exact `PASS` / `FAIL` / `NOT RUN` / `BLOCKED` status — never claim unexecuted tests passed.
- Do not touch `origin/main` destructively (no force-push, no history rewrite).
