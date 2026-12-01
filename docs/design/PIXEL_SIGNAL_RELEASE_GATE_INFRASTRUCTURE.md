# SayMyName Pixel Signal — Release Gate: Infrastructure Verification

**Document Date:** 2026-12-01  
**Branch:** `design/pixel-signal-foundation`  
**HEAD:** `043ab5e071f8e3caee1bb343d5128c7152a27b9c`  
**Overall Staging Infrastructure Gate:** `PARTIAL / BLOCKED FOR EXTERNAL SANDBOX SERVICES`

---

## 1. Environment Classification Summary (Non-Secret)

All environment configuration checks inspected key presence and endpoint/bucket classification only; no secret tokens, passwords, or private keys are recorded or printed.

| Service / Store | Env Configuration Observed | Live Runtime Status | Verification Status |
| --- | --- | --- | --- |
| PostgreSQL (`saymyname_dev`) | `DATABASE_URL` points to `localhost:5433/saymyname_dev?schema=public` consistently across `.env.local`, `packages/database/.env`, and `services/api/.env.local` (Docker container also exposes port `5432`). | **LIVE** (`localhost:5433`) | **PASS** |
| Redis | `REDIS_HOST=localhost`, `REDIS_PORT=6379` consistently across `.env.local` and `services/api/.env.local`. | **LIVE** (`127.0.0.1:6379`) | **PASS** |
| Email Dispatch (Resend / SMTP) | `RESEND_API_KEY` (`re_...` key set) & `EMAIL_FROM` configured in `.env.local` & `services/api/.env.local`. Local Mailpit/SMTP port `1025` is **closed** (`Port 1025: False`). | Remote API key configured; no local SMTP trap | **NOT VERIFIED** |
| Object Storage (Cloudflare R2) | `R2_ACCOUNT_ID`, `R2_BUCKET_NAME="saymyname-media"`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT` (`*.r2.cloudflarestorage.com`) configured. Bucket classification is unclassified (`saymyname-media` without explicit `-staging`/`-dev` isolation verified). | Remote Cloudflare R2 endpoint configured | **NOT VERIFIED / BLOCKED** |
| Realtime Audio (LiveKit) | `LIVEKIT_URL` (`wss://*.livekit.cloud`), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` configured. Local LiveKit port `7880` is **closed** (`Port 7880: False`). | Remote LiveKit Cloud configured; no local media server | **NOT VERIFIED** |

---

## 2. Detailed Verification Results

### 2.1 PostgreSQL — `PASS`
- **Migration Status:** Executed `Set-Location packages/database; npx prisma migrate status` against `localhost:5433/saymyname_dev`.
  - Result (exit `0`): `"10 migrations found in prisma/migrations"`, `"Database schema is up to date!"` covering schemas `dating`, `identity`, `messaging`, `platform`, `profiles`, `safety`, and `together`.
- **Live Transaction & Model Verification:** Executed isolated synthetic end-to-end verification (`qa_gate_*@*.study.iitm.ac.in`) against the freshly compiled API connected to `localhost:5433/saymyname_dev`:
  - Account registration, OTP challenge hash persistence & consumption, session creation (`AppSession`)
  - `AccountEligibility` and `VerificationCase` persistence (`pending` for 18+, `rejected` for `<18`)
  - `Profile`, `ProfilePhoto`, `PreferenceSetting` persistence + `guidelines_consent_accepted` audit logging
  - Discovery eligibility, private `Like`, atomic `Match` (`userLowId`/`userHighId`) + `Conversation` + `ConversationMember`, `Message` sequence ordering & `OutboxEvent` creation
  - `RelationshipSpace` mutual opt-in and independent unilateral deactivation
  - `Report` + `UserBlock` immediate match/conversation termination
  - Soft deletion (`deletedAt`, `accountStatus: 'disabled'`) & immediate session revocation
- **Cleanup:** All `qa_gate_*` synthetic accounts, matches, conversations, messages, likes, blocks, reports, and audit records created by the verification run were cleanly removed in `finally`.

