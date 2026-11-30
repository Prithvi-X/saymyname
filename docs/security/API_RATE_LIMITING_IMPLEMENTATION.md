# SayMyName API Rate Limiting Implementation Summary

**Branch:** `security/api-rate-limiting`  
**Worktree:** `I:\saymyname-rate-limiting`  

---

## 1. Architecture Components

### Backend Module (`services/api/src/modules/rate-limiting/`)
- **`rate-limit-store.interface.ts`**: Storage abstraction defining `consume`, `tryAcquireFailureSlot`, `releaseFailureSlot`, `resetKey`, `ping`, and `shutdown`.
- **`stores/redis-rate-limit.store.ts`**: Distributed atomic storage backed by `ioredis` (`CONSUME_LUA`, `TRY_ACQUIRE_FAILURE_LUA`, `RELEASE_FAILURE_SLOT_LUA`) with `enableOfflineQueue: false`, short connect/command timeouts, self-healing TTL check (`pttl < 0`), and clean readiness checks.
- **`stores/memory-rate-limit.store.ts`**: Bounded (`MAX_MEMORY_BUCKETS = 50000`) fixed-window store restricted strictly to local dev/test (`NODE_ENV=production` rejects `RATE_LIMIT_STORE=memory` at startup).
- **`rate-limit-key.service.ts`**:
  - Strictly normalizes IPv4, IPv6, IPv4-mapped IPv6 (`::ffff:`), bracketed hosts, and ports.
  - Verifies BFF-signed headers (`x-smn-client-ip`, `x-smn-bff-ts`, `x-smn-bff-sig`) using constant-time HMAC-SHA256 verification, `RATE_LIMIT_PROXY_SECRET >= 32` chars, and a 120-second timestamp window.
  - Ignores spoofed client-controlled proxy headers (`X-Forwarded-For`, `X-Real-IP`, `CF-Connecting-IP`, `X-Vercel-Forwarded-For`, unsigned `x-smn-client-ip`), falling back to rightmost `X-Forwarded-For` ONLY when `TRUSTED_PROXY_HOPS > 0` and chain length `>= TRUSTED_PROXY_HOPS`, and otherwise using `req.socket.remoteAddress`.
  - Produces non-reversible HMAC-SHA256 bucket keys (`smn:rl:v1:<policy>:<rule>:<scope>:<digest>`) using `RATE_LIMIT_HMAC_SECRET`.
- **`rate-limit-policy.ts`**: Central typed registry (`DEFAULT_RATE_LIMIT_POLICIES`), `@RateLimitPolicy(...)` and `@SkipRateLimit()` decorators, and runtime env override parser (`RATE_LIMIT_OVERRIDE_<POLICY>_<RULE>_LIMIT` / `_WINDOW_SEC`, `RATE_LIMIT_POLICY_OVERRIDES`).
- **`rate-limiting.service.ts`**:
  - Multi-rule atomic evaluation (`enforcePolicy`).
  - Fail-closed `503 Service Unavailable` when the distributed store fails.
  - Atomic failed-password attempt slot reservation (`acquireLoginAttemptSlots`, `releaseLoginAttemptSlotsOnValidPassword`, `clearEmailLoginLock`) eliminating concurrent check-then-act (TOCTOU) bursts across both same-IP (`5 / 15m`) and cross-IP (`12 / 1h`) attempts while preserving anti-enumeration and self-service password-reset recovery.
  - Non-PII metrics snapshot (`getMetricsSnapshot()`) and health probe (`checkHealth()`).
- **`rate-limiting.guard.ts`**: Registered globally via `APP_GUARD`; passively extracts `Bearer` JWT subject without bypassing `JwtAuthGuard`, and derives reviewer rate-limit identity strictly from constant-time verified `x-smn-reviewer-key` digests rather than unverified `x-smn-reviewer-id` headers.
- **`rate-limit-exception.filter.ts`**: Registered globally via `APP_FILTER` to emit uniform `429` JSON payloads and standard `Retry-After` / `RateLimit-*` response headers.
- **`rate-limiting.module.ts`**: `@Global()` NestJS module imported in `AppModule`.

### Web BFF Proxy (`apps/web/`)
- **`apps/web/lib/bff-rate-limit.ts`** & **`apps/web/lib/server-bff.ts`**:
  - `resolveVerifiedClientIp` extracts client IPs strictly according to `BFF_TRUSTED_IP_SOURCE` (`vercel`, `cloudflare`, `proxy`, or `none`), rejecting spoofed forwarding headers outside the active edge topology.
  - `buildBffForwardHeaders` signs `x-smn-client-ip`, `x-smn-bff-ts`, and `x-smn-bff-sig` only when `RATE_LIMIT_PROXY_SECRET >= 32` chars.
  - `copyRateLimitResponseHeaders` forwards `Retry-After`, `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset` on both authenticated BFF calls and `/api/auth/*` endpoints (`login`, `register`, `verify-otp`, `resend-otp`, `forgot-password`, `reset-password`, `refresh`, `logout`, `ws-ticket`).

### Controller & Service Wiring (`services/api/src/modules/`)
- Protected all route handlers in `IdentityController`, `DatingController`, `MessagingController`, `CallingController`, `TogetherController`, `ProfilesController`, `VerificationController`, and `SafetyController`.
- Exempted `HealthController` (`GET /api/v1/health`) with `@SkipRateLimit()` and included non-sensitive `rateLimiting: { enabled, store, ready, status }` readiness telemetry.
- Updated `main.ts` CORS `exposedHeaders` to include `Retry-After` and `RateLimit-*`.
