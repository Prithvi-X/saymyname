# SayMyName API Rate Limiting Policy

**Document Status:** Proposed Security Hardening Policy (SECURITY HARDENING 01)  
**Target Service:** `services/api` (NestJS) & `apps/web` BFF (`apps/web/app/api/*`)  
**Source Registry:** `services/api/src/modules/rate-limiting/rate-limit-policy.ts`

---

## 1. Core Principles

1. **Identity-Aware Multi-Scope Enforcement:** Quotas combine trusted client IP (`ip`), HMAC-hashed normalized institutional email (`email`), IP+email (`ip_email`), authenticated account (`account`), account+resource target (`account_target`), and verified reviewer identity (`reviewer`).
2. **Pre-Handler Guarding:** `RateLimitGuard` (registered globally via `APP_GUARD`) evaluates quotas before controller handlers and before heavy database queries or password-hashing operations run.
3. **Fail-Closed Distributed Production Mode:** In `NODE_ENV=production`, `RATE_LIMIT_STORE=memory` is rejected at startup; distributed Redis (`RATE_LIMIT_REDIS_URL` or `REDIS_URL`) is required, and backend store outages fail closed with `503 Service Unavailable`.
4. **Anti-Enumeration:** Account recovery (`forgot-password`), OTP verification/resend, and login failed-attempt throttling behave identically regardless of whether an email exists.
5. **Zero PII in Keys or Logs:** Emails and client IPs in Redis keys and security warnings are keyed-hashed via `HMAC-SHA256` (`RATE_LIMIT_HMAC_SECRET`, strictly separate from `JWT_ACCESS_SECRET`).

---

## 2. Endpoint Policy Matrix