### 2.2 Redis — `PASS`
- Connected directly via `ioredis` to `127.0.0.1:6379`.
- Verified:
  - `PING` -> `PONG`
  - Key expiration (`SET qa_gate:*:ttl ... EX 5` + `TTL` assertion returning `> 0 && <= 5`)
  - Rate-limit counter (`INCR` increment sequencing `1 -> 2` + `EXPIRE`)
  - Single-use WebSocket authentication ticket semantics (`SET` + `GETDEL`, confirming second `GETDEL` replay returns `null`)
  - Plus live API WebSocket ticket issuance (`POST /api/v1/messaging/realtime/ticket`) and replay rejection (`close 4401`) on ephemeral port `4011`.
- **Cleanup:** All `qa_gate:*` Redis test keys were deleted after verification.

### 2.3 Email / SMTP / Resend — `NOT VERIFIED`
- `services/api/src/modules/identity/identity.service.ts` (`dispatchEmail()`) dispatches transactional HTML emails via `https://api.resend.com/emails` whenever `RESEND_API_KEY` is present and `SKIP_EMAIL_DISPATCH !== 'true'`.
- Because `Port 1025` (local Mailpit/SMTP catcher) is not running and dispatching emails to external addresses without a dedicated sandbox sink is unsafe, live Resend delivery, SPF/DKIM domain alignment, and inbox arrival of OTP / password-reset emails remain **NOT VERIFIED**.
- Unit-level template HTML & failure handling (`ServiceUnavailableException`) remain covered by `identity.test.ts`; live API integration tests ran with `SKIP_EMAIL_DISPATCH=true`.

### 2.4 Cloudflare R2 Object Storage — `NOT VERIFIED / BLOCKED`
- `services/api/.env.local` points to remote Cloudflare R2 with `R2_BUCKET_NAME="saymyname-media"`. Because bucket ownership/environment separation (`dev` vs `staging` vs `production`) could not be independently confirmed without risking mutations to an unclassified remote bucket, no live `PutObject`, `GetObject`, `HeadObject`, or `DeleteObject` calls were executed.
- Consequently, the following real-provider flows are **NOT VERIFIED** against a live bucket:
  - Client `PUT` upload to R2 presigned portrait / voice-note URL
  - Backend `GetObjectCommand` byte inspection, EXIF stripping, and clean re-upload
  - Media streaming proxy (`GET /api/v1/messaging/media/:mediaId/stream`) against remote R2
  - Scheduled `RetentionPurgeService` R2 object cleanup (`DeleteObjectCommand`)
- Cryptographic key ownership rules (`photos/<accountId>/...`, `verification-evidence/<accountId>/...`, `voice-notes/...`), MIME limits, and failure guards remain verified in unit tests (`profiles.test.ts`, `phase3-5-messaging.test.ts`, `retention-deletion.test.ts`).

### 2.5 LiveKit Audio Calling — `NOT VERIFIED`
- `services/api/.env.local` targets remote LiveKit Cloud (`wss://*.livekit.cloud`), and local LiveKit server port `7880` is closed.
- To avoid unapproved external LiveKit Cloud usage/spend and because physical multi-device WebRTC testing was unavailable:
  - Live WebRTC signaling, room establishment, audio track publish/subscribe, NAT/TURN traversal, caller hangup/timeout room eviction, and client mute/unmute media controls are **NOT VERIFIED**.
  - State machine transitions, mutual-match authorization, explicit invite/accept/decline rules, audio-only grants, and non-recording enforcement remain covered by unit tests (`calling-architecture.test.ts`, `calling.test.ts`, `call-eviction-relay.test.ts`).

---

## 3. Infrastructure Gate Prerequisites for Staging Promotion

1. Provision or confirm a dedicated, disposable **non-production R2 staging bucket** and run an end-to-end portrait + voice-note upload, byte-validation, proxy playback, and delete check.
2. Verify **Resend / SMTP staging delivery** into a controlled test inbox (or local Mailpit on `1025`) confirming OTP, resend cooldown, and password-reset link delivery.
3. Execute a live **two-client LiveKit staging audio call** verifying invite/accept, ICE/TURN audio connectivity, no-recording configuration, mute/unmute, and call termination/eviction.
