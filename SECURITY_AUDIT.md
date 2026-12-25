# SayMyName Security Audit (`SECURITY_AUDIT.md`)

**Status:** Remediation & Independent Verification Complete  
**Scope:** `i:\saymyname` monorepo (`apps/web`, `apps/mobile`, `services/api`, `packages/*`, `docker-compose.yml`)  
**Specification Baseline:** `docs/product/SPECIFICATION_INDEX.md` (Documents 01–09), `AGENTS.md`, `.agents/rules/*`

---

## 1. Architecture & Security Inventory

| Component | Path | Stack / Runtime | Purpose |
|---|---|---|---|
| Web App | `apps/web` | Next.js 16.5.3 (App Router, React 19, Tailwind) | Public pages, auth/onboarding, BFF cookie proxy (`/api/auth/*`, `/api/bff/v1/*`), member surfaces |
| Mobile App | `apps/mobile` | Expo 58.1.5 / React Native 0.88.2 / Expo Router | Mobile client, SecureStore session handling, LiveKit React Native calling, push notifications |
| API Server | `services/api` | NestJS 11 (`@nestjs/platform-express`, `@nestjs/platform-ws`), Helmet, `class-validator` | Core REST (`/api/v1/*`) & WebSocket (`/ws/messaging`) backend |
| Database | `packages/database` | PostgreSQL 17 + Prisma 6.19.3 | Durable system of record (accounts, eligibility, verification, dating, messaging, calling, together, billing, safety, retention) |
| Shared Packages | `packages/contracts`, `packages/validation`, `packages/design-tokens` | TypeScript | Shared DTOs, enums, validation rules, UI tokens |
| Local Infra | `docker-compose.yml` | PostgreSQL 17 (`5432`/`5433`), Redis 7 (`6379`) | Local dev database and rate-limit/realtime cache |

---

## 2. Dependency Vulnerability Remediation (`npm audit --omit=dev` & `npm audit`)

- **Initial Baseline:** 19 vulnerabilities (**1 Critical**, 9 High, 9 Moderate).
- **Phase 1 (`npm audit fix`):** Reduced to 14 vulnerabilities (**0 Critical**, 7 High, 7 Moderate) by upgrading `cross-spawn` (Critical), `@nestjs/platform-ws` & `ws` (High), and `glob` & `sucrase` (Moderate).
- **Phase 2 (`next@16.5.3` upgrade in `apps/web`):** Upgraded `next` from `15.5.29` / `15.5.31` to `16.5.3`, eliminating both `next` (Moderate) and `postcss` (`<=8.5.22`, High; advisories `1117015`, `1124252`, `1130709`, `1139510`).
- **Current Result (`npm audit --omit=dev` and `npm audit`):** 12 vulnerabilities (**0 Critical**, 6 High, 6 Moderate).

### Remaining Dependency Findings

1. **Prisma CLI (`prisma@6.19.3`, `@prisma/config`, `deepmerge-ts@7.1.5`, `effect@3.21.0`) — 4 High — `PARTIALLY FIXED` (Hardened in Production Image)**
   - **Production Image Mitigation:** Hardened `services/api/Dockerfile` to remove `node_modules/prisma`, `node_modules/@prisma/config`, `node_modules/deepmerge-ts`, and `node_modules/effect` from the production `runner` stage and assert `require('/app/packages/database/dist/index.js')` still loads cleanly.
   - **Why Reported in `--omit=dev`:** `prisma` is a `devDependency` of `@saymyname/database`, but `@prisma/client@6.19.3` declares `peerOptional prisma: "*"`, causing npm 11 to include `prisma` in `--omit=dev` audit output. `prisma` CLI is not imported by `@saymyname/api` at runtime.
   - **Why Not Upgraded / Overridden:** `@prisma/client@7.10.1` / `prisma@7.10.1` (`@prisma/config@7.10.1`) fixes `deepmerge-ts` (`8.0.2`) but still pins `effect@3.20.0` (`<=3.22.0`, advisory `1248071`), and `prisma@8.0.1` has no `@prisma/client@8.0.1` published (`E404`). Attempted npm `overrides` (`deepmerge-ts@8.0.2`, `effect@3.22.6`, `minimatch@11.0.24`) caused npm 11.11.0 to omit `@prisma/config` and `@expo/fingerprint` during lockfile resolution on Windows, so the overrides were rolled back and `package-lock.json` was restored cleanly with `npm audit fix`.
