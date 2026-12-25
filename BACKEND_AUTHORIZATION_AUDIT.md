# SayMyName Backend Authorization & Trust-Boundary Audit (Phase 8A)

**Date:** 2026-12-26  
**Scope:** All NestJS modules under `services/api/src/modules/` (identity, verification, profiles, dating, messaging, calling, together, safety, notifications, billing, retention, rate-limiting)

## Centralized Authorization Model

Every protected endpoint uses server-side NestJS guards + service-layer ownership checks:
- `JwtAuthGuard`: verifies short-lived access JWT signature & session validity; derives `req.user.sub` exclusively from verified server token context.
- `EligibilityGuard`: enforces 18+ verified IITM BS eligibility on dating, messaging, calling, and relationship endpoints.
- `ReviewerGuard`: enforces reviewer API key / RBAC with fail-closed behavior and `verification_reviewer` rate limits.
- `MatchAuthorizationService`: canonical server-side check for active mutual match + no block/restriction across messaging, voice notes, calling, and Together spaces (uses `FOR SHARE` lock ordering before `messaging.conversations` `FOR UPDATE`).
- Global `ValidationPipe`: `whitelist: true`, `forbidNonWhitelisted: true`, DTO validation with `class-validator`.
- `RateLimitingService`: Redis-backed distributed rate limiting (verified live with 100% pass on `rate-limiting-redis.test.js`, fail-closed in production).

## Resource-by-Resource Trust Boundary Matrix

| Domain | Server Guard / Policy | Ownership / IDOR Enforcement | State-Transition Authority | Status |
|---|---|---|---|---|
| Identity & Auth | `JwtAuthGuard`, `auth_login` rate limits | Account ID derived from `req.user.sub` only; anti-enumeration & atomic login lockout | Server issues/rotates JWTs & refresh tokens | **FIXED & VERIFIED** |
| Verification | `JwtAuthGuard`, `ReviewerGuard`, `verification_reviewer` rate limit | Admin/reviewer routes blocked on public Web BFF (403) | Server approves/rejects; never client-supplied | **FIXED & VERIFIED** |
| Profiles & Discovery | `JwtAuthGuard`, `EligibilityGuard` | Profile updates scoped to `req.user.sub`; discovery filters blocks/ineligible server-side | Server computes age, eligibility & cursor HMAC | **FIXED & VERIFIED** |
| Dating (Likes & Matches) | `JwtAuthGuard`, `EligibilityGuard` | Like/pass/unmatch scoped to authenticated account | Mutual match created atomically on server | **FIXED & VERIFIED** |
| Messaging & Voice Notes | `JwtAuthGuard`, `EligibilityGuard`, `MatchAuthorizationService` | Membership verified on every read/send/stream; HMAC upload tokens fail closed in production; `P2002` + `:vn:` idempotency ownership fixed | Server assigns monotonic `sequenceNo`; owner-only `inbox-seen` | **FIXED & VERIFIED** |
| Calling (Audio-Only) | `JwtAuthGuard`, `EligibilityGuard`, `MatchAuthorizationService`, `calling_*` rate limits | Call actions verify caller/receiver membership; LiveKit identity HMAC-derived; minimal audio-only grants (`roomRecord: false`) | `calling-state-machine.ts` enforces valid transitions | **FIXED & VERIFIED** |
| Together & Relationship Space | `JwtAuthGuard`, `EligibilityGuard` (added in security hardening) | Strict DTOs (`class-validator` + `ParseUUIDPipe`); bilateral activation; unilateral exit; locked daily prompt & future scheduled note body omission | Server enforces unlock timestamps & membership | **FIXED & VERIFIED** |
| Notifications | `JwtAuthGuard`, `default_authenticated` rate limit | Device token deactivation scoped to `{ accountId, deviceToken }`; `@@unique([accountId, deviceToken])` migration authored | Server evaluates IANA quiet hours & Expo receipt `handed_off` | **FIXED & VERIFIED** |
| Billing | `JwtAuthGuard`, strict DTOs, `BILLING_ENABLED=false` default | Server-authoritative catalog pricing, webhook HMAC, BOLA check on cancellation | Server activates/revokes entitlements | **FIXED & VERIFIED** |

## Remaining Backend Hardening Items

- **LiveKit signed webhook receiver:** provision when SFU webhook secret and endpoint are ready in staging/production.
- **Staging migration rollout:** apply `20261226000000_user_devices_unique_and_tz_quiet_hours` against a staging database copy before production.
- **Cross-module `ParseUUIDPipe` audit:** `CallingController` accepts raw string params (`conversationId`, `callId`) and relies on service checks; tighten to `ParseUUIDPipe` once mock call IDs in existing tests use valid UUIDs.
