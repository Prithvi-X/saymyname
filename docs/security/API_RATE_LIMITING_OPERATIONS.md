# SayMyName API Rate Limiting Operations Runbook

## 1. Required Production Environment Variables

Configure these before deploying `security/api-rate-limiting` to staging or production:

### Render API (`services/api`)
- `RATE_LIMIT_ENABLED="true"` (cannot be `"false"` in `NODE_ENV=production`)
- `RATE_LIMIT_STORE="redis"` (`"memory"` is rejected at startup in `NODE_ENV=production`)
- `RATE_LIMIT_REDIS_URL` (or `REDIS_URL`) — managed Redis connection URI (e.g., `rediss://...` for TLS)
- `RATE_LIMIT_HMAC_SECRET` — **required `>= 32` chars**, distinct from `JWT_ACCESS_SECRET` (generate with `openssl rand -hex 32`)
- `RATE_LIMIT_PROXY_SECRET` — **required `>= 32` chars** shared secret (`openssl rand -hex 32`) shared ONLY with the Vercel Web BFF
- `TRUSTED_PROXY_HOPS` — integer hop count for direct non-BFF API requests arriving through Render ingress. **Verify the actual right-hand hop count on a live staging Render deployment** before setting (`0` by default fails closed to `socket.remoteAddress`; if Render + Cloudflare append 2 hops rather than 1, verify whether `1` or `2` strips internal edge proxies accurately without reading client-injected left-side `X-Forwarded-For` entries). Direct API requests never trust raw `X-Real-IP`, `CF-Connecting-IP`, or `X-Vercel-Forwarded-For` headers without HMAC BFF signatures.

### Vercel Web App (`apps/web`)
- `RATE_LIMIT_PROXY_SECRET` — **required `>= 32` chars**, matching the API server secret exactly so `x-smn-client-ip` signatures verify cleanly.
- `BFF_TRUSTED_IP_SOURCE` — explicit platform trust mode (`vercel` | `cloudflare` | `proxy` | `none`):
  - On Vercel (`VERCEL="1"`), defaults cleanly to `vercel` (reads edge-set `x-vercel-forwarded-for` / `x-real-ip` and ignores spoofable `cf-connecting-ip` and raw `x-forwarded-for`).
  - Only set `cloudflare` when Vercel/origin strictly accepts traffic authenticated behind Cloudflare; only set `proxy` + `BFF_TRUSTED_PROXY_HOPS` for reverse-proxy deployments; defaults to `none` otherwise (ignoring all forwarding headers).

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
