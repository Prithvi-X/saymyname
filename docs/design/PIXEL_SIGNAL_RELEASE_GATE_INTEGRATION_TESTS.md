# SayMyName Pixel Signal — Release Gate: End-to-End Integration Verification

**Document Date:** 2026-12-01  
**Branch:** `design/pixel-signal-foundation`  
**HEAD:** `043ab5e071f8e3caee1bb343d5128c7152a27b9c`  
**Local PostgreSQL / Redis / HTTP / WS Execution:** `15 / 15 PASS`  
**External Provider E2E Flows (Resend Email, R2 Object Storage, LiveKit Audio):** `NOT VERIFIED`

---

## 1. Execution Environment & Safety Controls

To verify current backend source behaviour end-to-end without disturbing active workspace processes (`PID 26208` API on port `4000`, `PID 1152` `next dev` on port `3001`) and without mutating remote third-party state:
1. Direct checks ran against live `Redis` (`127.0.0.1:6379`) and the existing API server (`127.0.0.1:4000`).
2. Full stateful workflows ran against an ephemeral API instance launched on `127.0.0.1:4011` from the freshly compiled `2026-12-01` API build (`scratch/api-isolated/dist/src/main.js`), connected to live **PostgreSQL (`localhost:5433/saymyname_dev`)** and live **Redis (`127.0.0.1:6379`)**.
3. `SKIP_EMAIL_DISPATCH=true` and `EXPOSE_DEV_OTP=true` were scoped strictly to the ephemeral `4011` test child process so zero external Resend requests occurred.
4. Synthetic `ProfilePhoto` metadata rows were inserted via Prisma rather than calling remote R2 upload/delete routes, ensuring zero writes/deletes in the unclassified remote `saymyname-media` bucket.
5. Three synthetic IITM BS test identities (`qa_gate_a_<tag>@ds.study.iitm.ac.in`, `qa_gate_b_<tag>@es.study.iitm.ac.in`, `qa_gate_minor_<tag>@ds.study.iitm.ac.in`) were created and permanently cleaned up in `finally` along with all Redis `qa_gate:*` test keys.

---

## 2. Live Integration Matrix (`15 / 15 PASS`)

| # | Scenario Verified | Target | Observed Result |
| --- | --- | --- | --- |
| 1 | Redis connectivity, key TTL, atomic rate-limit counter increment, and `GETDEL` single-use ticket replay protection | Live Redis (`127.0.0.1:6379`) | **PASS** (`PING=PONG`, `ttl=5s`, 2nd `GETDEL` returned `null`) |
| 2 | Live workspace daemon health, fail-closed protected REST endpoints, and WS URL credential rejection | Live Existing API (`127.0.0.1:4000`) | **PASS** (`/health` `200`, protected routes `401`, `/ws/messaging?ticket=...` closed `4400`) |
| 3 | Ephemeral freshly compiled API startup against live DB + Redis | Ephemeral API (`127.0.0.1:4011`) | **PASS** (`/api/v1/health` `200`) |
| 4 | Non-BS campus email rejection (`@iitm.ac.in`) | `POST /api/v1/identity/register` | **PASS** (`HTTP 400`) |
| 5 | Unverified account blocked from discovery feed | `GET /api/v1/dating/candidates` | **PASS** (`HTTP 403`) |
| 6 | Under-18 permanent rejection (blocks subsequent student verification submission) | `POST /identity/age-check` (`2012-06-01`) + `verify-student` | **PASS** (`age=403`, `student=403`) |
| 7 | Reviewer verification decision endpoint fails closed without authorised reviewer key | `POST /api/v1/verification-cases/:id/decision` | **PASS** (`HTTP 403`) |
| 8 | 18+ age submission and student enrolment submission stay `pending` (no auto-approval) and keep discovery blocked | `GET /api/v1/dating/candidates` while pending | **PASS** (`HTTP 403`, `ageStatus='pending'`, `studentStatus='pending'`) |
| 9 | Verified profile creation, discovery preferences, guidelines consent audit & profile publish | `PUT /profiles/me`, `PUT /profiles/me/preferences`, `POST /profiles/me/publish` | **PASS** (Published `profileA`, `profileB`) |
| 10 | Non-match private messaging fails closed before mutual match | `POST /messaging/conversations/:uuid/messages` | **PASS** (`HTTP 403`) |
| 11 | Discovery -> candidate detail -> one-sided Like (incoming inbox visibility) -> reciprocal Like -> atomic Match + Conversation creation | `/dating/candidates`, `/dating/like`, `/dating/likes/received` | **PASS** (`isMutualMatch=false` then `true`, `matchId` + `conversationId` persisted) |
| 12 | Real-time WS authentication (`authenticate` frame), URL query rejection (`4400`), single-use ticket replay rejection (`4401`), and `message.created` delivery + PostgreSQL message retrieval | `POST /messaging/realtime/ticket`, `ws://127.0.0.1:4011/ws/messaging`, `GET /messages` | **PASS** (`queryReject=4400`, `replayClose=4401`, body persisted & delivered) |
| 13 | Relationship Mode proposal, reciprocal acceptance, and unilateral partner exit | `/together/relationship/propose`, `respond`, `leave` | **PASS** (independent leave succeeded) |
| 14 | Safety moderation report + bi-directional block immediate post-match lockout | `POST /safety/report`, `POST /safety/block`, subsequent `POST /messages` | **PASS** (`report=201`, `block=201`, post-block send `403`) |
| 15 | Step-up account deletion & immediate session/refresh token invalidation | `DELETE /api/v1/identity/me`, `POST /identity/login`, `POST /identity/refresh` | **PASS** (`delete=200`, `deleted=true`, relogin `403`, refresh `401`) |

---

## 3. Explicitly Unverified E2E Integration Scope

The following integration paths were **NOT EXECUTED** live and remain open staging verification requirements:
- **Resend / SMTP Transactional Email Delivery:** Sending and receiving actual OTP and password-reset emails in a sandbox inbox.
- **Cloudflare R2 Upload, Inspection, Proxy Streaming & Purge:** Live `PUT` upload -> `GetObject` byte validation/EXIF strip -> signed URL / voice-note proxy stream -> `DeleteObject` against a disposable staging R2 bucket.
- **LiveKit Two-Party Audio Call Session:** Live WebRTC call invite -> accept -> audio room connection -> mute/unmute -> hangup/eviction over real signaling & ICE/TURN infrastructure.
- **Interactive Browser E2E Suite Against Staging Backend:** Full Chromium/Mobile user journey across deployed staging frontend + staging API + staging providers.

---

## 4. Cleanliness Verification

After script completion, the `finally` handler deleted all `qa_gate_*` test accounts (plus related profiles, matches, conversations, messages, likes, blocks, reports, and audit rows) from PostgreSQL and deleted all `qa_gate:*` keys from Redis.
