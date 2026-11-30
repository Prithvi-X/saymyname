# SayMyName.in — API Rate Limiting & Abuse Prevention Architecture Audit (Milestone 0)

**Date:** 2026-11-30  
**Worktree:** `I:\saymyname-rate-limiting`  
**Branch:** `security/api-rate-limiting` (base: `origin/main` @ `043ab5e`)  
**Scope:** Pre-implementation read-only security architecture audit of endpoints, proxy topology, existing guards, and distributed rate-limit storage options.

---

## 1. Complete Sensitive Endpoint Inventory

| Area | Endpoint | Method | Auth Guard | Current Protection | Abuse Risk |
|---|---|---|---|---|---|
| **Identity** | `/api/v1/identity/register` | `POST` | Public | Email domain allowlist (`@*.study.iitm.ac.in`), 60s `OtpChallenge` cooldown check before tx | High: spam registration, email quota burn (Resend), concurrent cooldown race |
| **Identity** | `/api/v1/identity/login` | `POST` | Public | PBKDF2 timing-safe check (`DUMMY_PASSWORD_HASH`), no brute-force limit | **Critical:** credential stuffing & password brute force |
| **Identity** | `/api/v1/identity/verify-otp` | `POST` | Public | `maxAttempts = 5`, 10m expiry, single-use | High: cross-email OTP spray / endpoint hammering |
| **Identity** | `/api/v1/identity/resend-otp` | `POST` | Public | Non-enumerating 200, 60s `lastSentAt` cooldown | High: email flood across multiple targets / concurrent cooldown race |
| **Identity** | `/api/v1/identity/forgot-password` | `POST` | Public | Non-enumerating 200, 60s `PasswordResetToken` cooldown | High: password-reset email spam / concurrent cooldown race |
| **Identity** | `/api/v1/identity/reset-password` | `POST` | Public | SHA-256 token lookup, 30m expiry, revokes sessions | High: reset-token brute force / DoS |
| **Identity** | `/api/v1/identity/refresh` | `POST` | Public (Refresh token) | Token family rotation & reuse detection | Medium: refresh token brute-force / churn |
| **Identity** | `/api/v1/identity/age-check` | `POST` | `JwtAuthGuard` | DOB check, `<18` `403` + match invalidation | Low-Med: automated verification case creation |
| **Identity** | `/api/v1/identity/verify-student` | `POST` | `JwtAuthGuard` | BS track/pathway check, manual review queue | Medium: queue flooding |
| **Identity** | `/api/v1/identity/me` (`DELETE`), `revoke-others`, `logout` | `DELETE`/`POST` | `JwtAuthGuard` | Step-up password + confirmation phrase (`deleteAccount`) | Medium: repeated deletion attempts / password guessing via step-up |
| **Verification** | `/api/v1/verification-cases/evidence/presign`, `age`, `student` | `POST` | `JwtAuthGuard` | File type/size caps, manual review | Medium: R2 presign spam / review queue flooding |
| **Verification** | `/api/v1/verification-cases/pending`, `evidence/:id/url`, `:id/decision` | `GET`/`POST` | `ReviewerGuard` | `x-smn-reviewer-key` timing-safe compare | High: reviewer key guessing if exposed |
| **Profiles** | `/api/v1/profiles/me/photos/presign`, `/me/photos` | `POST` | `JwtAuthGuard` | `MAX_PHOTOS = 6`, Sharp/HEIC validation | Medium: R2 presign & image decode CPU abuse |
| **Dating** | `/api/v1/dating/like`, `/likes`, `/pass`, `/passes`, `/likes/received/:id/like-back`, `/pass` | `POST` | `JwtAuthGuard`, `EligibilityGuard` | `idempotencyKey`, 30d Pass cooldown | High: automated swipe scraping, match-spam |
| **Dating** | `/api/v1/dating/candidates`, `/candidates/:id`, `/likes/received`, `/likes/sent`, `/matches` | `GET` | `JwtAuthGuard`, `EligibilityGuard` | HMAC-signed cursor (`discovery-cursor.ts`) | Medium: feed scraping & enumeration |
| **Messaging** | `/api/v1/messaging/realtime/ticket` | `POST` | `JwtAuthGuard`, `EligibilityGuard` | 45s TTL, single-use hash consumption | High: Redis/memory ticket exhaustion & WS churn |
| **Messaging** | `/api/v1/messaging/conversations/:id/messages` | `POST` | `JwtAuthGuard`, `EligibilityGuard` | `1,100`-char cap (`D-P35-01`), `clientAssignedUuid` + `idempotency-key` | High: chat flooding, DB outbox saturation |
| **Messaging** | `/api/v1/messaging/conversations/:id/voice-notes/presign`, `/voice-notes` | `POST` | `JwtAuthGuard`, `EligibilityGuard` | 60s / 5 MB, FFprobe verification | Medium: R2 upload churn & FFprobe CPU abuse |
| **Messaging** | `/api/v1/messaging/media/:id/stream` | `GET`/`HEAD` | `JwtAuthGuard`, `EligibilityGuard` | `MatchAuthorizationService`, `Range 206/416` | Medium: bandwidth amplification (`HEAD` / `GET` range replay) |
| **Calling** | `/api/v1/calling/invite`, `/call-sessions/invite`, `/:id/respond`, `/:id/token` | `POST` | `JwtAuthGuard`, `EligibilityGuard` | Single active call check, 300s LiveKit token | High: ring-notification spam & LiveKit Twirp/token churn |
| **Together** | `/api/v1/together/games/invite`, `/:id/move`, `virtual-dates/propose`, `relationship/propose` | `POST` | `JwtAuthGuard`, `EligibilityGuard` | Active match check, anti-self-accept | Medium: spam invites/proposals to match partner |
| **Safety** | `/api/v1/safety/block`, `/safety/report` | `POST` | `JwtAuthGuard` | `idempotencyKey` on report, 180d legal hold | Medium: false report flooding |
| **System** | `/api/v1/health` | `GET` | Public | Lightweight JSON probe | Exempt from strict throttling (never break health checks) |