2. **React Native SVG (`react-native-svg@15.16.0`, `lucide-react-native@1.96.0`, `css-select`, `css-what`, `domutils`) — 2 High, 3 Moderate — `UNRESOLVED` / `ACCEPTED RISK` (Unreachable)**
   - **Advisories:** `css-what` (`1252497`, `1252498`, `1252499`), `domutils` (`1254456`–`1254460`, `1254538`); `fixAvailable: false` upstream. Patched majors (`css-select@7.0.0`, `css-what@8.1.0`, `domutils@4.1.2`) are ESM-only (`"type": "module"` with no CommonJS `require` export), which would break `react-native-svg/lib/commonjs/css/css.js`.
   - **Reachability:** Verified across `apps/mobile/src` and `apps/mobile/app` that `react-native-svg` and `lucide-react-native` are used exclusively for static JSX primitives (`<Svg>`, `<Path>`, `<Rect>`) and bundled icon components—never `SvgXml`/`SvgCss` with untrusted user-supplied SVG/HTML.
3. **Expo Fingerprinting (`expo@58.1.5` -> `@expo/fingerprint@0.22.0` -> `minimatch@10.2.6`) — 3 Moderate — `UNRESOLVED` (Build-Time Only)**
   - **Advisories:** `minimatch` (`1244623`, `1251034`).
   - **Why Not Upgraded:** `npm audit fix --force` proposes downgrading `expo` from SDK `58.1.5` to SDK `52.0.49` (rejected). `@expo/fingerprint` is a CLI/build-time tool, not bundled into the mobile runtime.

---

## 3. Code & Configuration Findings Log

### F-01: `RelationshipSpaceController` missing `EligibilityGuard`
- **Severity:** High | **Status:** **FIXED**
- **Affected Component:** `services/api/src/modules/together/relationship-space.controller.ts`
- **Remediation:** Added `EligibilityGuard` to `@UseGuards(JwtAuthGuard, EligibilityGuard)`.
- **Verification:** `RelationshipSpaceController enforces EligibilityGuard alongside JwtAuthGuard` in `services/api/test/security-prod.test.ts` (PASS).

### F-02: `MessagingService` upload token secret did not fail closed in production
- **Severity:** High | **Status:** **FIXED**
- **Affected Component:** `services/api/src/modules/messaging/messaging.service.ts`
- **Remediation:** Added production fail-closed validation requiring `VOICE_UPLOAD_TOKEN_SECRET` or `JWT_ACCESS_SECRET` (`>= 24` chars, non-default).
- **Verification:** `MessagingService upload token secret fails closed in production` in `services/api/test/security-prod.test.ts` (PASS).

### F-03: Missing `class-validator` DTOs & `ParseUUIDPipe` in 3 Controllers
- **Severity:** High | **Status:** **FIXED**
- **Affected Components:**
  - `services/api/src/modules/together/relationship-space.controller.ts` + `dto/relationship-space.dto.ts`
  - `services/api/src/modules/notifications/notifications.controller.ts` + `dto/notifications.dto.ts`
  - `services/api/src/modules/billing/billing.controller.ts` + `dto/billing.dto.ts`
- **Evidence:** Inline TypeScript `@Body()` types bypassed NestJS `ValidationPipe` (`whitelist: true, forbidNonWhitelisted: true`) property/type/length enforcement; UUID route params lacked `ParseUUIDPipe`.
- **Remediation:** Created strict `class-validator` DTO classes (`UpsertCountdownDto`, `SubmitDailyPromptDto`, `AddMemoryDto`, `AddBucketItemDto`, `CreateScheduledNoteDto`, `RegisterDeviceDto`, `DeactivateDeviceDto`, `UpdateNotificationPreferencesDto`, `CreateBillingOrderDto`, `VerifyBillingOrderDto`) and added `ParseUUIDPipe` on UUID route params.
- **Verification:** `DTO ValidationPipe rejects malformed payloads and extra ownership fields` in `services/api/test/security-prod.test.ts` (PASS) + full API build/tests (PASS).