| Policy Name | Applied Endpoints | Rule ID & Scope | Limit | Window |
|---|---|---|---|---|
| `auth_login` | `POST /api/v1/identity/login` | `ip_burst` (`ip`) / `ip_email_vol` (`ip_email`) | 20 / 15 | 60s / 900s |
| `auth_login_failure_lock` | `IdentityService.login` failed password (atomic pre-PBKDF2 slot reservation; cleared per IP+email on login and globally on `reset-password`) | `login_fail_ipe` (`ip_email`) / `login_fail_em` (`email`) | 5 / 12 | 900s / 3600s |
| `auth_register` | `POST /api/v1/identity/register` | `ip_burst` (`ip`) / `email_burst` (`email`) / `ip_daily` (`ip`) | 5 / 3 / 20 | 900s / 900s / 86400s |
| `auth_verify_otp` | `POST /api/v1/identity/verify-otp` | `ip_burst` (`ip`) / `email_burst` (`email`) | 10 / 8 | 900s / 900s |
| `auth_resend_otp` | `POST /api/v1/identity/resend-otp` | `ip_burst` (`ip`) / `email_burst` (`email`) | 6 / 4 | 900s / 900s |
| `auth_forgot_password` | `POST /api/v1/identity/forgot-password` | `ip_burst` (`ip`) / `email_burst` (`email`) | 6 / 3 | 900s / 900s |
| `auth_reset_password` | `POST /api/v1/identity/reset-password` | `ip_burst` (`ip`) | 8 | 900s |
| `auth_refresh` | `POST /api/v1/identity/refresh` | `ip_burst` (`ip`) | 30 | 60s |
| `auth_session_read` | `POST /identity/logout`, `POST /identity/sessions/revoke-others`, `GET /identity/me` | `acct_burst` (`account`) / `ip_burst` (`ip`) | 120 / 120 | 60s / 60s |
| `auth_delete_account` | `DELETE /api/v1/identity/me` | `acct_burst` (`account`) / `ip_burst` (`ip`) | 5 / 8 | 900s / 900s |
| `dating_discover_read` | `GET /dating/candidates`, `GET /dating/candidates/:profileId` | `acct_min` (`account`) / `ip_min` (`ip`) | 60 / 90 | 60s / 60s |
| `dating_like` | `POST /dating/like`, `/dating/likes`, `/dating/likes/received/:likeId/like-back` | `acct_min` (`account`) / `acct_hour` (`account`) / `ip_min` (`ip`) | 40 / 250 / 60 | 60s / 3600s / 60s |
| `dating_pass` | `POST /dating/pass`, `/dating/passes`, `/dating/likes/received/:likeId/pass` | `acct_min` (`account`) / `acct_hour` (`account`) / `ip_min` (`ip`) | 60 / 400 / 90 | 60s / 3600s / 60s |
| `dating_read` | `GET /dating/likes/received`, `:likeId`, `/likes/sent`, `/matches`, `/matches/:matchId` | `acct_min` (`account`) / `ip_min` (`ip`) | 90 / 120 | 60s / 60s |
| `dating_unmatch` | `POST /dating/likes/:id/withdraw`, `DELETE /dating/likes/:id`, `POST /dating/unmatch`, `/matches/:id/unmatch` | `acct_min` (`account`) / `ip_min` (`ip`) | 15 / 25 | 60s / 60s |
| `realtime_ticket` | `POST /api/v1/messaging/realtime/ticket` | `acct_min` (`account`) / `ip_min` (`ip`) | 20 / 30 | 60s / 60s |
| `messaging_send` | `POST /api/v1/messaging/conversations/:id/messages` | `acct_min` (`account`) / `acct_conv_min` (`account_target`: `:id`) / `ip_min` (`ip`) | 30 / 15 / 45 | 60s / 60s / 60s |
| `messaging_voice_note` | `POST /messaging/conversations/:id/voice-notes/presign`, `/voice-notes` | `acct_min` (`account`) / `ip_min` (`ip`) | 10 / 15 | 60s / 60s |
| `messaging_media_stream` | `GET/HEAD /api/v1/messaging/media/:mediaId/stream` | `acct_min` (`account`) / `ip_min` (`ip`) | 120 / 150 | 60s / 60s |
| `messaging_read` | `GET /messaging/conversations`, `/messages`, `/history`, `/media/:id/url`, `POST /inbox-seen`, `/delivery-ack` | `acct_min` (`account`) / `ip_min` (`ip`) | 120 / 150 | 60s / 60s |
| `calling_invite` | `POST /calling/invite`, `POST /calling/call-sessions/invite` | `acct_min` (`account`) / `acct_hour` (`account`) / `ip_min` (`ip`) | 6 / 25 / 10 | 60s / 3600s / 60s |
| `calling_respond` | `POST /calling/:callId/respond`, `/state`, `/end` | `acct_min` (`account`) / `ip_min` (`ip`) | 20 / 30 | 60s / 60s |
| `calling_token` | `POST /calling/:callId/token` | `acct_min` (`account`) / `ip_min` (`ip`) | 15 / 20 | 60s / 60s |
| `calling_read` | `GET /calling/conversations/:id/active`, `GET /calling/:callId` | `acct_min` (`account`) / `ip_min` (`ip`) | 60 / 90 | 60s / 60s |
| `together_invite` | `POST /together/games/invite`, `POST /together/virtual-dates/propose` | `acct_min` (`account`) / `acct_hour` (`account`) / `ip_min` (`ip`) | 10 / 30 / 20 | 60s / 3600s / 60s |
| `together_move` | `POST /together/games/:sessionId/move` | `acct_min` (`account`) / `ip_min` (`ip`) | 60 / 90 | 60s / 60s |
| `together_relationship_propose` | `POST /together/relationship/propose` | `acct_15m` (`account`) / `acct_day` (`account`) / `ip_15m` (`ip`) | 5 / 15 / 10 | 900s / 86400s / 900s |
| `together_write` | Game/date/relationship responses, milestones, journal, leave | `acct_min` (`account`) / `ip_min` (`ip`) | 30 / 45 | 60s / 60s |
| `together_read` | Game catalog/sessions/status, virtual dates list, relationship status/space/milestones/journal | `acct_min` (`account`) / `ip_min` (`ip`) | 90 / 120 | 60s / 60s |
| `profiles_presign` | `POST /profiles/me/photos/presign` | `acct_15m` (`account`) / `ip_15m` (`ip`) | 15 / 25 | 900s / 900s |
| `profiles_write` | Profile/photo/preference/publish writes | `acct_min` (`account`) / `ip_min` (`ip`) | 30 / 45 | 60s / 60s |
| `profiles_read` | Catalog, own/preview/public profile, signed photo URL, preferences | `acct_min` (`account`) / `ip_min` (`ip`) | 90 / 120 | 60s / 60s |
| `verification_submit` | `POST /identity/age-check`, `/identity/verify-student`, `/verification-cases/age`, `/verification-cases/student` | `acct_hour` (`account`) / `ip_hour` (`ip`) | 10 / 15 | 3600s / 3600s |
| `verification_presign` | `POST /verification-cases/evidence/presign` | `acct_15m` (`account`) / `ip_15m` (`ip`) | 12 / 20 | 900s / 900s |
| `verification_read` | `GET /verification-cases/me` | `acct_min` (`account`) / `ip_min` (`ip`) | 60 / 90 | 60s / 60s |
| `verification_reviewer` | `GET /verification-cases/pending`, `/evidence/:id/url`, `POST /:id/decision` | `reviewer_min` (`reviewer`) / `ip_min` (`ip`) | 60 / 80 | 60s / 60s |
| `safety_block` | `POST /safety/block` | `acct_15m` (`account`) / `ip_15m` (`ip`) | 30 / 45 | 900s / 900s |
| `safety_report` | `POST /safety/report` | `acct_hour` (`account`) / `ip_hour` (`ip`) | 10 / 15 | 3600s / 3600s |
| `default_authenticated` | Fallback for any undecorated authenticated route | `acct_min` (`account`) / `ip_min` (`ip`) | 180 / 240 | 60s / 60s |
| `default_anonymous` | Fallback for any undecorated unauthenticated route | `ip_min` (`ip`) | 60 | 60s |
| `@SkipRateLimit()` | `GET /api/v1/health` | Exempted (liveness/readiness telemetry) | — | — |

