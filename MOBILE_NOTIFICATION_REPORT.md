# SayMyName Mobile Push Notification & FCM Report (Final Verification)

**Date:** 2026-12-26  
**Provider:** Existing **Expo Push Service** (`https://exp.host/--/api/v2/push/send`) backed by **FCM V1** (`googleServicesFile: "./google-services.json"`).

## Verified Fixes in This Pass

1. **Expo Push receipt semantics & timing corrected** — [push-notifications.service.ts](file:///i:/saymyname/services/api/src/modules/notifications/push-notifications.service.ts)
   - Fixed initial receipt poll delay from `15s` to **`15 minutes`** (`15 * 60_000`) per Expo Push guidance.
   - Increased batch cap to Expo's documented max (`1000`).
   - Added 24-hour receipt retention window check (`RECEIPT_RETENTION_WINDOW_MS = 24h`) and capped backoff at `8h`.
   - Renamed receipt `status: 'ok'` outcome from `'delivered'` to **`'handed_off'`** (`stats.handedOff`) so Expo handoff to FCM/APNs is **never** falsely labeled confirmed device delivery.
   - Updated [notifications.test.ts](file:///i:/saymyname/services/api/test/notifications.test.ts) to assert `handedOff: 1` and `status === 'handed_off'`.

## Final Assessment Matrix

| Area | Category | Notes |
|---|---|---|
| Notification deep-link allowlist, UUID/HTTPS validation, foreground suppression, cold-start dedupe | **Implemented and verified** | Unit tested in `notification-routing.test.mjs` |
| IANA timezone-aware quiet hours (`Asia/Kolkata`, `Europe/London`, `America/New_York`, overnight, DST) | **Implemented and verified** | Unit tested in `notifications.test.ts` |
| Expo Push ticket persistence, 15m delay, 24h window, `handed_off` status, `DeviceNotRegistered` deactivation | **Implemented and verified** | Unit tested in `notifications.test.ts` |
| Prisma `user_devices` uniqueness + `timezone` + `push_receipt_tickets` migration | **Requires staging database** | `prisma validate` **PASS**; test migration on staging copy before production |
| Scheduled worker/cron calling `pollPendingReceipts()` | **Requires production deployment decision** | Service method exists; wire scheduler in approved deployment config |
| `google-services.json` & FCM V1 service account key | **Requires credentials** | Must be provisioned via EAS Secrets / Credentials only |
| Real Android FCM reception, foreground/background/terminated taps, `POST_NOTIFICATIONS` | **Implemented but not verified on Android** | **NOT RUN** — no local Android SDK/emulator/`adb` or FCM creds |

## Latest Verification Results

| Check | Result |
|---|---|
| `prisma validate` (synthetic `DATABASE_URL`) | **PASS** |
| `npm run --workspace=@saymyname/mobile test` | **PASS (18/18)** |
| `npm run --workspace=@saymyname/mobile typecheck` | **PASS (exit 0)** |
| `npm run --workspace=@saymyname/api build` | **PASS (exit 0)** |
| API targeted tests (`notifications`, `phase3-5-messaging`, `security-prod`) | **PASS (23/23)** |
