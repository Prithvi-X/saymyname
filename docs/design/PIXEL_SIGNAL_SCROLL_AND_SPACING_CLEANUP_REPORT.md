# Pixel Signal Scroll & Spacing Cleanup Report

**Repository:** `I:\saymyname`  
**Branch:** `design/pixel-signal-foundation`  
**Audit Scope:** Full production web application (`apps/web`) across public, auth, error/fallback, and authenticated member routes (`9` responsive viewports: `1920x1080`, `1440x900`, `1280x800`, `1024x768`, `768x1024`, `430x932`, `390x844`, `390x540`, `360x800`).

---

## 1. Executive Summary

- Eliminated the systematic **1px document vertical overflow** (`docScrollHeight === innerHeight + 1`) caused by subtracting `64px`/`68px` instead of the actual `65px`/`69px` sticky `<Navbar>` height (including its `1px` `border-b`) on `/chats` across all 9 viewports and on short `/discover`, `/likes`, and `/matches` desktop/tablet states.
- Eliminated **competing nested vertical scrollboxes inside `Dialog` modals** (`CandidateProfileModal`, `SafetyDialogs`, `matches/page.tsx`, and `TogetherModals`), establishing `Dialog.tsx` (`flex-1 min-h-0 overflow-y-auto`) as the single modal vertical scroll owner.
- Removed **unnecessary horizontal scrollbar declarations** from `Tabs.tsx` (`inline-flex overflow-x-auto` -> wrapping flex tabs on `< sm`) and photo switcher bars (`CandidateProfileModal.tsx`, `matches/page.tsx`).
- Fixed the Matches workbench photo frame right-side void (`relative` -> `relative w-full`) and tightened oversized desktop `min-h` frames (`DiscoverCard.tsx`, `AuthSplitShell.tsx`, `/chats` loading skeleton).
- Preserved intentional scrolling (`ConversationListPane` conversation list, `ps-chats-message-stream` message list, `Dialog` overflowing body, and `Navbar` mobile drawer) as well as mobile `BottomNav`, `Discover` sticky dock, and `PublicFooter` flex-column placement (`gapAboveFooter === 0` across all `63` public-route viewport measurements).

---

## 2. Repository & Baseline Verification

- Baseline inspected at clean HEAD `57998f0a680237b5c1b0d332d720a7149567d424` on `design/pixel-signal-foundation`.
- Automated Playwright DOM audit executed against `next start` (production build) + live API (`127.0.0.1:4000`) using synthetic `qa_scroll_*` accounts (`157` baseline route/viewport/tab states captured; all synthetic test accounts cleaned up cleanly after each run).

---

## 3. Complete Scroll-Container Inventory

