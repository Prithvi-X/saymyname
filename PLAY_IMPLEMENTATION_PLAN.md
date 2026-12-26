# SayMyName: PLAY — Incremental Implementation Plan

**Date:** 2026-12-26

| Phase | Scope | Status |
|---|---|---|
| **Phase 0** | Audit existing `together` module, tabs, realtime, DB schema; write `PLAY_PRODUCT_SPEC.md`, `PLAY_ARCHITECTURE.md`, `PLAY_IMPLEMENTATION_PLAN.md`. | **DONE** |
| **Phase 0.5 (Shared Engines)** | Pure, deterministic, server-authoritative game engine contract, registry, and all 3 MVP engines (`tic_tac_toe`, `connect_four`, `dots_and_boxes`) + comprehensive unit tests. | **IN PROGRESS (this cycle)** |
| **Phase 1** | Play bottom tab (`apps/mobile/app/(tabs)/play.tsx`), game catalog UI, Continue Playing, Play With Someone entry point. | **DONE** |
| **Phase 2** | Additive Prisma migration (`GameMove`, `GameInvitation`, `stateVersion` columns), `services/api/src/modules/games/` REST/WS endpoints, move idempotency & reconnect resync. | **DONE** |
| **Phase 3** | End-to-end Tic Tac Toe (direct invite → accept → live moves → win/draw → reconnect → rematch → return to Chat). | **DONE** |
| **Phase 4** | Connect Four & Dots & Boxes boards wired into the shared game-room shell. | **DONE** |
| **Phase 5** | Chat toolbar `Gamepad2` button & live WS-synced `GameInvitationCard` strips inside `[conversationId].tsx`. | **DONE** |
| **Phase 6** | Redis Lua Quick Matchmaking + durable `together.quick_matches` + transactional `GameSession`/`OutboxEvent` + crash reconciler (`PLAY_QUICK_MATCH_ENABLED=false`). | **DONE (flag off)** |
| **Phase 7** | Staging DB migrations, multi-instance reconciler cron, Android preview APK & device validation. | **PENDING** |

## Conflicts / Existing Functionality Notes

- Existing `services/api/src/modules/together/` already hosts `word_scramble`, `iitm_trivia`, and `twenty_questions` using `together.game_sessions`. New Play sessions should **reuse** `together` tables via additive columns/tables rather than creating a competing game schema.
- Existing `AGENTS.md` prohibits anonymous stranger roulette and unsolicited stranger DMs in Phase 1. Keep Quick Match behind an explicit feature flag until approved.
