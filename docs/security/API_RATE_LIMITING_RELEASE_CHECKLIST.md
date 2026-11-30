# SayMyName API Rate Limiting Release Checklist

Pre-merge and pre-production deployment verification gates for **SECURITY HARDENING 01** (`security/api-rate-limiting`):

- [ ] Human security/architecture review completed on `security/api-rate-limiting` diff (`API_RATE_LIMITING_POLICY.md`, `API_RATE_LIMITING_IMPLEMENTATION.md`, `API_RATE_LIMITING_TEST_REPORT.md`).
- [ ] Managed production Redis provisioned and connection tested from Render API (`RATE_LIMIT_REDIS_URL` / `REDIS_URL` with TLS if over public/VPC boundary).
- [ ] `RATE_LIMIT_HMAC_SECRET` generated (`>= 32` random bytes) on Render API and confirmed distinct from `JWT_ACCESS_SECRET`.
- [ ] `RATE_LIMIT_PROXY_SECRET` generated (`>= 32` chars / `openssl rand -hex 32`) and configured identically on both Render API (`services/api`) and Vercel BFF (`apps/web`).
- [ ] `RATE_LIMIT_STORE="redis"` and `RATE_LIMIT_ENABLED="true"` set on Render API.
- [ ] `BFF_TRUSTED_IP_SOURCE` (auto-`vercel` when `VERCEL=1`) and `TRUSTED_PROXY_HOPS` verified against live staging Vercel + Render ingress forwarding headers (never rely solely on unit test fixtures to assume proxy hop count).
- [ ] Staging smoke test verified against live `GET /api/v1/health` showing `rateLimiting: { enabled: true, store: "redis", ready: true, status: "healthy" }`.
- [ ] Staging BFF auth & messaging smoke tests verify:
  - Normal login, OTP verification, swipe, message, and WebSocket ticket flow succeed with `RateLimit-*` headers.
  - Intentional burst triggers `429 Too Many Requests` with `Retry-After` passed cleanly through Next.js BFF to client.
  - `/api/auth/refresh` hitting `429` does NOT sign users out or clear HttpOnly session cookies.
- [ ] Post-deploy monitoring confirms no unexpected `429` spike on `/api/v1/identity/refresh`, `/api/v1/messaging/realtime/ticket`, or `/api/v1/health` (`@SkipRateLimit()`).