| Route / Scope | Component | Direction | CSS Cause | Purpose | Assessment | Expected Behaviour |
|---|---|---|---|---|---|---|
| Global (`html`/`body`) | `globals.css` / `SiteChromeGuard` | Vertical | Natural document flow (`min-h-[100dvh] flex flex-col`) | Primary page scroll | Keep (Clean) | One browser-level vertical scrollbar only when page exceeds viewport height |
| Public routes (`/`, `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`) | `SiteChromeGuard` + `PublicFooter` | Vertical | `.app-main-content { flex: 1 1 0% }` + `shrink-0` footer | Sticky bottom footer on short pages; natural scroll on long | Keep (Verified) | `0px` gap above footer (`63/63` checks passed) |
| `/chats` (locked workspace) | `apps/web/app/(app)/chats/page.tsx` | Document vertical (outer) | Previously `h-[calc(100dvh-64px)] md:h-[calc(100dvh-68px)]` ignored `1px` `Navbar` `border-b` | Accidental (`docH = vh + 1`) | Fixed | `h-[calc(100dvh-65px)] md:h-[calc(100dvh-69px)]` yields `docH === innerHeight` across all 9 viewports |
| `/chats` conversation rail | `components/chats/ConversationListPane.tsx` | Vertical (`overflow-y-auto`) | `flex-1 min-h-0 overflow-y-auto` inside locked flex column | Scroll many active matches | Keep (Intentional) | Scrolls independently only when match list exceeds pane height |
| `/chats` thread stream | `apps/web/app/(app)/chats/page.tsx` (`ps-chats-message-stream`) | Vertical (`overflow-y-auto`) | `flex-1 min-h-0 overflow-y-auto` between header & composer | Scroll conversation message history | Keep (Intentional) | Smooth independent thread scrolling with fixed composer & header |
| `/chats` composer textarea | `apps/web/app/(app)/chats/page.tsx` | Vertical (`max-h-[120px]`) | Bounded multi-line message composer growth | Multi-line draft expansion | Keep (Intentional) | Grows up to `120px`, then scrolls inside input |
| `/chats` loading skeleton | `apps/web/app/(app)/chats/page.tsx` | Document height | Previously `min-h-[580px]` overflowed `390x540` short viewports | Excessive fixed height | Fixed | Reduced to `min-h-[320px] md:min-h-[440px]` |
| `/discover`, `/likes`, `/matches` page shells | Page root containers | Document vertical (`vh + 1`) | Redundant `min-h-[calc(100vh-68px)]` inside `.app-main-content` | Accidental `1px` scroll on short desktop | Fixed | Replaced with `flex-1` so `.app-main-content` fills exact viewport space |
| All modal overlays | `components/ui/Dialog.tsx` | Vertical (`overflow-y-auto`) | `max-h-[90dvh] flex flex-col` + `flex-1 min-h-0 overflow-y-auto` body | Scroll tall modals cleanly | Keep (Intentional) | Single scroll container inside `Dialog` |
| `/discover` & `/likes` profile inspection | `components/discover/CandidateProfileModal.tsx` | Vertical + Horizontal | Nested `max-h-[65vh] overflow-y-auto` inside `Dialog`; `overflow-x-auto` photo tabs | Accidental nested + horizontal scroll | Fixed | Removed inner `max-h-[65vh] overflow-y-auto`; photo buttons use `flex-wrap` |
| `/discover` & `/likes` safety report | `components/discover/SafetyDialogs.tsx` | Vertical | Nested `max-h-[70vh] overflow-y-auto` inside `Dialog` `<form>` | Accidental nested scroll | Fixed | Removed inner `max-h-[70vh] overflow-y-auto` |
| `/matches` profile & report modals | `apps/web/app/(app)/matches/page.tsx` | Vertical + Horizontal | `max-h-[70vh] overflow-y-auto`, `max-h-48 overflow-y-auto`, `overflow-x-auto` | Accidental nested + horizontal scroll | Fixed | Removed inner `max-h` scroll wrappers; photo controls use `flex-wrap` |
| `/chats` Together modals | `components/TogetherModals.tsx` | Vertical | `max-h-[260px] overflow-y-auto`, `max-h-[180px] overflow-y-auto` inside `Dialog` | Cramped nested modal scrollboxes | Fixed | Removed fixed inner list scrollboxes; `Dialog` owns single modal scroll |
| `/likes` & `/profile` tab bars | `components/ui/Tabs.tsx` | Horizontal (`overflow-x-auto`) | Non-wrapping `inline-flex overflow-x-auto` | Accidental horizontal scroll | Fixed | Always `flex flex-wrap sm:inline-flex sm:flex-nowrap` without `overflow-x-auto` |
| Mobile public menu drawer | `components/Navbar.tsx` | Vertical (`overflow-y-auto`) | `max-h-[calc(100dvh-64px)]` ignored `1px` border | Small viewport drawer scroll | Fixed | Updated to `max-h-[calc(100dvh-65px)] overflow-y-auto` |

---

## 4. Accidental Nested Scroll Fixes

Removed redundant inner `max-h-* overflow-y-auto` containers that competed directly with `Dialog.tsx` (`flex-1 min-h-0 overflow-y-auto`):
1. `apps/web/components/discover/CandidateProfileModal.tsx`: removed `max-h-[65vh] overflow-y-auto pr-1`.
2. `apps/web/components/discover/SafetyDialogs.tsx`: removed `max-h-[70vh] overflow-y-auto pr-1`.
3. `apps/web/app/(app)/matches/page.tsx`: removed `max-h-[70vh] overflow-y-auto pr-1` (`match-profile-modal`) and `max-h-48 overflow-y-auto pr-1` (report radio group).
4. `apps/web/components/TogetherModals.tsx`: removed `max-h-[260px] overflow-y-auto` (Virtual Date proposals list) and both `max-h-[180px] overflow-y-auto` containers (Milestones and Shared Journal lists).

