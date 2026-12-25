# SayMyName Mobile Performance Report (`MOBILE_PERFORMANCE_REPORT.md`)

**Target:** `apps/mobile` (Expo SDK `58.1.5`, React Native `0.88.2`, React `19.3.0`, Hermes, `newArchEnabled: true`)  
**Verification Date:** 2026-12-26  
**Environment Constraint:** No physical Android device or emulator (`adb`) is attached in this workspace. All live FPS, cold/warm startup latency, and RAM measurements are honestly marked **NOT RUN** rather than fabricated.

---

## 1. Optimizations Implemented

### Phase 1
| Area | File | Before | After |
|---|---|---|---|
| **SecureStore IPC** | `apps/mobile/src/lib/secure-storage.ts` | Every `apiRequest()` crossed the native bridge to read Android Keystore (`SecureStore.getItemAsync`). | In-memory token cache (`cachedAccessToken` / `cachedRefreshToken`) synced on `saveSessionTokens` and cleared on `clearSessionTokens`. SecureStore remains the encrypted persistent store. |
| **Network Deduplication** | `apps/mobile/src/lib/api-client.ts` | Simultaneous identical `GET` requests fired separate HTTP calls. | Added `inFlightGets` deduplication map coalescing concurrent identical `GET` requests into a single network round-trip. |
| **Badge Polling & Context** | `apps/mobile/src/lib/badges-context.tsx` | Polled every `15s` with unmemoized context object `{ likesCount, unreadChatsCount, refreshBadges }`, re-rendering `TabsLayout` on every tick. | Memoized context value with `useMemo` and relaxed background poll interval to `30s` (focus & mutation refreshes remain immediate). |
| **Chat Thread Rendering & Scroll** | `apps/mobile/app/(tabs)/chats/[conversationId].tsx` | Inline `renderItem` re-rendered every bubble on every keystroke; `onContentSizeChange` unconditionally forced `scrollToEnd`; default `FlatList` windowing (`windowSize=21`). | Extracted `React.memo(TimelineRow)`; added `isNearBottomRef` tracking via `onScroll` so reading history is never interrupted; tuned `initialNumToRender=16`, `maxToRenderPerBatch=12`, `windowSize=9`, `removeClippedSubviews={Platform.OS === 'android'}`. |
| **Chats List Virtualization** | `apps/mobile/app/(tabs)/chats/index.tsx` | Default `FlatList` windowing and no `recyclingKey` on `expo-image` avatars. | Added `recyclingKey={item.conversationId}` on `expo-image` and tuned `initialNumToRender=12`, `maxToRenderPerBatch=10`, `windowSize=7`, `removeClippedSubviews={Platform.OS === 'android'}`. |
| **Likes Grid Virtualization** | `apps/mobile/app/(tabs)/likes.tsx` | Default 2-column `FlatList` windowing. | Tuned `initialNumToRender=8`, `maxToRenderPerBatch=8`, `windowSize=7`, `removeClippedSubviews={Platform.OS === 'android'}`. |

### Phase 2
| Area | File | Before | After |
|---|---|---|---|
| **Chat Memo Stability & Timer Cleanup** | `apps/mobile/app/(tabs)/chats/[conversationId].tsx` | Inline `onRetry` and `renderItem` defeated `React.memo(TimelineRow)` on every keystroke; Android keyboard scroll timer lacked unmount cleanup. | Added `sendTextRef`-backed stable `handleRetryMessage`, memoized `renderTimelineItem` via `useCallback`, and cleared keyboard scroll timeout on unmount. |
| **Discover Prefetch Dedupe & Timer Cleanup** | `apps/mobile/app/(tabs)/discover.tsx` | Re-called `Image.prefetch` for overlapping cards on every swipe; double-tap `160ms` timeout had no unmount cleanup. | Added bounded `prefetchedUrlsRef` (`Set`, resets above 120 URLs) with explicit `'memory-disk'` policy and cleared `doubleTapTimerRef` on unmount. |
| **Image Caching & Component Memo** | `apps/mobile/src/components/ui/PortraitFrame.tsx`, `apps/mobile/app/(tabs)/chats/index.tsx` | `PortraitFrame` unmemoized; Matches rail `<Image>` lacked `recyclingKey` and explicit `cachePolicy`. | Wrapped `PortraitFrame` in `React.memo`; added `recyclingKey={m.matchId}` and `cachePolicy="memory-disk"` on `chats/index.tsx` avatars. |

---

## 2. Already Healthy (Confirmed, No Unnecessary Changes)
- **`discover.tsx` Swipe Gestures:** `Animated.spring` and `Animated.timing` already run on the native driver (`useNativeDriver: true`). Next 3 candidates' first 2 photos are prefetched via `expo-image`'s `Image.prefetch`.
- **Root Layout (`app/_layout.tsx`):** `newArchEnabled: true` enabled; `useFonts` has a `2500ms` timeout safeguard.

---

## 3. Verification Status

