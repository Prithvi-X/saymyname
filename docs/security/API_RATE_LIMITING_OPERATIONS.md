# SayMyName API Rate Limiting Operations Runbook

## 1. Required Production Environment Variables

Configure these before deploying `security/api-rate-limiting` to staging or production:

### Render API (`services/api`)
- `RATE_LIMIT_ENABLED="true"` (cannot be `"false"` in `NODE_ENV=production`)
- `RATE_LIMIT_STORE="redis"` (`"memory"` is rejected at startup in `NODE_ENV=production`)
- `RATE_LIMIT_REDIS_URL` (or `REDIS_URL`) — managed Redis connection URI (e.g., `rediss://...` for TLS)
- `RATE_LIMIT_HMAC_SECRET` — **required >= 32 chars**, distinct from `JWT_ACCESS_SECRET` (generate with `openssl rand -hex 32`)
- `RATE_LIMIT_PROXY_SECRET` — shared secret (`>= 24 chars`, `openssl rand -hex 32`) shared ONLY with the Vercel Web BFF
- `TRUSTED_PROXY_HOPS="1"` — set to exact number of trusted reverse proxies appending to `X-Forwarded-For` on Render for direct API requests (WebSockets/mobile/direct calls)

### Vercel Web App (`apps/web`)
- `RATE_LIMIT_PROXY_SECRET` — must match the API server secret exactly so `x-smn-client-ip` signatures verify cleanly.

---

## 2. Health & Readiness Verification

Query `GET /api/v1/health`:
```json
{
  "status": "ok",
  "service": "saymyname-api",
  "rateLimiting": {
    "enabled": true,
    "store": "redis",
    "ready": true,
    "status": "healthy"
  }
}
```
If `rateLimiting.ready === false` or `status === "unavailable"` in production, all rate-limited endpoints intentionally **fail closed with `503 Service Unavailable`** rather than falling back to insecure memory state or failing open.

---

## 3. Incident Response & Emergency Tuning

1. **Redis Outage / Connectivity Drop:**
   - Symptoms: Increased `503` responses on auth/member routes; `/api/v1/health` reports `rateLimiting.status: "unavailable"`.
   - Action: Restore managed Redis connectivity or verify `RATE_LIMIT_REDIS_URL` / `REDIS_URL`. Reconnection occurs automatically via `ioredis` retry backoff without requiring an API restart.
2. **Legitimate Campus IP Surge / NAT False Positives:**
   - Tune specific rule limits cleanly without code changes using env overrides, e.g.:
     - `RATE_LIMIT_OVERRIDE_AUTH_LOGIN_IP_BURST_LIMIT=40`
     - `RATE_LIMIT_OVERRIDE_AUTH_LOGIN_IP_BURST_WINDOW_SEC=60`
     - Or JSON `RATE_LIMIT_POLICY_OVERRIDES='{"auth_login":{"ip_burst":{"limit":40}}}'`.
3. **BFF Secret Rotation:**
   - During rotation, verify `RATE_LIMIT_PROXY_SECRET` matches on both Render API and Vercel Web deployments. While mismatched, API ignores unsigned/mismatched `x-smn-client-ip` and falls back to `TRUSTED_PROXY_HOPS` / `socket.remoteAddress`.
4. **Clearing a Specific Account Lock (Manual Escalation):**
   - Keys use prefix `smn:rl:v1:*` hashed with `RATE_LIMIT_HMAC_SECRET`. Never flush the entire Redis database if shared; allow natural TTL expiration (max 15m for IP+email lock, 60m for global email lock) unless an authorized security operator inspects targeted keys.
