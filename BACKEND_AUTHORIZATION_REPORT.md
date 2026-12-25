# SayMyName Backend Authorization Report (Phase 8)

**Date:** 2026-12-26  
**Scope:** NestJS API trust boundaries, guards, DTO validation, IDOR/BOLA prevention, and server-authoritative state transitions.

## Summary

The API enforces server-authoritative business rules and authorization across all modules:
- **Authentication & Eligibility:** `JwtAuthGuard` + `EligibilityGuard` + `ReviewerGuard` (fail-closed) derive identity exclusively from verified server tokens (`req.user.sub`).
- **Match & Membership Isolation:** `MatchAuthorizationService` verifies active mutual match and no block/restriction with canonical lock ordering (`matches FOR SHARE` before `conversations FOR UPDATE`).
- **Calling Security:** server-only LiveKit credentials, HMAC-derived pseudonymous participant identities (`smn_p_<24hex>`), 60–300s audio-only grants (`roomRecord: false`, `roomAdmin: false`, `canPublishData: false`), production fail-closed credential checks (`wss://`, secret ≥ 32 chars), and durable eviction relay.
- **Messaging & Voice-Note Idempotency:** `clientAssignedUuid` uniqueness + `Idempotency-Key` SHA-256 records + `P2002` race recovery + voice-note `:vn:` ownership fix.
- **Notifications:** device deactivation scoped to `{ accountId, deviceToken }`, authored `@@unique([accountId, deviceToken])` migration, IANA timezone-aware quiet hours, and Expo receipt `handed_off` semantics.
- **Rate Limiting:** Redis-backed distributed rate limiting verified live (`rate-limiting-redis.test.js` 1/1 PASS earlier in session).

## Verification Results

| Check | Result |
|---|---|
| `calling-architecture.test.js` | **PASS** (state machine, LiveKit grants, production fail-closed, Twirp eviction) |
| `calling.test.js` | **PASS** (invite without pre-accept token, accept/decline/cancel, timeout, SFU outage) |
| `call-eviction-relay.test.js` | **PASS** (atomic enqueue, retry/backoff, lease reclaim) |
| `security-prod.test.js` | **PASS (12/12)** (JWT, OTP, CORS, Swagger, BFF/Eligibility, WS Origin, DTO ValidationPipe, magic audio bytes) |
| LiveKit webhook signature verification | **UNRESOLVED** (requires SFU webhook secret & endpoint provisioning) |
| Staging migration rollout (`20261226000000_user_devices_unique_and_tz_quiet_hours`) | **Requires staging database** |
| `CallingController` `ParseUUIDPipe` hardening | **Follow-up** (align once legacy non-UUID test fixtures are updated) |

See [BACKEND_AUTHORIZATION_AUDIT.md](file:///i:/saymyname/BACKEND_AUTHORIZATION_AUDIT.md) for the complete resource-by-resource trust-boundary matrix. No commits, pushes, shared DB migrations, or deployments were performed.
