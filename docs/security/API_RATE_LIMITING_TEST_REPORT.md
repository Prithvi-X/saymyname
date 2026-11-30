# SayMyName API Rate Limiting Test & Verification Report

**Branch:** `security/api-rate-limiting`  
**Worktree:** `I:\saymyname-rate-limiting`  
**Redis Verification Endpoint:** Local Docker `saymyname-redis` (`127.0.0.1:6379`)  

---

## 1. Test Commands Executed & Results

| Workspace | Command | Result | Scope |
|---|---|---|---|
| `@saymyname/api` | `npm run --workspace=@saymyname/api build` | **PASS** | Shared packages + Prisma generate + full TypeScript compile |
| `@saymyname/api` | `npm run --workspace=@saymyname/api test` | **PASS (120 / 120 tests across 18 suites, 0 failed, 0 skipped)** | Unit, NestJS HTTP integration, security/anti-spoofing, real Docker Redis, and full existing regressions |
| `@saymyname/api` | `npm run --workspace=@saymyname/api typecheck` | **PASS** | `tsc --noEmit` across `services/api` |
| `@saymyname/web` | `npm run --workspace=@saymyname/web typecheck` | **PASS** | `tsc --noEmit` across `apps/web` |
| `@saymyname/web` | `node --test apps/web/test/*.test.ts` | **PASS (39 / 39 tests across 7 suites, 0 failed, 0 skipped)** | `bff-rate-limit.test.ts` + all existing Web UI/session/state suites |
| `@saymyname/web` | `npm run --workspace=@saymyname/web build` | **PASS** | Full Next.js 15 production build (`34/34` pages + lint + typecheck) |

---

## 2. Verified Security & Functional Coverage

1. **Client IP Extraction & Anti-Spoofing (`RateLimitKeyService` & Web BFF):**
   - Verified IPv4, IPv6, IPv4-mapped IPv6 (`::ffff:`), zone ID, bracket/port stripping, and rejection of malformed IP strings.
   - Confirmed untrusted `X-Forwarded-For`, `X-Real-IP`, unsigned `x-smn-client-ip`, tampered `x-smn-bff-sig`, and expired `x-smn-bff-ts` headers are ignored cleanly (`socket.remoteAddress` fallback or `TRUSTED_PROXY_HOPS` rightmost extraction).
   - Verified valid HMAC-signed BFF headers (`buildBffForwardHeaders`) isolate end-users behind shared BFF proxy instances.
   - Verified `copyRateLimitResponseHeaders` forwards `Retry-After` and `RateLimit-*` cleanly across BFF and `/api/auth/*` handlers.
2. **Production Fail-Closed & Secret Separation:**
   - Verified `NODE_ENV=production` rejects missing/short `RATE_LIMIT_HMAC_SECRET` and rejects reusing `JWT_ACCESS_SECRET`.
   - Verified `NODE_ENV=production` rejects `RATE_LIMIT_STORE=memory` at startup and returns `503 Service Unavailable` when Redis is unconfigured or unreachable, while `GET /api/v1/health` reports `{ status: 'ok', rateLimiting: { enabled: true, store: 'redis', ready: false, status: 'unavailable' } }`.
3. **Brute-Force Lockout, Reset & Anti-Enumeration (`IdentityService.login` & HTTP Pipeline):**
   - Confirmed failed password attempts lock after `5` wrong attempts per `IP+email` (`15m`) and reset cleanly on successful password login.
   - Confirmed non-existent and existing accounts hit the exact same lockout threshold and return the identical `429` JSON contract (`code: "RATE_LIMIT_EXCEEDED"`, `Retry-After`, `RateLimit-*`), preventing account enumeration.
   - Verified per-conversation message limits, account-scoped isolation (throttling Account A leaves Account B unaffected; IP rotation by Account A does not bypass account quotas), unauthenticated invalid-token IP blocking, Reviewer endpoint quotas, concurrent burst atomicity, and health-probe exemption (`@SkipRateLimit()`).
4. **Real Redis Distributed Verification (`rate-limiting-redis.test.ts`):**
   - Executed against `saymyname-redis` at `redis://127.0.0.1:6379`:
   - Verified atomic Lua `INCR`/`PEXPIRE`, `1s` TTL window expiration and reset, `80`-request parallel burst across two stores enforcing exact quota (`25` allowed, `55` blocked), two independent NestJS HTTP instances sharing counters (`2 + 2 = 4` allowed, 5th returns `429`), Redis failure-bucket reset on login, and live TCP proxy outage fail-closed (`503`) -> automatic `ioredis` reconnect recovery back to `201` + `ready: true`.

---

## 3. Known Limitations & Out-of-Scope Notes

- No schema/database migrations were introduced (`packages/database/prisma/schema.prisma` unchanged).
- Render production and Vercel production environment variables (`RATE_LIMIT_STORE`, `RATE_LIMIT_REDIS_URL` / `REDIS_URL`, `RATE_LIMIT_HMAC_SECRET`, `RATE_LIMIT_PROXY_SECRET`, `TRUSTED_PROXY_HOPS`) are not configured by this branch and must be provisioned per `API_RATE_LIMITING_OPERATIONS.md` and `API_RATE_LIMITING_RELEASE_CHECKLIST.md` before merging/deploying.