---

## 2. Deployment Topology & Client IP Trust Boundary

```text
Browser ──(HTTPS + Cookies + CSRF)──► Vercel Next.js BFF (/api/auth/*, /api/bff/v1/*)
                                               │
                                    fetch(API_BACKEND_URL)
                                               ▼
Direct Clients (Mobile/Curl) ────► Cloudflare / Render Edge Proxy ────► Render NestJS API
```

### Audit Findings
1. **BFF drops client IP today:** `apps/web/app/api/auth/{login,register,verify-otp,resend-otp,forgot-password,reset-password,refresh,ws-ticket}/route.ts` and `apps/web/lib/server-bff.ts` (`forwardAuthenticatedRequest`) do **not** forward visitor IP headers when calling `API_BACKEND_URL`. Without explicit forwarding, NestJS sees **Vercel's shared egress IP** for all browser users.
2. **Direct `api.saymyname.in` exposure:** Render API accepts direct HTTP requests (`isCorsOriginAllowed` permits non-browser clients without `Origin`). An attacker hitting `api.saymyname.in` or `saymyname-in.onrender.com` directly could send fake `X-Forwarded-For` or custom IP headers.
3. **Trusted Proxy Design Required:**
   - **BFF-originated traffic:** Strip any untrusted `x-smn-client-ip`, `x-smn-bff-ts`, `x-smn-bff-sig` at BFF ingress; read Vercel/Cloudflare-trusted ingress IP (`x-vercel-forwarded-for`, `cf-connecting-ip`, `x-real-ip`, or fallback `x-forwarded-for` rightmost hop); sign `(clientIp, timestamp)` using HMAC-SHA256 with `RATE_LIMIT_PROXY_SECRET` (shared only between Vercel BFF and NestJS API; reject stale timestamps > 60s).
   - **Direct API traffic (no valid BFF HMAC signature):** Never trust client-supplied `x-smn-client-ip` or left-most `X-Forwarded-For`. Extract IP using configurable `TRUSTED_PROXY_HOPS` (taking the rightmost hop before `N` trusted edge proxies) or `req.socket.remoteAddress`, normalizing IPv4/IPv6 (`::ffff:a.b.c.d` -> `a.b.c.d`, `/64` prefix option or exact normalized IPv6).

---

