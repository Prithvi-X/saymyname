# THE INTERVAL: PIXEL SIGNAL — Phase 10 Functional & Technical Regression Report

**Scope:** Automated typechecks, design-tokens build, unit/SSR suites (`@saymyname/web` + `@saymyname/api`), Next.js production build (`33/33` pages), production HTTP route verification (`next start`), headless Chromium Playwright verification, and code-level cleanup review.

---

## 1. Automated Command Results (`Verified`)

| Suite / Check | Exact Command | Outcome | Notes / Exclusions |
|---|---|---|---|
| Design Tokens Typecheck & Build | `npm --prefix packages/design-tokens run typecheck; npm --prefix packages/design-tokens run build` | **PASS** (`0` errors) | Post-final-edit |
| Web TypeScript Check | `npm --prefix apps/web run typecheck` (`tsc --noEmit`) | **PASS** (`0` errors) | Post-final-edit |
| Web Unit & SSR Test Suite | `Set-Location apps/web; node --test test/*.test.ts` | **PASS** (`81/81` tests across `6` nested suites / `17` `.test.ts` files, `0` failed, `0` skipped) | Includes `pixel-signal-phase10-audit.test.ts` (`3` new regression tests); zero legacy assertions removed |
| API TypeScript Check | `npm --prefix services/api run typecheck` (`tsc --noEmit`) | **PASS** (`0` errors) | Checked prior to frontend-only edits (API unchanged) |
| API Prebuild (`prisma generate`) | `npm --prefix services/api run build` (`prebuild.js`) | **BLOCKED (Windows file lock)** | `prisma generate` hit Windows `EPERM` DLL rename lock on `query_engine-windows.dll.node`; existing compiled `dist/` tests ran intact |
| API Compiled Unit Suite | `npm --prefix services/api test` | **PASS** (`112/112` tests across `15` suites, `0` failed, `0` skipped) | Executed directly in this session |
| Git Whitespace Check | `git diff --check` | **PASS** (exit `0`) | Post-final-edit |
| Next.js Production Build | `Remove-Item -Recurse -Force apps/web/.next; npm --prefix apps/web run build` | **PASS** (`33/33` routes compiled in `64s`) | Post-final-edit |
| Production HTTP Isolation Check | `npx next start -p 3005 --hostname 127.0.0.1` | **PASS** (`10` public/auth routes `200` `nestedMain:false`, `5` protected `(app)` routes `307 -> /login`, `/register` `307 -> /onboarding`, `8` `__dev/*` & `/design-system` `404`, `/sitemap.xml` `200`, `/robots.txt` `200`) | Post-final-edit |
| ESLint / Linting | Repository-wide | **NOT RUN** (`Repository has no configured lint script or eslint config`) | Confirmed `eslintConfigsPresent: []` |
| Live DB / Redis / R2 / LiveKit E2E | End-to-end runtime | **NOT VERIFIED** | Browser QA used mocked `page.route` responses; backend unit suite mocked/stubbed external stores where applicable |

---

## 2. Phase 9 §7 Investigation Results
1. **§7.1 Discovery Controls (`Fixed`):** `Profile.isPaused` (`POST /profiles/me/publish`) and `PreferenceSetting.showInDiscovery` (`PUT /profiles/me/preferences`) are separate backend columns combined by `DiscoveryEligibilityService`. Eliminated duplicate frontend `Include in Discovery Queue` toggle in `PreferencesSection` while syncing `showInDiscovery: true` on Publish/Resume and deriving effective pause across `/profile`.
2. **§7.2 30-Day Account Deletion (`Verified` + `Fixed` + `Legal Gate Open`):** Backend `IdentityService.deleteAccount()` + `RetentionPurgeService` genuinely implement immediate session/match revocation and 30-day scheduled hard purge (`180`-day safety legal hold). Neutralized unapproved `"30-Day DPDP Grace"` UI label to `"30-Day Purge Window"`.
3. **§7.3 Readiness & 70% Gate (`Fixed`):** Server `publishProfile()` does not enforce a 70% threshold; aligned Header `Publish to Discover` and `Visibility` tab buttons cleanly with the server's actual publication criteria while preserving the 7-point Discovery Readiness Checklist.

---

## 3. Performance & Resource Cleanup Review (`Verified`)
- **Production Bundle Sizes:**
  - Public routes (`/`, `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`): `179 B` route JS (`106 kB` First Load JS).
  - Member workspaces: `/profile` `1.84 kB` (`142 kB`), `/discover` `2.3 kB` (`135 kB`), `/likes` `3.12 kB` (`139 kB`), `/matches` `3.61 kB` (`133 kB`), `/chats` `4.22 kB` (`302 kB` including `livekit-client` audio SDK).
- **Cleanup Audit (`apps/web/app/(app)/chats/page.tsx` & `VoiceNotePlayer.tsx`):** Verified unmount & `pagehide`/`beforeunload` listeners stop `MediaRecorder` tracks, `URL.revokeObjectURL` voice draft URLs, LiveKit `Room` listeners/tracks (`room.disconnect(true)`), `<audio>` elements, WebSocket reconnect timers, and socket connections cleanly.
- **API Client Contract Consistency:** Verified `api.ts` payload schemas, cursor pagination, idempotency headers, R2 photo presign/confirm, and WebSocket ticket paths against NestJS DTOs and controllers without backend changes.