| Check | Result | Notes |
|---|---|---|
| Mobile TypeScript (`npm run --workspace=@saymyname/mobile typecheck`) | **PASS** | Run after all edits (see final tool output). |
| Cold / Warm Startup Time (Release APK) | **NOT RUN** | Requires physical Android device or emulator (`adb`). |
| Scroll FPS / Dropped Frames / Hermes Profile | **NOT RUN** | Requires Android release build + React Native DevTools / Android Studio Profiler. |
| Extended Memory / Leak Profile | **NOT RUN** | Requires Android device with prolonged session profiling. |

---

## 4. Phase 3 & 4 Independent Code Review, Automated Regression Tests & Build Status

### Code Review Finding & Fix (Phase 3)
- **Session-Generation Guard & Identity-Checked Cleanup** (`apps/mobile/src/lib/api-client.ts`, `apps/mobile/src/lib/auth-context.tsx`):
  - **Issue:** Clearing `inFlightGets` alone did not prevent a stale in-flight `GET` from Account A from either (a) resolving Account A's payload after Account B logged in, or (b) calling `inFlightGets.delete(dedupeKey)` in its `.finally()` and deleting Account B's active entry. `inFlightRefresh` also remained cached for 3s across logout.
  - **Fix:** Added a monotonic `sessionGeneration` counter keyed into `dedupeKey`, checked `requestGeneration !== sessionGeneration` before/after token refresh and before returning auth responses (rejects stale requests with `ApiError(..., 'SESSION_CHANGED')`), made `.finally()` delete only if `inFlightGets.get(dedupeKey) === promise`, and cleared `inFlightRefresh` inside `clearInFlightGetRequests()`.
  - **Other Phase 1–2 Changes Reviewed (No Regressions Found):** `SecureStore` in-memory cache updates cleanly on save/clear; `TimelineRow` memoization + `handleRetryMessage`/`renderTimelineItem` callbacks are stable; `isNearBottomRef` scroll guard works cleanly; `doubleTapTimerRef` and Android keyboard scroll timer clean up on unmount; `prefetchedUrlsRef` is bounded to 120 URLs with `'memory-disk'`.

### Automated Regression Suite (Phase 4)
- **Added:** `apps/mobile/test/api-client-isolation.test.mjs` (zero new dependencies; uses Node built-in `node:test` + existing `typescript` compiler) and wired `"test"` script in `apps/mobile/package.json`.
- **Result (`npm run --workspace=@saymyname/mobile test`):** **5/5 PASS** (`0` fail, `0` skipped):
  1. `SecureStore` caches tokens in memory and clears on logout (`0` redundant Keystore reads).
  2. Deduplicates concurrent identical `GET` requests (`1` fetch) and does not poison cache on `500` failure.
  3. Isolates Account A pending `GET` from Account B after switch (`SESSION_CHANGED`) and prevents stale cleanup from evicting Account B's in-flight entry.
  4. Normal `403 Forbidden` does not expire session or clear tokens.
  5. `401` triggers single-flight refresh and retries with rotated token.
- **Budgets Document:** Created `MOBILE_PERFORMANCE_BUDGETS.md` with initial code-level verified budgets and pending hardware baselines.
- **CI Workflows:** No `.github/workflows/` directory currently exists at repo root (`Test-Path i:\saymyname\.github` = `False`). Add `npm run --workspace=@saymyname/mobile test` and `npm run --workspace=@saymyname/mobile typecheck` when creating CI pipelines.

### Android Release Build & Device Benchmarking Status
- **Local Toolchain Check:**
  - `adb`, `emulator`, `java`, `gradle`: **Not installed**
  - `%LOCALAPPDATA%\Android\Sdk` & `apps/mobile/android`: **Not present**
  - `eas` CLI: **Installed** (`C:\Users\Prith\AppData\Roaming\npm\eas.ps1`)
- **Configured Release APK Profile (`apps/mobile/eas.json`):** `preview` profile builds an internal Android APK (`"buildType": "apk"`, `newArchEnabled: true` in `app.json`).
- **Live Device Benchmarks:** **NOT RUN** (no local Android SDK/emulator or attached device; did not trigger a remote EAS cloud build automatically to avoid unexpected build quota/spend).

---

## 5. Recommended Next-Step Follow-Ups (Backend + Profiling)
1. **Lightweight `/api/v1/badges` endpoint:** Replace `BadgesProvider` fetching full `/dating/likes/received` and `/messaging/conversations` payloads with a tiny `{ likesCount, unreadChatsCount }` endpoint to dramatically cut mobile bytes transferred.
2. **Release APK Profiling Pass:** Once an Android device is connected, run an EAS preview/production APK build and record cold start, scroll FPS on a 100+ message thread, and peak RSS during extended Discover browsing.
3. **Optional Thumbnail Variants:** Serve smaller thumbnail variants (e.g., `256px` / `480px`) for Chats/Likes avatars and `1080px` only on Discover/Profile detail sheets.
