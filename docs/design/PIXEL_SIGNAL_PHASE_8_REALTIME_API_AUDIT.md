# Phase 8 Realtime, Calling, Voice & Matches Backend Contract Audit

**Purpose:** Document verified frontend BFF endpoints, WebSocket events, LiveKit hooks, validation constants, and safety semantics preserved unchanged across Phase 8 UI migration.

---

## 1. Matches & Safety (`services/api/src/modules/dating`, `apps/web/lib/api.ts`)
- `GET /api/bff/v1/dating/matches` -> `MatchProfile[]` (`matches:list` warm cache `90s`).
- `GET /api/bff/v1/dating/matches/:matchId` -> verifies live match status; `403`/`404` removes match from local roster cleanly.
- `POST /api/bff/v1/dating/matches/:matchId/unmatch` / `/unmatch` -> closes mutual connection & conversation cleanly via `Idempotency-Key` without blocking or reporting.
- Safety reports (`/reports`) and permanent blocks (`/safety/block`) invoke separate endpoints and preserve trust boundaries.

## 2. Messaging, Pagination & Media (`services/api/src/modules/messaging`, `packages/validation/src/messaging.ts`)
- **Authoritative Bounds (`packages/validation/src/messaging.ts`):**
  - `MAX_TEXT_MESSAGE_LENGTH = 1100`
  - `VOICE_NOTE_MAX_DURATION_SEC = 60`
  - `VOICE_NOTE_DEFAULT_MAX_BYTES = 5 * 1024 * 1024` (`5 MiB`)
  - *Audit Note:* `apps/web/lib/api.ts` `sendMessage()` contains a pre-request client guard (`trimmed.length > 1000`); left untouched in Phase 8 to keep API client contracts unmodified per phase scope, while `chats/page.tsx` textarea `maxLength` continues binding `MAX_TEXT_MESSAGE_LENGTH` (`1100`).
- **Keyset & Idempotent Flows:**
  - `GET /api/bff/v1/messaging/conversations` -> inbox list.
  - `GET /api/bff/v1/messaging/conversations/:id/history?beforeSeq=&afterSeq=&limit=` -> keyset pagination & reconnect delta reconciliation (`reconcileActiveConversation`).
  - `POST /api/bff/v1/messaging/conversations/:id/messages` -> text send with `clientAssignedUuid` + `Idempotency-Key`.
  - `POST /api/bff/v1/messaging/conversations/:id/inbox-seen` & `/delivery-ack` -> updates `ownLastReadSeq` / delivery receipts (no forced read-timestamp exposure in UI).
  - `POST /api/bff/v1/messaging/conversations/:id/voice-notes/presign` -> R2 presigned upload (`filename`, `mimeType`, `durationSeconds`, `fileSizeBytes`), direct `PUT` to R2 `uploadUrl`, and `POST .../voice-notes` commit; playback streams via `/api/bff/v1/messaging/media/:mediaId/stream`.

## 3. Realtime WebSocket Gateway (`services/api/src/modules/realtime/messaging.gateway.ts`)
- Ticket acquisition: `POST /api/auth/ws-ticket` returns short-lived single-use `ticket` + `wsUrl`. Ticket is sent exclusively inside the post-open `authenticate` WebSocket JSON payload (never appended to URL query params).
- Inbound/handled events preserved in `ChatsContent`:
  - `connection.established` -> subscribes active `conversationId`, reconciles missed sequence numbers, starts `25s` `ping` heartbeat.
  - `message.created`, `message.delivered`.
  - `call.invited`, `call.accepted`, `call.state_changed`, `call.ended`.
  - `together.game_updated`, `together.date_updated`, `together.relationship_updated`.
  - `conversation.closed`, `access.revoked`, `authorization.failed` -> revokes active call/thread UI and cleans local conversation drafts.

## 4. Audio Calling & Together (`services/api/src/modules/calling`, `services/api/src/modules/together`)
- Calling BFF: `/api/bff/v1/calling/*` (`invite`, `conversations/:id/active`, `:callId`, `:callId/respond`, `:callId/token`, `:callId/state`, `:callId/end`) + LiveKit audio-only `Room` (`livekit-client`) attaching remote audio elements into hidden `remoteAudioHostRef`.
- Together BFF: `/api/bff/v1/together/games*`, `/virtual-dates*`, `/relationship*` (`propose`, `respond`, `:matchId/status`, `:matchId/milestones`, `:matchId/journal`, `leave`). All backend consent checks remain authoritative on NestJS services.
