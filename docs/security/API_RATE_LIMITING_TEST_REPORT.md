# SayMyName API Rate Limiting Test & Verification Report

**Branch:** `security/api-rate-limiting`  
**Worktree:** `I:\saymyname-rate-limiting`  
**Redis Verification Endpoint:** Local Docker `saymyname-redis` (`127.0.0.1:6379`)  

---

## 1. Test Commands Executed & Results

| Workspace | Command | Result | Scope |
|---|---|---|---|
| `@saymyname/api` | `npm run --workspace=@saymyname/api build` | **PASS** | Shared packages + Prisma generate + full TypeScript compile |
| `@saymyname/api` | `npm run --workspace=@saymyname/api typecheck` | **PASS** | `tsc --noEmit` across `services/api` |
| `@saymyname/api` | `npm run --workspace=@saymyname/api test` | **PASS (120 / 120 tests across 18 suites, 0 failed, 0 skipped)** | Unit, NestJS HTTP integration, pre-PR security corrections, real Docker Redis, and full existing regressions |
| `@saymyname/web` | `npm run --workspace=@saymyname/web typecheck` | **PASS** | `tsc --noEmit` across `apps/web` |
| `@saymyname/web` | `node --test apps/web/test/*.test.ts` | **PASS (41 / 41 tests across 7 suites, 0 failed, 0 skipped)** | `bff-rate-limit.test.ts` (all `BFF_TRUSTED_IP_SOURCE` topology modes + `>= 32`-char secret check + header forwarding) + all existing Web suites |
| `@saymyname/web` | `npm run --workspace=@saymyname/web build` | **PASS** | Full Next.js 15 production build (`34/34` pages + lint + typecheck) |

---

## 2. Verified Pre-PR Security Corrections & Coverage

1. **Verified Reviewer Credential Identity (`RateLimitGuard`):**
   - Removed unverified `x-smn-reviewer-id` header usage from [`RateLimitGuard`](file:///i:/saymyname-rate-limiting/services/api/src/modules/rate-limiting/rate-limiting.guard.ts).
   - Reviewer rate-limit identity is derived strictly from constant-time verified `x-smn-reviewer-key` (`REVIEWER_API_KEY`) credential digests; rotating `x-smn-reviewer-id` cannot bypass reviewer quotas, and invalid reviewer credentials return `403` and throttle by IP without touching verified reviewer buckets.
2. **Topology-Explicit Proxy Trust & Spoofing Rejection (`RateLimitKeyService` & Web BFF):**
   - Standardized `RATE_LIMIT_PROXY_SECRET` minimum length at **`>= 32` characters** across both backend and Web BFF; shorter secrets fail closed cleanly.
   - BFF client IP resolution ([`bff-rate-limit.ts`](file:///i:/saymyname-rate-limiting/apps/web/lib/bff-rate-limit.ts)) enforces explicit `BFF_TRUSTED_IP_SOURCE` (`vercel` | `cloudflare` | `proxy` | `none`): default `none` ignores spoofed `x-forwarded-for`, `x-real-ip`, `cf-connecting-ip`, and `x-vercel-forwarded-for`; `vercel` honors Vercel headers while rejecting spoofable `cf-connecting-ip`/raw `x-forwarded-for`.
   - Backend direct extraction enforces `parsedHops.length >= TRUSTED_PROXY_HOPS` before right-indexing `X-Forwarded-For`, falling back safely to peer `socket.remoteAddress` on insufficient hops, and ignoring unauthenticated `x-real-ip`, `cf-connecting-ip`, and `x-vercel-forwarded-for`.
3. **Atomic Login Failure Concurrency, Cross-IP Spray & DoS Recovery (`RateLimitingService` & `IdentityService`):**
   - Replaced separate check-then-act `assertLoginNotLocked()` / `recordLoginFailure()` with atomic `acquireLoginAttemptSlots()` (`TRY_ACQUIRE_FAILURE_LUA` / atomic memory equivalent) executed pre-PBKDF2 and rolled back cleanly on valid passwords (`releaseLoginAttemptSlotsOnValidPassword()`).
   - Verified under 20-request same-IP parallel burst (exact `5` `401` / `15` `429`), 20-request missing-email anti-enumeration concurrency (exact `5` `401` / `15` `429`), cross-IP concurrent distributed spray hitting the global email cap (`12`), and self-service DoS recovery via `IdentityService.resetPassword()` clearing the global email lock.
4. **Real Redis Distributed Verification (`rate-limiting-redis.test.ts`):**
   - Executed against `saymyname-redis` at `redis://127.0.0.1:6379`: verified atomic Lua `INCR`/`PEXPIRE`, `1s` TTL expiry, `80`-request multi-store parallel burst (`25` allowed / `55` blocked), shared HTTP enforcement across two independent Nest instances, concurrent cross-store atomic login failure slots (`12` parallel requests -> exact `5` acquired / `7` rejected), and live TCP proxy outage fail-closed `503` -> automatic reconnect recovery back to `201` + `ready: true`.

---

## 3. Operational Deployment Prerequisites

- Provision managed Redis and configure matching `>= 32`-char `RATE_LIMIT_HMAC_SECRET` / `RATE_LIMIT_PROXY_SECRET`, `RATE_LIMIT_STORE="redis"`, and live-verified `TRUSTED_PROXY_HOPS` / `BFF_TRUSTED_IP_SOURCE` before merging/deploying (`API_RATE_LIMITING_OPERATIONS.md`, `API_RATE_LIMITING_RELEASE_CHECKLIST.md`).