## 3. Existing Protections & Concurrency Gaps Found
- **OTP & Password Reset Cooldowns (`IdentityService`):** `register`, `resendOtp`, and `forgotPassword` enforce a 60s `OTP_COOLDOWN_MS` via DB lookup *prior* to `$transaction`, creating a TOCTOU race window under parallel requests. `verifyOtp` enforces `maxAttempts = 5` on `OtpChallenge`.
- **Idempotency (`DatingService`, `MessagingService`, `SafetyService`):** `sendMessage`, `sendLike`, `sendPass`, and `reportUser` check `IdempotencyRecord` / `clientAssignedUuid` inside transactions. Rate limiting **must not** penalize duplicate retries carrying an already-committed idempotency key where safe, or must apply limits in a way that preserves safe network retries.
- **Guards:** `JwtAuthGuard` runs before `EligibilityGuard`. A global `APP_GUARD` running *after* `JwtAuthGuard` would fail to throttle public endpoints cleanly unless explicitly ordered, whereas a **central NestJS `RateLimitGuard`** using `@RateLimitPolicy(...)` metadata (or global `APP_GUARD` resolving optional JWT identity passively via `CryptoService` without throwing `401` on public routes!) ensures **one single check per request**, zero double-counting, and account-ID keying whenever a valid Bearer token is present.

---

## 4. Storage Architecture Evaluation

| Option | Multi-Instance Safe? | Restart Persistent? | Atomic? | Production Cost & Trade-Offs | Verdict |
|---|---|---|---|---|---|
| **1. Managed Redis (`RATE_LIMIT_REDIS_URL` / `REDIS_URL`)** | Yes | Yes | Yes (single-roundtrip Lua scripts) | Sub-2 ms latency in Singapore; native `PEXPIRE` TTL eviction; keeps attack traffic off primary Postgres/PgBouncer connections. **Not yet provisioned on prod Render.** | **Recommended Production Store** (`RATE_LIMIT_STORE=redis`) |
| **2. PostgreSQL Atomic Counters (`platform.rate_limit_buckets`)** | Yes | Yes | Yes (`INSERT ... ON CONFLICT DO UPDATE`) | Reuses Supabase, **but** every API request adds write I/O + WAL + dead-tuple bloat to Supabase under PgBouncer pool limits; DDoS/stuffing bursts would degrade core Dating/Messaging/Auth queries. | **Not Recommended for High-Volume Abuse Protection** |
| **3. Process-Local Memory (`MemoryRateLimitStore`)** | **No** | **No** | Yes (in single process) | Zero network cost, bounded TTL map cleanup. **Unsafe in multi-instance prod and resets on Render restart/spin-up.** | **Local Dev & Automated Tests Only** (strictly blocked in `NODE_ENV=production`) |

### Fail-Closed Store Outage Policy
- If `NODE_ENV=production` and `RATE_LIMIT_ENABLED !== 'false'`:
  - `RATE_LIMIT_STORE=memory` is **rejected**.
  - Missing `RATE_LIMIT_HMAC_SECRET` (>= 32 chars) **fails startup validation** (never defaults silently, never reuses `JWT_ACCESS_SECRET`).
  - If `RedisRateLimitStore` is unconfigured or unreachable during an abuse-sensitive request, **fail closed** with **`503 Service Unavailable`** (`RATE_LIMIT_UNAVAILABLE`) without falling back to process memory and without exposing raw Redis/network errors.
  - `GET /api/v1/health` reports `rateLimiting: { enabled, store, ready, status }` so operators immediately detect store degradation (`ready: false` -> HTTP `200` liveness vs explicit `degraded` capability status, or `/health/ready` if needed without breaking existing liveness assumptions).

---

## 5. Risks & Dependencies Identified Prior to Implementation
1. **Production Activation Dependency:** Because production Render currently omits `REDIS_URL`, deploying this code with `RATE_LIMIT_ENABLED=true` and `RATE_LIMIT_STORE=redis` without first provisioning a managed Redis instance (`RATE_LIMIT_REDIS_URL`) + `RATE_LIMIT_HMAC_SECRET` + `RATE_LIMIT_PROXY_SECRET` will fail closed (`503`) on protected routes. All required env vars and pre-activation steps will be documented in `API_RATE_LIMITING_RELEASE_CHECKLIST.md`.
2. **Existing Test Compatibility:** `services/api/test/*.test.ts` uses `NODE_ENV=test` (or default non-production); `MemoryRateLimitStore` in `NODE_ENV=test` with test-reset hooks preserves 100% compatibility while `test/rate-limiting.test.ts` verifies both `MemoryRateLimitStore` AND real `RedisRateLimitStore` against Docker Redis (`127.0.0.1:6379`).
