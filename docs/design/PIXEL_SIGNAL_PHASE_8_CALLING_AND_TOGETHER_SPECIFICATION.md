# THE INTERVAL: PIXEL SIGNAL — Phase 8 Calling & Together Space Specification

**Components:**  
- `apps/web/components/AudioCallOverlay.tsx`  
- `apps/web/components/TogetherModals.tsx` (`TogetherGamesModal`, `TogetherVirtualDateModal`, `TogetherRelationshipModal`)  
**State Helper:** `apps/web/lib/calling-state.ts`

---

## 1. Audio-Only Call Consent & LiveKit Lifecycle (`AudioCallOverlay`)
- **Explicit Consent Banner:** Incoming and outgoing invitations render inline above the message stream (`[data-testid="audio-call-banner"]` inside the active thread and mobile/cross-thread fallback when viewing another chat).
- **Audio-Only & Zero Default Recording:** LiveKit room connects strictly with `video: false` (`adaptiveStream: false`, `dynacast: false`) after recipient clicks `Accept Audio`, publishing microphone audio only upon active consent and displaying `LockIcon` + `Audio-only · No recording` across every call phase.
- **Pixel Signal Call Surface States:**
  - `incoming_ringing` / `inviting` / `ringing_outgoing`: `#0D172A` surface with `#6489C4` border, `#0A1430` / `#6BB5FF` badge, secondary `Decline`, primary Cobalt `#1263CC` `Accept Audio`, or destructive `Cancel Call`.
  - `connected`: `#132B24/65` surface with `#77C5A1/45` border, `PixelConnectionIndicator status="connected"`, monospace `M:SS` timer, `Mute`/`Unmute`, and `End Call`.
  - `muted` / `connecting` / `accepting` / `reconnecting`: `#0D172A` surface with `#E6BC69/45` amber status indicators.
  - `revoked` / `declined` / `missed` / `mic_permission_denied` / `provider_unavailable` / `failed`: explicit calm explanations with `Dismiss`, automatically torn down on `conversation.closed` / `access.revoked` / LiveKit `PARTICIPANT_REMOVED` / `beforeunload`.

## 2. Together Space (`TogetherModals.tsx`)
All three Together experiences run inside `<Dialog theme="pixel-signal">` overlays preserving existing contracts and consent safeguards:
1. **Cooperative Mini-Games (`TogetherGamesModal`):** `word_scramble`, `iitm_trivia`, `twenty_questions`. Requires partner acceptance before active turn-based gameplay begins; supports withdrawal/decline and mid-game exit (`End Game`).
2. **Virtual Dates (`TogetherVirtualDateModal`):** Low-pressure scheduled activity proposals (`coffee_chat`, `study_session`, `game_night`, `music_share`, `campus_walk`) with timezone-aware local picker, optional note, mutual confirmation (`Accept Date`), and cancellation.
3. **Relationship Mode (`TogetherRelationshipModal`):**
   - Explicitly states **Zero GPS tracking, zero activity surveillance, and unilateral independent exit anytime**.
   - Activation strictly requires two independent affirmative actions (`Propose Relationship Mode` -> partner `Accept & Activate`).
   - Once mutually active (`Mutual Opt-In`, day counter, `Milestones`, `Shared Journal`), clicking **`Exit Relationship Mode Independently`** opens an immediate inline confirmation (`Confirm Independent Exit`) that deactivates Relationship Mode unilaterally without requiring partner permission and without severing the underlying match/chat unless the member separately unmatches.