Post-fix Playwright DOM audit confirmed **`0` nested overflowing containers** across all 157 captured checks.

---

## 5. Intentional Scrollable Regions Retained

- `ps-chats-message-stream` (`apps/web/app/(app)/chats/page.tsx`) — active vertical chat message stream (`overflow-y-auto`) between sticky partner thread header and fixed bottom composer.
- `ConversationListPane` (`apps/web/components/chats/ConversationListPane.tsx`) — active vertical inbox list inside desktop `/chats` split-pane layout (`flex-1 min-h-0 overflow-y-auto`).
- `Dialog` body (`apps/web/components/ui/Dialog.tsx`) — single `flex-1 min-h-0 overflow-y-auto` modal scroll area bounded to `max-h-[90dvh]`.
- `Navbar` mobile drawer (`apps/web/components/Navbar.tsx`) — `max-h-[calc(100dvh-65px)] overflow-y-auto` for short mobile viewports (`390x540`).
- Bounded message & bio `<textarea>` inputs (`chats/page.tsx`, `profile/page.tsx`).

---

## 6. Horizontal Overflow Audit

- Baseline & after Playwright measurements verified **`0` horizontal overflow routes** (`docEl.scrollWidth > window.innerWidth + 1`) across all 9 viewports (`1920x1080` down to `360x800`), including long unwrapped URLs inside Chats bubbles (`after/member-chats-1440x900.png` & `after/member-chats-390x844.png`).
- Proactive `overflow-x-auto` declarations on `Tabs.tsx` (`Likes` / `Profile` tabs) and candidate photo strip buttons (`CandidateProfileModal.tsx`, `matches/page.tsx`) were replaced with clean `flex-wrap` layout.

---

## 7. Excessive Height, Empty Space & Layout Spacing Fixes

- **Matches Workbench Portrait Frame (`apps/web/app/(app)/matches/page.tsx`):** Added missing `w-full` on the `aspect-[4/3.2] max-h-[360px]` portrait box, eliminating the right-side dark `#070B16` dead void visible in desktop baseline captures.
- **Discover Card Portrait Min-Height (`apps/web/components/discover/DiscoverCard.tsx`):** Tightened `md:min-h-[460px]` -> `md:min-h-[380px]`, reducing vertical whitespace on concise peer bios while keeping portrait aspect framing balanced.
- **Auth Split Hero Panel (`apps/web/components/auth/AuthSplitShell.tsx`):** Tightened `min-h-[520px]` -> `lg:min-h-[440px]` and outer container padding `py-6 sm:py-10 lg:py-14` -> `py-6 sm:py-8 lg:py-10`, fitting `/login` inside `1280x800` without vertical scroll (`803px` -> `800px`) and trimming excess bottom space on `/forgot-password`.
- **Discover & Likes Mobile Tail Padding:** Tightened `pb-28` -> `pb-24` (`96px`, maintaining comfortable clearance above the `62px` mobile `BottomNav`) when the sticky Discover action dock is absent.

---

## 8. Before vs After Height & Scroll Metrics

| Route | Viewport | Baseline `docH` | After `docH` | Result |
|---|---|---:|---:|---|
| `/chats` | `1920x1080` | `1081` | `1080` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/chats` | `1440x900` | `901` | `900` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/chats` | `1280x800` | `801` | `800` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/chats` | `1024x768` | `769` | `768` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/chats` | `768x1024` | `1025` | `1024` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/chats` | `430x932` | `933` | `932` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/chats` | `390x844` | `845` | `844` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/chats` | `390x540` | `541` | `540` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/chats` | `360x800` | `801` | `800` | Exact viewport lock (`-1px`, outer scrollbar removed) |
| `/discover` | `1440x900` | `901` | `900` | Exact viewport fit (`-1px`, zero spurious desktop scroll) |
| `/likes` | `1440x900` | `901` | `900` | Exact viewport fit (`-1px`, zero spurious desktop scroll) |
| `/likes` | `390x540` | `647` | `631` | Reduced excess mobile tail padding (`-16px`) |
| `/login` | `1280x800` | `803` | `800` | Fits in single laptop fold (`-3px`) |
| `/login` | `1024x768` | `803` | `771` | Reduced vertical overflow (`-32px`) |

