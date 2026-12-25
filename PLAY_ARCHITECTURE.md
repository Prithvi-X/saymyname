# SayMyName: PLAY — Technical Architecture (Phase 0)

**Date:** 2026-12-26  
**Stack Reused:** NestJS 11, PostgreSQL 17, Prisma 6.19.3, Redis 7, existing authenticated WebSocket gateway, Expo Push Service (FCM V1), React Native 0.88.2 / Expo SDK 58.

## 1. Reuse vs. New Components

- **Reused:**
  - `JwtAuthGuard`, `EligibilityGuard`, `MatchAuthorizationService`, `RateLimitingService`.
  - Existing `together.game_catalog`, `together.game_sessions`, `together.game_session_members` models (extended carefully via additive migrations — no destructive changes).
  - Existing ticket-authenticated WebSocket gateway (`RealtimeEventBusService` / `RealtimeClient`).
  - Existing `PushNotificationsService` (privacy-safe copy, `default` / dedicated channel, IANA quiet hours).
- **New:**
  - `services/api/src/modules/games/engines/`: pure deterministic game engine interface & registry (`tic_tac_toe`, `connect_four`, `dots_and_boxes`).
  - Future NestJS module (`games.controller.ts`, `games.service.ts`, `matchmaking.service.ts`, `game-invitations.service.ts`, `game-session.service.ts`, `games.gateway.ts`).

## 2. Game Engine Contract

Every game implements `GameEngine<TState, TMove>` in [game-engine.types.ts](file:///i:/saymyname/services/api/src/modules/games/engines/game-engine.types.ts):
- `createInitialState(seatOrder, config?)`
- `validateMove(state, actorAccountId, move)` → `{ valid: true } | { valid: false, reason }`
- `applyMove(state, actorAccountId, move)` → immutable next `state`
- `determineOutcome(state)` → `{ status: 'in_progress' | 'won' | 'draw', winnerAccountId: string | null, scores }`
- `serializeState(state)` / `restoreState(raw)`

Zero game rules live inside React components. The backend validates every move and computes every winner authoritatively.

## 3. PostgreSQL Data Model (Additive Migration Plan)

Extend existing `together` schema safely:
- **Existing:** `GameCatalog`, `GameSession`, `GameSessionMember`
- **Add columns / models in Phase 2 migration:**
  - `GameSession`: `gameType`, `mode` (`'direct' | 'quick_match'`), `currentTurnAccountId`, `stateVersion`, `result`, `originConversationId`, `expiresAt`.
  - `GameMove`: `id`, `gameSessionId`, `sequence` (`@@unique([gameSessionId, sequence])`), `accountId`, `clientMoveId` (`@@unique([gameSessionId, clientMoveId])`), `movePayload`, `acceptedAt`.
  - `GameInvitation`: `id`, `inviterAccountId`, `inviteeAccountId`, `gameType`, `conversationId`, `status`, `gameSessionId`, `expiresAt`, `respondedAt`.
  - `GameResult`: `gameSessionId` (PK), `winnerAccountId`, `resultType`, `scoreSummary`, `completedAt`.

## 4. Redis Responsibilities (Ephemeral Only)

- Game-specific matchmaking queues (`play:queue:<gameType>`), presence TTLs, atomic pairing locks (`SET NX PX`), short-lived confirmation windows (`20s`).
- PostgreSQL remains the **sole source of truth** for sessions, moves, invitations, and results.

## 5. Realtime WebSocket Event Contract

Reuse `/ws/messaging` ticket-authenticated socket (or scoped game events on `RealtimeEventBusService`):
- Client → Server (REST preferred for idempotent mutations + WS for live updates):
  - `game.queue.join`, `game.queue.leave`, `game.invitation.create`, `game.invitation.accept`, `game.invitation.decline`, `game.session.ready`, `game.session.move`, `game.session.leave`, `game.session.resync`.
- Server → Client:
  - `game.queue.joined`, `game.queue.cancelled`, `game.match.found`, `game.match.expired`, `game.invitation.received`, `game.invitation.updated`, `game.session.started`, `game.move.accepted`, `game.move.rejected`, `game.state.updated`, `game.opponent.disconnected`, `game.opponent.reconnected`, `game.session.completed`, `game.session.expired`.
- Every event carries server-assigned monotonic `stateVersion`/`sequence` and is delivered strictly to session participants.

## 6. Security Boundaries

- Never trust client-supplied winner, turn owner, score, seat, or `accountId`.
- Enforce `expectedStateVersion` + `clientMoveId` uniqueness on every move submission.
- Verify match/conversation authorization and block status before creating or accepting invitations.
- Quick Match filters out blocked pairs, suspended accounts, and ineligible accounts.
- Never log private conversation content or expose sensitive profile fields to game opponents.
