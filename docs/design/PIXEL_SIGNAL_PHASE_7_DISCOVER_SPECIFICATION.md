# Pixel Signal Phase 7 — Discover Specification

> **THE INTERVAL: PIXEL SIGNAL** — Production `/discover` Migration Specification

## 1. Philosophy & Page Hierarchy

Discover (`apps/web/app/(app)/discover/page.tsx`) centers the person rather than metrics or filter badges. Unnecessary clutter from the pre-migration view (duplicate "Discovery session" sidebar card, repeated age/track pills, `→` CTA arrows, and boxed interest tags) has been removed.

Page vertical hierarchy:
1. **Header + Filters Toggle**: Calm title (`Discover`), concise subtitle (`Verified IIT Madras BS peers · One profile at a time`), and single `Filters` button.
2. **Collapsible Private Filters** (`DiscoverFilterDrawer`): Hidden by default; expands on demand to adjust strictly supported reciprocal criteria.
3. **Candidate Surface** (`DiscoverCard`): Centered `max-w-[980px]` container prioritizing portrait, identity, bio, conversation prompt, interests, and Pass / Like decisions.
4. **Loading, Paused, Incomplete, Exhausted, and Error States**: Distinct calm compositions cleanly separating API failures from empty queues.

## 2. Profile Hierarchy & Permitted Public Fields

Implemented in [DiscoverCard.tsx](file:///i:/saymyname/apps/web/components/discover/DiscoverCard.tsx) and [CandidateProfileModal.tsx](file:///i:/saymyname/apps/web/components/discover/CandidateProfileModal.tsx):

- **Left Column (`md:col-span-5`)**: Natural portrait image (`object-cover`) backed by signed BFF media URLs (`photoUrl`). Supports multi-photo segmented top indicators, keyboard `ArrowLeft`/`ArrowRight` navigation, `44×44px` previous/next buttons, and clean monogram fallback (`getInitials`) when URLs are unavailable or fail to load. Zero decorative pixel fragments or synthetic tags inside portraits.
- **Right Column (`md:col-span-7`)**:
  - **Identity Header**: `formatCandidateHeading(displayName, age)` (never renders `null` or exact DOB; shows `Age private` when `ageVisible === false`) + `MoreVerticalIcon` safety menu (`View Profile`, `Report`, `Block`).
  - **Inline Metadata**: Verified shield indicator (`#77C5A1`) · BS programme name (`formatProgrammeLabel`) · Study level (`currentTerm`), followed quietly by coarse location (`City, State`) and dating intention.
  - **Biography**: Readable wrapping typography (`#B6C3D6`, `leading-[1.65]`).
  - **Conversation Prompt**: Highlighted primary prompt in `#070B16/85` bordered bed (`#2B4266`) with `#6BB5FF` question and `#F1F5FB` answer.
  - **Interests**: Clean middle-dot (`·`) typography list highlighting shared interests subtly rather than dense pill borders.

**Strict Privacy Exclusions:** Never displays exact DOB, student roll number, institutional email, internal reviewer notes, or private matching filters.

## 3. Inline Reciprocal Filters (`DiscoverFilterDrawer`)

[DiscoverFilterDrawer.tsx](file:///i:/saymyname/apps/web/components/discover/DiscoverFilterDrawer.tsx) edits strictly backend-supported `preferences` fields via `api.updatePreferences`:
- `minAge` (minimum `18`, enforced via client + server checks with `noValidate` accessible `role="alert"` feedback).
- `maxAge` (must satisfy `maxAge >= minAge`).
- `allowedProgrammes` (exclusively the 4 approved IIT Madras non-campus BS programme families; keeps at least 1 selected).
- Supports **Apply Filters** (invalidates `discover:feed` query cache and fetches fresh feed), **Cancel** (reverts draft values), and **Reset to all** (`18–35`, all 4 programmes).

## 4. Pass, Like & Mutual Match Actions

- **Pass**: Secondary slate button (`theme="pixel-signal" variant="secondary"`, `XIcon`). Quiet private removal without shaming visuals.
- **Like**: Accessible cobalt primary foundation with rare electric rose signal (`theme="pixel-signal" variant="warm"`, `#1263CC` fill + `#EB37A8` heart icon & border cue). Never relies on color alone.
- **Idempotency & Retries**: Stable per-candidate `Idempotency-Key` retained across transient errors; action buttons lock (`disabled={Boolean(activeAction)}`, `isLoading`) while submitting; candidate stays queued on failure with an inline retry banner.
- **Mutual Match**: Opens `<MutualMatchDialog theme="pixel-signal" />` strictly upon server-confirmed `isMutualMatch: true`.

## 5. Keyset Cursor Pagination

Preserves `api.getDiscoverFeed({ cursor, limit: 10 })`:
- Prefetches next batch automatically when `queue.length <= 2 && hasMore && nextCursor`.
- Deduplicates via `mergeFeedBatch`.
- Recovers from stale `400` cursor errors by resetting cursor and fetching fresh initial feed; redirects to `/login` on `401`.

## 6. Empty, Paused, Incomplete & Failure States

| Condition | UI State | Primary Action |
|---|---|---|
| Initial loading | `PixelLoadingIdentity` + split `Skeleton` | — |
| Network / 5xx error | `EmptyState` (`Could not load discovery`) | `Retry` |
| `401` Session expired | Redirect `/login` | — |
| `viewerState === 'paused'` | `IntervalEmptyComposition variant="paused"` | `Resume Discovery` |
| `viewerState === 'profile_incomplete'` | `EmptyState` (`Complete your profile before browsing`) | `Open Profile` (`/profile`) |
| `isNarrowFilters && !currentCandidate` | `IntervalEmptyComposition variant="discover"` (`No profiles match your current filters.`) | `Adjust Filters` |
| Exhausted feed | `IntervalEmptyComposition variant="discover"` (`No more profiles right now.`) | `Adjust Filters` / `Refresh` |

## 7. Responsive & Accessibility Design

- **Desktop / Tablet (`md+`, `768px+`)**: Split 12-column candidate card (`5` portrait / `7` story) with integrated `Pass` and `Like` buttons inside the card footer.
- **Mobile (`< 768px`)**: Portrait-first single column; persistent `Pass` / `Like` dock anchored cleanly above `BottomNav` (`bottom-[calc(62px+env(safe-area-inset-bottom,0px))]`); outer container adds `pb-40` so scrolled interests are never occluded by the fixed dock.
- Verified across all 12 required viewports (`1920×1080` down to `360×800`) with zero horizontal overflow and zero clipped controls.