---

## 9. Responsive Verification Across All 9 Viewports

- Verified across `1920x1080`, `1440x900`, `1280x800`, `1024x768`, `768x1024`, `430x932`, `390x844`, `390x540`, and `360x800` (`157` DOM measurements in `docs/design/pixel-signal/scroll-cleanup/scroll-audit/after-scroll-audit.json`):
  - `horizontalOverflow`: `0 / 157`
  - `nestedOverflowingCount > 0`: `0 / 157`
  - Public routes `gapAboveFooter === 0`: `63 / 63`

---

## 10. Visual Inspection Summary

- Inspected baseline and after captures under `docs/design/pixel-signal/scroll-cleanup/baseline/` and `docs/design/pixel-signal/scroll-cleanup/after/`:
  - `member-matches-1440x900.png`: confirmed Matches workbench portrait box now fills full panel width cleanly with balanced card proportions.
  - `member-discover-1440x900.png` & `member-discover-390x844.png`: confirmed crisp card framing and sticky mobile action dock above `BottomNav` without clipping.
  - `member-chats-1440x900.png`, `member-chats-390x540.png`, `member-chats-thread-390x844.png`: confirmed pixel-exact split-pane height lock with fixed composer and thread header.
  - `home-1440-bottom.png`, `home-390-bottom.png`, `eligibility-1440-top.png`, `privacy-1440-bottom.png`: confirmed natural page scroll and sticky legal TOC without footer overlap or gaps.

---

## 11. Interactive Flow Preservation

- Preserved `Discover` Pass/Like/Filter/Safety/Full-Profile interactions, `Likes` tabs & mutual confirmation, `Matches` selection/unmatch/block/report & `Chat` handoff, `Chats` split panes/composer/voice controls/`Together` modals, and `Profile` 6-tab navigation + sticky preview/scope rails.
- Backend APIs, DTOs, PostgreSQL schemas, and privacy/consent gates remain completely untouched.

---

## 12. Automated Tests & Build Verification

- `@saymyname/design-tokens` typecheck (`npm --prefix packages/design-tokens run typecheck`): **PASS**
- `@saymyname/design-tokens` build (`npm --prefix packages/design-tokens run build`): **PASS**
- `@saymyname/web` typecheck (`npm --prefix apps/web run typecheck`): **PASS**
- Full Web unit test suite (`Set-Location apps/web; node --test test/*.test.ts`): **PASS (`90/90` tests across all suites, including new `apps/web/test/pixel-signal-scroll-cleanup.test.ts`, `0` skipped)**
- Clean Next.js production build (`npm --prefix apps/web run build`): **PASS (33/33 routes generated cleanly)**

---

## 13. Changed Files List

- `apps/web/components/Navbar.tsx`
- `apps/web/components/ui/Tabs.tsx`
- `apps/web/components/auth/AuthSplitShell.tsx`
- `apps/web/components/discover/DiscoverCard.tsx`
- `apps/web/components/discover/CandidateProfileModal.tsx`
- `apps/web/components/discover/SafetyDialogs.tsx`
- `apps/web/components/TogetherModals.tsx`
- `apps/web/app/(app)/discover/page.tsx`
- `apps/web/app/(app)/likes/page.tsx`
- `apps/web/app/(app)/matches/page.tsx`
- `apps/web/app/(app)/chats/page.tsx`
- `apps/web/test/pixel-signal-scroll-cleanup.test.ts`
- `docs/design/pixel-signal/scroll-cleanup/` (baseline/after PNGs & JSON DOM audit data)
- `docs/design/PIXEL_SIGNAL_SCROLL_AND_SPACING_CLEANUP_REPORT.md`

---

## 14. Residual Issues & Trade-Offs

- None for production routes. Note that `components/pixel-signal/prototypes/*` (non-production `/__dev/pixel-signal/*` dev-only routes, gated out of production) were left untouched as they are excluded from production shipping builds.

---

## 15. Git State Confirmation

- Current branch remains `design/pixel-signal-foundation`; no commits, pushes, merges, or deployments were performed, preserving local review state cleanly.

---

## 16. Verdict

- **PASS — PRODUCTION LAYOUT READY (UNCOMMITTED LOCAL WORKSPACE)**
