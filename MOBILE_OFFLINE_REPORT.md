# SayMyName Mobile Offline-First Report (Final Verification)

**Date:** 2026-12-26  
**Branch:** `design/pixel-signal-foundation` (HEAD `b60bb47` + uncommitted local edits)

## Verified Fixes in This Pass

1. **Voice-note idempotency & ownership bug fixed** — [messaging.service.ts](file:///i:/saymyname/services/api/src/modules/messaging/messaging.service.ts)
   - Fixed `P2002` recovery key prefix in `sendVoiceNoteToConversation` from `:msg:` to `:vn:`.
   - Added missing `senderAccountId !== accountId || conversationId !== conversationId` ownership check on `clientAssignedUuid` hit in `sendVoiceNoteToConversation`.
2. **Versioned offline snapshot envelope** — [offline-outbox.ts](file:///i:/saymyname/apps/mobile/src/lib/offline-outbox.ts)
   - Added `{ v: 1, operations, drafts, syncCursors }` schema versioning and safe rejection of corrupt/unknown-version snapshots.
   - Added regression test verifying interrupted `'sending'` recovery, non-reappearance of accepted messages, and corrupt JSON survival in [persistence-and-profile-cache.test.mjs](file:///i:/saymyname/apps/mobile/test/persistence-and-profile-cache.test.mjs).
3. **Android backup & local privacy assessment** — [app.json](file:///i:/saymyname/apps/mobile/app.json)
   - `android.allowBackup` is not explicitly set in `apps/mobile/app.json` (Android defaults to `true`). App-private `Paths.document` offline files (drafts, queued messages, cached public profiles) **may be included in Android Auto Backup / device-to-device transfer** unless explicitly excluded via `allowBackup: false` or custom `fullBackupContent` / `dataExtractionRules`. Left unchanged pending human sign-off on backup policy.
   - Application-layer SQLCipher (`expo-sqlite` + `PRAGMA cipher_version`) is **not** active; local persistence currently relies on OS File-Based Encryption (FBE).

## Final Assessment Matrix

| Area | Category | Notes |
|---|---|---|
| Network state manager (`offline`/`limited`/`online`/`reconnecting`) | **Implemented and verified** | Unit tested in `offline-reliability.test.mjs` |
| Outbox FIFO, idempotency keys, backoff+jitter, `Retry-After`, account isolation | **Implemented and verified** | Unit tested in `offline-reliability.test.mjs` & `persistence-and-profile-cache.test.mjs` |
| Persistent public profile cache (approved fields, TTL, LRU, isolation) | **Implemented and verified** | Unit tested in `persistence-and-profile-cache.test.mjs` |
| Backend idempotency (`clientAssignedUuid`, `Idempotency-Key`, `P2002` recovery, voice-note `:vn:` fix) | **Implemented and verified** | `phase3-5-messaging.test.js` & `security-prod.test.js` **PASS** |
| App-private persistent file storage (`expo-file-system`, `v: 1` envelope) | **Implemented but not verified on Android** | Needs real Android process-death & restart test |
| Android Auto Backup / `dataExtractionRules` policy | **Requires production deployment decision** | Decide whether to set `allowBackup: false` or custom exclusion rules |
| Application-layer SQLCipher (`expo-sqlite`) | **Unresolved** | Requires installing `expo-sqlite` (`useSQLCipher: true`), verifying `PRAGMA cipher_version`, and native EAS rebuild |
| Real Android APK / Doze / airplane-mode E2E testing | **Implemented but not verified on Android** | **NOT RUN** — no local Android SDK/emulator/`adb` |

## Latest Verification Results

| Check | Result |
|---|---|
| `prisma validate` (synthetic `DATABASE_URL`) | **PASS** |
| `npm run --workspace=@saymyname/mobile test` | **PASS (18/18)** |
| `npm run --workspace=@saymyname/mobile typecheck` | **PASS (exit 0)** |
| `npm run --workspace=@saymyname/api build` | **PASS (exit 0)** |
| API targeted tests (`notifications`, `phase3-5-messaging`, `security-prod`) | **PASS (23/23)** |
