# SayMyName Calling Infrastructure Report (Phase 7)

**Date:** 2026-12-26  
**Scope:** LiveKit 1:1 audio-only calling (`@livekit/react-native@^3.2.0`, `livekit-client@^2.26.3`, `services/api/src/modules/calling/`)

## Changes Implemented

1. **Centralized audio session & output routing manager** — [call-audio-manager.ts](file:///i:/saymyname/apps/mobile/src/lib/call-audio-manager.ts)
   - Manages session lifecycle (`startSession`, `stopSession`), route discovery, and safe switching across `'bluetooth' | 'wired_headset' | 'earpiece' | 'speaker'`.
   - Default route preference: `bluetooth > wired_headset > earpiece` (never exposes private calls on loudspeaker by default).
   - Rejects unavailable routes, handles headset disconnect fallback cleanly, keeps microphone mute strictly independent from routing, and releases native audio focus/session on call end.

2. **Reconnection recovery & mute preservation** — [AudioCallSheet.tsx](file:///i:/saymyname/apps/mobile/src/components/AudioCallSheet.tsx)
   - Replaced inline `AudioSession` calls with `CallAudioManager`.
   - Added `RoomEvent.Reconnecting` and `RoomEvent.Reconnected` listeners displaying `'Reconnecting audio…'`, syncing backend state (`reconnecting` -> `active`), and preserving the user's explicit mute state (never auto-unmuting after reconnect/interruption).

3. **Regression tests** — [call-audio-manager.test.mjs](file:///i:/saymyname/apps/mobile/test/call-audio-manager.test.mjs)
   - Verifies route preference order, unavailable route rejection, Bluetooth disconnect fallback, mute independence, platform output mapping, and session cleanup.

## Verification Results

| Check | Result |
|---|---|
| `npm run --workspace=@saymyname/mobile test` | **PASS (20/20)** |
| `npm run --workspace=@saymyname/mobile typecheck` | **PASS (exit 0)** |
| `calling-architecture.test.js`, `calling.test.js`, `call-eviction-relay.test.js`, `security-prod.test.js` | **PASS (25/25, 4 suites)** |
| Real Android Bluetooth / wired headset / cellular interruption / Doze / Core-Telecom | **NOT RUN** (no local Android device/emulator/SDK/ADB or physical headsets) |

## Remaining Limitations

- **Android Core-Telecom & `CallStyle` incoming notifications:** requires native Expo config plugin + custom EAS build + real-device validation before adding `phoneCall` foreground-service declarations.
- **Signed LiveKit webhook receiver:** recommended once LiveKit SFU webhook URL and signing secret are provisioned.
- **No commits, pushes, cloud builds, or deployments were performed.**
