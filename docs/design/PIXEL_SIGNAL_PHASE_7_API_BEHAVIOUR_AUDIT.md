# Pixel Signal Phase 7 — API & Product Behaviour Audit

> Authoritative Preservation Audit for `/discover` and `/likes`

## 1. Preserved Frontend BFF Endpoints & Contracts

No backend APIs, DTOs, database queries, or BFF route handlers were altered in Phase 7. All requests flow through [api.ts](file:///i:/saymyname/apps/web/lib/api.ts):

| Area | Client Method | Endpoint | Preserved Semantics |
|---|---|---|---|
| Discover feed | `api.getDiscoverFeed({ cursor?, limit })` | `GET /api/bff/v1/dating/candidates` | Keyset `nextCursor`, `hasMore`, `viewerState` (`ready` \| `paused` \| `profile_incomplete`), `preferencesApplied` |
| Candidate refresh | `api.getCandidateDetail(profileId)` | `GET /api/bff/v1/dating/candidates/:id` | Live availability check before/during modal inspection; `404`/`403` removes stale candidate |
| Pass candidate | `api.passCandidate(profileId, key)` | `POST /api/bff/v1/dating/passes` | `Idempotency-Key` header; private removal; preserves queue on 5xx/429 |
| Like candidate | `api.likeCandidate(profileId, key)` | `POST /api/bff/v1/dating/likes` | `Idempotency-Key` header; opens `MutualMatchDialog` strictly when `res.isMutualMatch === true` |
| Filter preferences | `api.updatePreferences({ minAge, maxAge, allowedProgrammes, showInDiscovery })` | `PUT /api/bff/v1/profiles/me/preferences` | Reciprocal age (18+) & 4 approved BS tracks only; backend remains sole matching authority |
| Resume visibility | `api.publishProfile(...)` + `api.updatePreferences({ showInDiscovery: true })` | `POST /api/bff/v1/profiles/me/publish` | Explicit consent flag kept; unlocks `paused` discovery state |
| Received queue | `api.getReceivedLikes({ cursor?, limit })` | `GET /api/bff/v1/dating/likes/received` | Unblurred incoming queue, `totalActiveCount`, keyset `nextCursor` |
| Received detail | `api.getReceivedLikeDetail(likeId)` | `GET /api/bff/v1/dating/likes/received/:id` | Live check when inspecting received profile; handles `404`/`403`/`409` |
| Like Back | `api.likeBackReceived(likeId, key)` | `POST /api/bff/v1/dating/likes/received/:id/like-back` | `Idempotency-Key`; invalidates `likes:`, `matches:`, `chats:`, `discover:`; server-confirmed mutual match |
| Pass incoming | `api.passReceivedLike(likeId, key)` | `POST /api/bff/v1/dating/likes/received/:id/pass` | `Idempotency-Key`; quiet private dismissal without sender notification |
| Sent queue | `api.getSentLikes({ cursor?, limit, includeWithdrawn })` | `GET /api/bff/v1/dating/likes/sent` | Returns `pending`, `withdrawn`, and `unavailable` rows without confidential status leaks |
| Withdraw Like | `api.withdrawLike(likeId, key)` | `POST /api/bff/v1/dating/likes/:id/withdraw` | Available only when `canWithdraw === true`; `409`/`404` triggers sent list refresh |
| Block & Report | `api.blockCandidate`, `api.reportCandidate` | `POST /api/bff/v1/safety/block`, `.../report` | Immediate bilateral hide/removal + confidential Trust & Safety reporting |

## 2. Cursor, Reciprocal Matching & Privacy Guarantees

- **Cursor Integrity**: Keyset cursor batches merge cleanly through `mergeFeedBatch` and `mergePaginatedByLikeId` without duplicates. `400` invalid-cursor errors reset pagination and re-fetch page 1 cleanly rather than looping infinitely.
- **Session Expiry (`401`)**: Expanded `401 -> router.push('/login')` handling across both `/discover` and `/likes` mutations and list fetches so expired sessions cleanly re-authenticate without masquerading as empty feeds.
- **Privacy Invariants**: Client components render only permitted public fields (`displayName`, optional `age` if `ageVisible`, `programmeFamily`, `currentTerm`, coarse `city`/`state`, `intention`, `bio`, `photos`, `interests`, `promptAnswers`). Zero DOB, roll number, email, private filter bounds, or confidential block/moderation flags leak onto public cards or sent-unavailable rows.
- **Server Authority**: Applying preferences updates backend preferences via `api.updatePreferences` and reloads server-filtered results; the frontend never computes cross-user eligibility locally.

## 3. Unverified Live Backend Behaviour

Live database persistence (actual PostgreSQL row writes, real multi-account reciprocal matching, R2 signed photo expiry headers, and server-side rate-limit counters) was **not** executed against the live API/DB during this UI migration pass. All endpoint calls and error paths were verified structurally against [api.ts](file:///i:/saymyname/apps/web/lib/api.ts), unit tests, and browser-only Playwright `page.route` interception. No backend defects requiring separate API changes were observed.
