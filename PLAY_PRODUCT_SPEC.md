# SayMyName: PLAY — Product Specification (Phase 0)

**Date:** 2026-12-26  
**Tagline:** *Find someone. Play together. Get to know each other.*  
**Status:** Approved (2026-12-26) — Both **Direct Challenge** and opt-in, game-only **Quick Match** (behind feature flag `PLAY_QUICK_MATCH_ENABLED=false` until backend/safety/Android verification completes) are explicitly approved by the product owner.

## 1. Product Boundary Check (`AGENTS.md` / `product-boundaries.md`)

> **Approved Product-Scope Exception (2026-12-26):**
> - **Play With Someone (Direct Challenge):** 100% compatible with Phase 1. Challenges happen strictly within active mutual matches / conversations via explicit invitation and acceptance.
> - **Find Someone (Quick Matchmaking):** Explicitly approved as an **opt-in, game-only** matchmaking exception between verified 18+ IITM BS members who independently enter the same game queue and both confirm before a session activates.
> - **Strict Invariants Retained:** Zero unsolicited stranger invitations, zero anonymous free-form chat, zero public member directory, zero location tracking, zero automatic romantic matching, zero exposure of private profile data, and full enforcement of blocking/suspension/eligibility/verification.

## 2. Navigation Proposal

Existing bottom tab bar ([_layout.tsx](file:///i:/saymyname/apps/mobile/app/(tabs)/_layout.tsx)) has 4 visible tabs: **Discover**, **Likes**, **Chats** (with merged New Matches rail), **Profile** (plus hidden `matches` route).

**Recommendation:** Add **Play** as a **5th bottom tab** (`Gamepad2` icon from `lucide-react-native`, clean 5-tab ceiling, no overcrowding), **AND** add a game-invite icon inside the Chat conversation toolbar so both entry points lead to the same shared game-session system.

## 3. Play Home Screen Structure

1. **Header:** `PLAY` — *"Find someone to play with, or challenge someone you already know."*
2. **Quick Match** (behind feature flag until approved): select game → searching state → match found → mutual ready confirmation → game room. Cancelable anytime.
3. **Play With Someone:** challenge existing eligible connections/matches (never a global member directory).
4. **Continue Playing:** unfinished sessions showing game title, opponent, turn owner, last activity, and **Continue**.
5. **Game Library (MVP — 3 free casual games, no stakes/wagers/leaderboards):**
   - **Tic Tac Toe** — 2 players, 3×3 grid, ~2 min.
   - **Connect Four** — 2 players, 7×6 gravity board, ~4 min.
   - **Dots & Boxes** — 2 players, configurable grid (default 4×4 dots = 3×3 boxes), ~5 min.
6. **Recent Activity:** completed games, opponent, result (`win`/`loss`/`draw`), duration, and **Rematch**.

## 4. Core User Journeys

- **Direct Invitation from Chat:** Chat toolbar → Play → pick game → send typed `game_invite` card → push notification (privacy-safe copy) → Accept/Decline → shared game room → return to Chat with persisted result card & Rematch.
- **Direct Challenge from Play:** Play → pick game → Invite Someone → pick existing match → same invitation & game room flow.
- **Quick Match (Feature-Flagged):** Play → pick game → Find an opponent → atomic Redis pairing → mutual confirmation window (e.g., 20s) → game session activated → game room (zero romantic match created).
- **Minimize / Reconnect:** Leaving the game room never destroys the session; reopening fetches authoritative snapshot + missed moves by `sequence`.

## 5. Privacy & Safety Invariants

- All players must be verified 18+ IITM BS members (`JwtAuthGuard` + `EligibilityGuard`).
- Blocked or suspended users cannot match, invite, or rejoin sessions.
- No email, phone, DOB, verification evidence, exact location, or device IDs exposed in matchmaking or game rooms.
- No free-form public game chat in MVP; messaging stays inside existing active mutual-match conversations.
- Report opponent, leave game, invitation cooldowns, and rate limits enforced server-side.
