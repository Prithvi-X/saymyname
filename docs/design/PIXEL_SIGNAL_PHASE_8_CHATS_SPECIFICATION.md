# THE INTERVAL: PIXEL SIGNAL — Phase 8 Chats & Messaging Specification

**Route:** `/chats` (`apps/web/app/(app)/chats/page.tsx`)  
**Modular Components:**  
- `apps/web/components/chats/ConversationListPane.tsx`
- `apps/web/components/chats/ThreadHeader.tsx`
- `apps/web/components/chats/MessageStreamItem.tsx`
- `apps/web/components/chats/VoiceRecorderPanel.tsx`
- `apps/web/components/chats/ChatSafetyAndProfileDialogs.tsx`
- `apps/web/components/VoiceNotePlayer.tsx`

---

## 1. Responsive Viewport-Locked Architecture
- **Active Workspace Geometry:** When `conversations.length > 0` without fatal load error:
  - Uses `h-[calc(100dvh-64px)] md:h-[calc(100dvh-68px)] overflow-hidden` with mobile bottom padding `pb-[calc(62px+env(safe-area-inset-bottom,0px))]` matching the docked `BottomNav`.
  - Below `768px` (`mobileShowThread`): displays either full-screen `ConversationListPane` or full-screen `Active Conversation`, never a cramped stacked split.
  - At `>=768px`: 12-column desktop/tablet split (`4` columns left rail `#0A1430/55`, `8` columns active thread `#070B16`).
- **Independently Scrollable Stream + Fixed Composer:**
  - Only `[data-testid="ps-chats-message-stream"]` scrolls vertically (`flex-1 min-h-0 overflow-y-auto`), preserving scroll anchor offsets when prepending older keyset pages (`preserveScrollOffsetRef`) and auto-sticking to bottom when near bottom (`distFromBottom < 120`).
  - Bottom composer `[data-testid="ps-chats-composer"]` (`shrink-0`) stays fixed right above `BottomNav` (including under reduced-height mobile keyboard viewports such as `390×540`).

## 2. Single-Row Thread Header & Zero Clutter Hierarchy
- Header height `h-16` (`#0D172A`, border `#2B4266`) contains:
  1. Mobile `<` chevron back button (`md:hidden`, vector icon — zero Unicode arrows).
  2. Partner avatar (`hidden sm:flex`) + clickable name (`formatCandidateHeading`) + verified `ShieldIcon` (`#77C5A1`) + formatted programme subtitle + optional active Together badges (`Partner Space`, `Game Ready`, `Date Planned`).
  3. Primary thread actions: **`Call`** button and **`Together`** menu (`Word Games & Trivia`, `Virtual Date`, `Relationship Mode`).
  4. Compact **`⋯` Overflow Menu (`[data-testid="open-chat-safety-menu-btn"]`)**: groups `View profile`, `Unmatch`, `Report`, and `Block` cleanly without header wrapping on `360px` screens.
- Quiet Privacy & Signal Strip (`py-1.5 bg-[#0A1430]/75`): states `Mutual match active · No default call recording or forced read receipts` and surfaces `<PixelConnectionIndicator>` only while `connecting`/`reconnecting` or an offline banner (`Drafts saved`).

## 3. Messaging, Voice Notes & Integrity Controls
- **No Unsolicited DMs & Safe Links:** Private chat renders only active bilateral matches; closed threads transition to `[data-testid="ended-conversation-notice"]`. `SafeMessageBody` parses `http:`/`https:` links safely and neutralizes `javascript:` URIs.
- **Idempotent Optimistic Send & Retry:** Messages generate `clientAssignedUuid` / `Idempotency-Key` headers, enforce `MAX_TEXT_MESSAGE_LENGTH` (`1,100` in `@saymyname/validation`), save per-conversation local drafts, transition cleanly across `Sending...`, `Sent`, `Delivered` (no forced read-time exposure), and surface `Not sent` + `Retry` / `Discard` controls on failure.
- **Voice Notes (`VoiceRecorderPanel` + `VoiceNotePlayer`):** Explicit `permission_prompt` -> `recording` (capped at `VOICE_NOTE_MAX_DURATION_SEC = 60` into preview, never auto-sent) -> `preview` -> `uploading` -> R2 presign/PUT/confirm with retry preservation on error. `VoiceNotePlayer` plays via `/api/bff/v1/messaging/media/:mediaId/stream` with deterministic pixel waveform bars and `HEAD` `401`/`403`/`404` probes.
