# SayMyName Calling Architecture Audit (Phase 7A)

**Date:** 2026-12-26  
**Scope:** `apps/mobile/src/lib/calling-api.ts`, `apps/mobile/src/components/AudioCallSheet.tsx`, `services/api/src/modules/calling/`

## Existing Architecture Strengths (Retained)

- **Authoritative backend state machine** ([calling-state-machine.ts](file:///i:/saymyname/services/api/src/modules/calling/calling-state-machine.ts)): strict transition table covering `inviting | initiated | ringing | accepted | connecting | active | reconnecting | ended | rejected | missed | failed`.
- **Secure LiveKit token generation** ([livekit-provider.adapter.ts](file:///i:/saymyname/services/api/src/modules/calling/livekit-provider.adapter.ts)): server-only credentials, HMAC-derived `participantIdentity` (`smn_p_<24hex>`), 60–300s TTL, minimal audio-only grants (`TrackSource.MICROPHONE`, `canPublishData: false`, `roomRecord: false`, `roomAdmin: false`, `roomCreate: false`), production fail-closed validation (`wss://`, secret >= 32 chars).
- **Durable room eviction** (`call-eviction-relay.service.ts`): removes participants with `revokeTokenTs` and deletes rooms after call termination.
- **No default call recording:** enforced via `roomRecord: false` grant and UI privacy disclosure.

## Findings

| ID | Affected Component | Root Cause | User / Security Impact | Proposed Solution | Priority | Status |
|---|---|---|---|---|---|---|
| CALL-01 | `apps/mobile/src/components/AudioCallSheet.tsx` | Native `AudioSession` calls (`configureAudio`, `startAudioSession`, `stopAudioSession`, `selectAudioOutput`) scattered inline with only a boolean `speaker` toggle. | No centralized Bluetooth/wired headset routing policy, no fallback when a route becomes unavailable, and harder cleanup testing. | Extract centralized `apps/mobile/src/lib/call-audio-manager.ts` with route preference order (`bluetooth > wired_headset > earpiece`), safe route selection, mute independence, and guaranteed cleanup. | High | **FIXED (code)** |
| CALL-02 | `apps/mobile/src/components/AudioCallSheet.tsx` | Only handles `RoomEvent.Disconnected`; does not handle `RoomEvent.Reconnecting` / `RoomEvent.Reconnected`. | Transient Wi-Fi ↔ cellular switches do not surface a reconnecting UI state or notify the backend (`reconnecting` -> `active`). | Subscribe to `RoomEvent.Reconnecting` and `RoomEvent.Reconnected`, surface `'Reconnecting audio…'`, and sync backend state without tearing down the call. | High | **FIXED (code)** |
| CALL-03 | `services/api/src/modules/calling/calling.controller.ts` | Route params `@Param('conversationId')` and `@Param('callId')` lack `ParseUUIDPipe`. | Malformed IDs reach service/database logic before rejection. | Check existing tests for non-UUID IDs and keep strict validation aligned with controller conventions (document before breaking legacy mock tests). | Medium | **ASSESSED** |
| CALL-04 | Incoming call system integration | Android `CallStyle` notifications, Core-Telecom, and foreground service `phoneCall` require native Android config plugins and real-device validation. | Background/terminated incoming calls rely on push notification tap -> `AudioCallSheet` rather than native system call UI. | Document Core-Telecom evaluation; do not add competing call managers (`CallKeep`) or unverified `phoneCall` foreground-service declarations without native device testing. | Medium | **UNRESOLVED (native/device)** |
| CALL-05 | LiveKit webhook verification | Backend relies on short-lived tokens, eviction relay, and state polling rather than an inbound LiveKit webhook receiver. | Out-of-band participant disconnect events are reconciled via client disconnect / stale timeout sweep rather than real-time signed SFU webhooks. | Document signed LiveKit webhook receiver as future production hardening once LiveKit Cloud/SFU webhook URL and signing secret are provisioned. | Medium | **UNRESOLVED (requires SFU config)** |
| CALL-06 | Real Android Bluetooth / wired / interruption testing | No local Android device, emulator, SDK, or physical headsets available. | Hardware audio routing, cellular call interruptions, and Doze behavior are unverified on real devices. | Record explicitly as `NOT RUN` until EAS native build + physical Android devices are available. | High | **NOT RUN** |
