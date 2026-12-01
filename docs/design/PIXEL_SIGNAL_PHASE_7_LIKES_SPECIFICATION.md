# Pixel Signal Phase 7 — Likes Specification

> **THE INTERVAL: PIXEL SIGNAL** — Production `/likes` Migration Specification

## 1. Structure & Navigation

Likes (`apps/web/app/(app)/likes/page.tsx`) manages private incoming and pending outgoing interest inside a single-column `max-w-[920px]` Pixel Signal workspace (removing the redundant pre-migration second sidebar and header link buttons).

- **Header**: `<PageHeader theme="pixel-signal" accent="rose" title="Likes" contextLabel="Private mutual consent" />` with concise single-sentence explanation.
- **Tabs**: Accessible `<Tabs theme="pixel-signal" idPrefix="likes" ariaLabel="Likes views" />` supporting `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard switching, `aria-selected`, `aria-controls`, and URL `?tab=sent` restoration:
  1. `Received Likes`
  2. `Sent Likes`

## 2. Counts Policy

Per Phase 7 quiet-signal requirements:
- Tab badges display `receivedTotalActive` or `sentTotalActive` **only when `> 0`** so zero counts are never echoed across tabs, headings, and empty states simultaneously.
- Counts strictly reflect backend-returned `totalActiveCount`; zero fake unread numbers or popularity rankings exist.

## 3. Received Likes (`ReceivedLikeRow`)

Implemented in [ReceivedLikeRow.tsx](file:///i:/saymyname/apps/web/components/likes/ReceivedLikeRow.tsx):
- Verified incoming members render **clearly and unblurred** using `<StructuredListRow theme="pixel-signal" />`.
- **Identity**: Clickable portrait thumbnail (`80×96px`), display name + safe age (`formatCandidateHeading`), inline `Verified` shield indicator, received relative date (`Today`, `Yesterday`, etc.), BS programme, level, coarse location, optional shared interest count, and 2-line bio or prompt snippet.
- **Decision Actions**:
  - `Pass` (`variant="secondary"`, `XIcon`) → calls `api.passReceivedLike(likeId, key)`, removes row privately without notifying sender.
  - `Like Back` (`variant="warm"`, `HeartIcon` with `#EB37A8` rose highlight) → calls `api.likeBackReceived(likeId, key)`, invalidates `likes:` / `matches:` / `chats:` / `discover:` caches, and opens `<MutualMatchDialog theme="pixel-signal" />` when `res.isMutualMatch === true`.
  - Overflow `40×40px` menu (`MoreVerticalIcon`) → `View Profile` (`CandidateProfileModal` + live `api.getReceivedLikeDetail`), `Report` (`ReportCandidateDialog`), and `Block` (`BlockCandidateDialog`).
- **Edge Handling**: `404` / `409` removes stale/already-resolved items cleanly with a quiet notice; `401` redirects to `/login`; network or `429` errors preserve the row and surface an accessible `role="alert"` banner.

## 4. Sent Likes (`SentLikeRow`)

Implemented in [SentLikeRow.tsx](file:///i:/saymyname/apps/web/components/likes/SentLikeRow.tsx):
- Displays permitted recipient details, status `<Badge theme="pixel-signal">` via `getSentLikeStatusMeta`, and sent date.
- **States**:
  - `pending`: Shows `Awaiting response` badge, `View Profile` button, and `Withdraw Like` trigger.
  - `withdrawn`: Muted surface, `Withdrawn` badge, and `Withdraw Like` hidden (`canWithdraw === false`).
  - `unavailable`: Displays `"Member unavailable"` and `"Profile unavailable"` badge without leaking confidential block/moderation/suspension reasons; hides `View Profile` and keeps withdrawal available only if `canWithdraw === true`.
- **Withdrawal Confirmation**: Opens accessible `<Dialog theme="pixel-signal">` (`Keep Like` / `Withdraw Like`) confirming quiet retraction with zero peer notification before calling `api.withdrawLike(likeId, key)` and updating state immutably via `markSentLikeWithdrawn`.

## 5. Pagination & Empty States

- **Cursor Pagination**: Both Received and Sent tabs support `"Load More Received Likes"` / `"Load More Sent Likes"` via `mergePaginatedByLikeId` and auto-recover from `CURSOR` errors by reloading page 1.
- **Empty & Error Differentiation**:
  - Network/5xx load failure renders `EmptyState theme="pixel-signal"` with `Retry` (never mislabeled as an empty queue).
  - `paused` renders `IntervalEmptyComposition variant="paused"` with `Resume Discovery`.
  - Empty Received renders `"No incoming likes yet."` with `PixelEmptyStateStudy` preset `no-incoming-likes`.
  - Empty Sent renders `"No pending likes."` with `PixelEmptyStateStudy` preset `no-sent-likes`.
  - Both empty states provide one focused action (`Browse Discover`) and zero anxious urgency copy.

## 6. Responsive & Accessibility Behaviour

- Verified across all 12 viewports (`1920×1080` down to `360×800`) with zero horizontal overflow and zero clipped buttons/inputs.
- Mobile rows stack actions cleanly below identity details, keep bottom padding `pb-28` above `BottomNav`, and enforce `Escape` close + focus return on all overflow menus and modals.