---

## 3. Standard Rate-Limit Response Contract

When a quota is exceeded:
- **HTTP Status:** `429 Too Many Requests`
- **Headers:**
  - `Retry-After`: Seconds until window resets (`>= 1`)
  - `RateLimit-Limit`: Limit of the violated rule
  - `RateLimit-Remaining`: `0`
  - `RateLimit-Reset`: UNIX epoch seconds of reset
- **JSON Payload:**
  ```json
  {
    "statusCode": 429,
    "error": "Too Many Requests",
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many sign-in attempts. Please wait before trying again.",
    "retryAfterSeconds": 42
  }
  ```
Permitted requests emit `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset` for the tightest evaluated rule.

---

## 4. Compatibility with Existing Safeguards

- **OTP 60s resend cooldown** and **5-attempt OTP challenge lock** inside `IdentityService` remain enforced in PostgreSQL as durable domain invariants.
- **Database migrations / schemas:** Unchanged (`prisma/schema.prisma` untouched).
- **BFF Session Preservation on 429:** `/api/auth/refresh` preserves `429` and `503` without clearing valid HttpOnly session cookies.
- **Targeted Account DoS Assessment (Global Email Failure Lock):**
  - `login_fail_ipe` (`5 / 15m`) stops single-IP attacks with zero impact on the victim logging in from another IP.
  - `login_fail_em` (`12 / 1h` across all IPs combined) limits distributed botnet sprays without revealing account existence, with an explicit residual trade-off: an attacker controlling 3+ distinct IPs can trigger a 1-hour global login cooldown against a known institutional email.
  - **Mitigations implemented:** (a) legitimate valid password login refunds only its single reserved slot rather than letting attackers reset the global count, (b) `forgot-password` + `reset-password` operate on separate quotas (`auth_forgot_password`, `auth_reset_password`), and (c) completing `IdentityService.resetPassword` clears `login_fail_em` immediately for self-service recovery.
