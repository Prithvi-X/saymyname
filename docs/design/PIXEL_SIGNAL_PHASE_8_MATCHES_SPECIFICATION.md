# THE INTERVAL: PIXEL SIGNAL — Phase 8 Matches Specification

**Route:** `/matches` (`apps/web/app/(app)/matches/page.tsx`)  
**State Helper:** `apps/web/lib/matches-state.ts`  
**Status:** Migrated to Pixel Signal (`data-ui-theme="pixel-signal"`)  

---

## 1. Visual Architecture & Spatial Restraint
- **Canvas:** Void `#070B16`, list cards and sticky detail workbench in Coal `#0D172A`, portrait wells in Void `#070B16`, subtle borders `#2B4266` / `#48699B`, primary control borders `#6489C4`. Zero background pixel patterns behind candidate portraits or biographies.
- **Header:** `<PageHeader theme="pixel-signal" accent="blue" />` showing bilateral match count (`Bilateral connections · N active`) plus `<Link href="/likes">` (`Secondary`) and `<Link href="/discover">` (`Primary Cobalt #1263CC`).
- **Two-Column Workbench (`>=1024px`):**
  - Left 5 columns: Optional search input (`matches.length >= 4`, filtering displayName, programme, city) + `<StructuredListRow theme="pixel-signal">` rows displaying `64×80px` rectangular portrait/initials, `formatCandidateHeading`, relative match/message date, `formatProgrammeLabel` + coarse location, last-message snippet, and primary Cobalt `Chat` button (`buildChatHrefForMatch`).
  - Right 7 columns (`sticky top-[84px]`): Selected match portrait carousel (`Photo N` tabs), Verified + Programme + Term + Coarse Location `<Badge theme="pixel-signal">`, primary `Open Conversation` CTA, secondary `Unmatch`, separated `Report` and `Block` ghost controls, bio, prompt answers, and shared interests (`#6BB5FF` pixel cue dot).
- **Tablet & Mobile (`<1024px`):** Single-column match list where `Profile`, `Unmatch`, and `Chat` buttons wrap cleanly inside each `StructuredListRow`; `Profile` opens the responsive inspection `<Dialog theme="pixel-signal">` modal.

## 2. Preserved Product & Safety Invariants
- **Strict Separation of Unmatch, Block, and Report:**
  - `Unmatch` (`api.unmatch(matchId, reason, idempotencyKey)`) closes the match and private conversation without blocking or reporting.
  - `Block` (`api.blockCandidate(profileId, reason)`) permanently disables visibility and messaging in both directions.
  - `Report` (`api.reportCandidate`) sends confidential Trust & Safety reports with an explicit opt-in checkbox (`Also block immediately`), leaving connection state unchanged unless checked.
- **Live Sync & Eviction (`verifyAndSelectMatch`):** Calling `api.getMatchDetail(match.id)` evicts ended/blocked/ineligible rows immediately on `403`/`404`, updating `matches:list`, `chats:`, and `discover:` caches and surfacing the appropriate `IntervalEmptyComposition` (`just_ended`, `unavailable`, or `initial`).
