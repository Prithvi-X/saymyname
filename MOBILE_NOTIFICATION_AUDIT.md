# SayMyName Mobile Push Notification & FCM Audit (Phase 6A)

**Date:** 2026-12-26  
**Scope:** `apps/mobile/src/lib/push-notifications.ts`, `apps/mobile/app/_layout.tsx`, `apps/mobile/app.json`, `services/api/src/modules/notifications/`

## Current Provider Architecture

**Retain the existing provider — do not run competing push systems.**

- Mobile (`apps/mobile/app.json`): configured with `"googleServicesFile": "./google-services.json"`, `"expo-notifications"` plugin, and `android.permission.POST_NOTIFICATIONS`. EAS project ID: `ee3138bc-0173-4f0d-af80-0f2718f1e0f2`.
- Mobile (`apps/mobile/src/lib/push-notifications.ts`): requests an **Expo Push Token** via `Notifications.getExpoPushTokenAsync({ projectId })` and registers it via `POST /api/v1/notifications/devices`.
- Backend (`services/api/src/modules/notifications/push-notifications.service.ts`): dispatches via **Expo Push Service** (`https://exp.host/--/api/v2/push/send`) which routes Android deliveries over **Firebase Cloud Messaging (FCM V1)** using the project's EAS/FCM credentials.
- Privacy posture: **Already strong** — `resolvePrivacySafeCopy()` sends generic lock-screen titles/bodies (`"New message"` / `"You received a private message on SayMyName."`) and never exposes message text, sender emails, or PII on lock screens.

## Findings

| ID | Affected Component | Current Behavior | Issue / Risk | Proposed Fix | Verification |
|---|---|---|---|---|---|
| NOTIF-01 | `apps/mobile/src/lib/push-notifications.ts` | Registers token once on `AuthGate` mount; never listens for OS token rotation. | FCM token rotation breaks push delivery until next cold start or re-login. | Add `Notifications.addPushTokenListener` subscription helper wired into `AuthGate` lifecycle (with cleanup) to re-register rotated Expo/device tokens when signed in. | Code review + unit tests for listener registration/cleanup. |
| NOTIF-02 | `apps/mobile/src/lib/push-notifications.ts` | Single Android channel `'default'` (`Messages & Matches`). | Users cannot separately mute likes/matches vs messages vs calls on Android 8+. | Create dedicated Android channels: `messages`, `matches_likes`, `calls`, `account` (preserving `'default'` fallback for older payloads). | Verify channel IDs match backend dispatch. |
| NOTIF-03 | `apps/mobile/src/lib/push-notifications.ts` | `setNotificationHandler()` always displays foreground banners unconditionally. | Duplicate banner pops up while user is actively viewing that exact conversation. | Add `setActiveConversationId(id)` tracker so foreground banners for the currently open conversation are silently suppressed (`shouldShowBanner: false`, `shouldPlaySound: false`). | Unit tests for foreground suppression logic. |
| NOTIF-04 | `apps/mobile/app/_layout.tsx` | `getLastNotificationResponseAsync()` runs whenever `stage === 'active'` with no handled-ID tracking. | Returning to `active` or re-running effect can re-navigate to the same stale cold-start notification. | Track handled notification response identifiers in a bounded `Set` so each notification tap is processed at most once. | Unit tests for tap deduplication. |
| NOTIF-05 | `apps/mobile/src/lib/push-notifications.ts` | `resolveNotificationTarget()` forwards `peerName`, `peerPhoto`, `matchId`, `profileId` without strict validation. | Unvalidated notification payload could inject malformed route params or non-HTTPS image URLs. | Enforce strict allowlist (`pathname` union), UUID validation for IDs (`conversationId`, `relationshipId`, `matchId`, `profileId`), `https://`-only check for `peerPhoto`, and bounded length for `peerName`. Reject untrusted URLs/schemes. | Unit tests with valid, malformed, XSS/scheme-injection, and unknown notification payloads. |
| NOTIF-06 | `services/api/src/modules/notifications/push-notifications.service.ts` | `sendToAccount()` never checks `quietHoursStart` / `quietHoursEnd`. | Saved quiet hours preferences are silently ignored; users receive sound/alerts during quiet hours. | Add `isWithinQuietHours(start, end, now)` helper (supporting overnight windows like `22:30`–`07:30` UTC fallback / configurable TZ). During quiet hours, suppress `sound` and lower non-call priority (`default` vs `high` for `call_invite`). | Unit tests for daytime, overnight, boundary, and null quiet hours. |
| NOTIF-07 | `services/api/src/modules/notifications/push-notifications.service.ts` | Bare `fetch()` with no timeout, no retry on transient 5xx/429, and hardcoded `channelId: 'default'`. | Hung Expo Push requests can stall sockets; transient provider blips drop notifications; Android channels unused. | Add `AbortController` timeout (5000ms), bounded single retry with backoff+jitter for transient HTTP 429/5xx, map `kind` to dedicated Android `channelId`, and log structured redacted outcomes (`kind`, `sent`, `failed`, `deactivated` — never full tokens or message content). | API build + unit tests. |
| NOTIF-08 | `packages/database/prisma/schema.prisma` (`UserDevice`) | No `@@unique([accountId, deviceToken])` constraint on `platform.user_devices`. | Concurrent `registerDevice` calls for the same device could create duplicate rows. | Recommend adding unique constraint in an approved future schema migration (not applied automatically without approval). | Documented residual risk. |
| NOTIF-09 | Delivery receipts (2nd phase) | Only ticket status (`DeviceNotRegistered`) is handled synchronously. | Expo Push async receipt errors (e.g., delayed FCM `DeviceNotRegistered`) are not polled. | Document async Expo Push receipt polling job as future enhancement. | Documented residual risk. |

## Credentials & Real-Device Checklist (Manual / Not Verified Locally)

- `google-services.json`: Referenced in `apps/mobile/app.json`, excluded from Git/logs. Must be provisioned in EAS Secrets for cloud APK/AAB builds.
- FCM V1 Service Account Key: Must be uploaded to Expo EAS Credentials (`eas credentials`). Never commit to Git or bundle into mobile JS.
- Android 13+ `POST_NOTIFICATIONS` permission prompt, background/terminated push delivery, and lock-screen privacy preview: **NOT RUN** (no local Android device/emulator/ADB).