### F-04: Missing HTTP Security Headers on Next.js Web App
- **Severity:** Medium | **Status:** **FIXED**
- **Affected Component:** `apps/web/next.config.mjs`
- **Remediation:** Added `headers()` for `/:path*` (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`).
- **Verification:** `@saymyname/web` TypeScript check (`tsc --noEmit` PASS).

### F-05: `MessagingGateway` missing WebSocket `Origin` validation
- **Severity:** Medium | **Status:** **FIXED**
- **Affected Component:** `services/api/src/modules/realtime/messaging.gateway.ts`
- **Remediation:** Enforced `isCorsOriginAllowed(origin, process.env)` in `handleConnection`; disallowed browser origins close with `4403`.
- **Verification:** `MessagingGateway rejects disallowed browser Origin headers on WebSocket handshake` in `services/api/test/security-prod.test.ts` (PASS).

### F-06: Web BFF catch-all proxy did not explicitly block Reviewer/webhook routes
- **Severity:** Medium | **Status:** **FIXED**
- **Affected Component:** `apps/web/app/api/bff/v1/[...path]/route.ts`
- **Remediation:** Added explicit `403 Forbidden` block for `verification-cases/pending`, `verification-cases/accounts*`, `verification-cases/*/decision`, `verification-cases/evidence/*/url`, and `billing/webhooks/*`.
- **Verification:** `@saymyname/web` TypeScript check (`tsc --noEmit` PASS).

### F-07: `VerificationController` admin endpoints missing explicit `@RateLimitPolicy`
- **Severity:** Low | **Status:** **FIXED**
- **Affected Component:** `services/api/src/modules/verification/verification.controller.ts`
- **Remediation:** Added `@RateLimitPolicy('verification_reviewer')` to `accounts/purge` and `accounts`.
- **Verification:** `VerificationController admin endpoints declare verification_reviewer rate-limit policy` in `services/api/test/security-prod.test.ts` (PASS).

---

## 4. Scanners & Verification Results

- **API Build & Full Test Suite** (`npm run --workspace=@saymyname/api build` + `npm run --workspace=@saymyname/api test`):
  - **149 PASS, 0 FAIL, 0 SKIPPED** across 23 suites (including `security-prod.test.js` 12/12 PASS and `rate-limiting-redis.test.js` live Redis integration test 1/1 PASS against `saymyname-redis` on `127.0.0.1:6379`).
- **Hardened API Docker Image Build** (`docker build -f services/api/Dockerfile -t saymyname-api:sec-check .`): **PASS** — `prisma`, `@prisma/config`, `deepmerge-ts`, and `effect` removed from `runner` image and `require('/app/packages/database/dist/index.js')` verified inside the container.
- **Web Typecheck & Production Build** (`npm run --workspace=@saymyname/web typecheck` + `npx next build` under Next.js `16.5.3`): **PASS** (41/41 static pages, Proxy/Middleware, all API/BFF routes).
- **Mobile Typecheck** (`npm run --workspace=@saymyname/mobile typecheck`): **PASS** (0 errors; fixed `sharedInterestCount` -> `sharedInterestsCount` typo in `apps/mobile/app/(tabs)/profile.tsx`).
- **Secret Exposure Scan (`git ls-files` + `rg`):** Only `.env.example` tracked; 0 AWS, live Razorpay, Google OAuth, or private key secrets found in source.
- **XSS / Command Injection Sink Scan (`rg`):** 0 `.innerHTML`/`.outerHTML`/`document.write(` sinks; all `child_process` calls in `services/api/src/` use `execFile`/`execFileSync`.
- **External Scanners (`semgrep`, `gitleaks`, `trivy`, PentAGI):** Not installed on local `PATH` (PentAGI excluded per safety boundaries).

---

## 5. Unresolved Risks / Known Limitations
1. **12 remaining `npm audit` / `npm audit --omit=dev` advisories (0 Critical, 6 High, 6 Moderate):**
   - `prisma@6.19.3` (`deepmerge-ts`, `effect`) — dev/migration CLI only (`peerOptional`), physically stripped from the production API Docker image; `@prisma/config@7.10.1` still pins vulnerable `effect@3.20.0`, and `prisma@8.0.1` has no `@prisma/client@8.0.1` published.
   - `react-native-svg@15.16.0` / `lucide-react-native` (`css-select`, `css-what`, `domutils`) — patched majors are ESM-only and would break CommonJS `react-native-svg`; unreachable in `apps/mobile` (static JSX SVGs/icons only).
   - `expo@58.1.5` (`@expo/fingerprint` -> `minimatch@10.2.6`) — build-time CLI tool only; npm's `--force` suggestion would downgrade to `expo@52.0.49` (rejected).
2. **Next.js 16 `middleware.ts` Deprecation Notice:** `next build` under `16.5.3` warns that `middleware.ts` is deprecated in favor of `proxy.ts` (still functional in `16.5.3`; schedule rename in a dedicated web routing task).
3. **External SAST/Secret/Container Scanners:** Run `semgrep`, `gitleaks`, and `trivy` in CI/CD where those binaries are available.
