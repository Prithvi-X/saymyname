# SayMyName Mobile Performance Audit (`MOBILE_PERFORMANCE_AUDIT.md`)

**Scope:** `apps/mobile` (Expo SDK `58.1.5`, React Native `0.88.2`, React `19.3.0`, TypeScript, Expo Router, `newArchEnabled: true`)  
**Status:** Phase 1 Audit Complete — Top bottlenecks identified & targeted optimizations applied  
**Note:** No physical Android device / ADB emulator is attached in this environment, so live FPS/memory profiler numbers are marked **NOT RUN** in `MOBILE_PERFORMANCE_REPORT.md` and replaced with static, structural, TypeScript, and Expo bundle measurements.

---

## Top 5 High-Impact Bottlenecks

### 1. Conversation Screen Keystroke Re-renders & Forced `scrollToEnd`
- **Affected Component:** `apps/mobile/app/(tabs)/chats/[conversationId].tsx`
- **Root Cause:**
  - `draft` state lives in `ConversationScreen`, and `FlatList` uses an inline `renderItem` callback without `React.memo`. Every keystroke re-renders every visible message bubble, call chip, and `VoiceNoteBubble`.
  - `onContentSizeChange` unconditionally called `listRef.current?.scrollToEnd({ animated: false })`, jumping the user to the bottom even when reading older messages or during keyboard/media layout changes.
  - `FlatList` lacked virtualization window tuning (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`, `removeClippedSubviews`).
- **Performance Impact:** High — typing lag and scroll-jump bugs on long threads, especially on budget Android devices.
- **Proposed Solution:** Extract memoized `TimelineRow` (`React.memo`), track `isNearBottomRef` via `onScroll` (only auto-scroll when near bottom or sending own message), and configure `FlatList` batching/windowing.
- **Priority:** **P0** | **Status:** **Implemented**

### 2. Redundant Android Keystore (`SecureStore`) IPC on Every API Call
- **Affected Component:** `apps/mobile/src/lib/secure-storage.ts`
- **Root Cause:** `apiRequest()` called `SecureStore.getItemAsync(ACCESS_TOKEN_KEY)` directly on every HTTP call, crossing the native bridge and hitting Android Keystore / EncryptedSharedPreferences every time.
- **Performance Impact:** High — adds unnecessary latency to every API request, polling tick, and screen transition.
- **Proposed Solution:** Add an in-memory cache (`cachedAccessToken` / `cachedRefreshToken`) synced on `saveSessionTokens` and invalidated on `clearSessionTokens`, keeping `SecureStore` as the encrypted persistent backing store.
- **Priority:** **P0** | **Status:** **Implemented**

### 3. Duplicate Concurrent GET Requests & Aggressive Multi-Timer Polling
- **Affected Components:** `apps/mobile/src/lib/api-client.ts`, `apps/mobile/src/lib/badges-context.tsx`
- **Root Cause:**
  - `BadgesProvider` polled full `/dating/likes/received` and `/messaging/conversations` payloads every `15s` **while** `likes.tsx` polled likes every `12s` and `chats/index.tsx` polled conversations every `10s`.
  - `apiRequest()` had no in-flight GET request deduplication, so overlapping calls fired duplicate HTTP requests.
  - `BadgesProvider` created a fresh context object `{ likesCount, unreadChatsCount, refreshBadges }` on every render without `useMemo`.
- **Performance Impact:** High — redundant network traffic, wasted battery/radio wakeups, and unnecessary `TabsLayout` re-renders.
- **Proposed Solution:** Add in-flight GET deduplication inside `api-client.ts`, memoize `BadgesProvider` value with `useMemo`, and relax background badge polling from `15s` to `30s`.
- **Priority:** **P1** | **Status:** **Implemented**

### 4. Unoptimized `FlatList` Virtualization & Missing `recyclingKey` on `Chats` / `Likes`
- **Affected Components:** `apps/mobile/app/(tabs)/chats/index.tsx`, `apps/mobile/app/(tabs)/likes.tsx`
- **Root Cause:** Inline `renderItem` functions, no `recyclingKey` on `expo-image` list avatars (risk of stale frame flashes when recycling rows on Android), and default `FlatList` windowing (`windowSize=21`).
- **Performance Impact:** Medium-High — elevated memory usage and scroll jank on image-heavy lists on low-RAM Android devices.
- **Proposed Solution:** Extract memoized `ConversationRow` with `recyclingKey`, and configure tuned `initialNumToRender`, `maxToRenderPerBatch`, `windowSize`, and `removeClippedSubviews={Platform.OS === 'android'}` on both lists.
- **Priority:** **P1** | **Status:** **Implemented**

### 5. Already Healthy Controls & Future Opportunities (Deferred / No Change Needed)
- **Discover Swipe Gestures (`discover.tsx`):** Confirmed all `Animated.spring` and `Animated.timing` transitions already run with `useNativeDriver: true`, and next 3 candidates' first 2 photos are prefetched via `Image.prefetch`.
- **Root Startup (`app/_layout.tsx`):** `useFonts` has a `2500ms` timeout safeguard and `expo-updates` / `newArchEnabled: true` are configured. Further cold-start gains (e.g., lazy-loading `expo-notifications` listeners and adding a dedicated lightweight `/badges` count endpoint on `services/api`) are documented as follow-ups in `MOBILE_PERFORMANCE_REPORT.md`.

---

## Phase 2 Deep-Dive Findings & Fixes

### 6. Unstable Inline `renderItem` / `onRetry` Defeating `React.memo(TimelineRow)`
- **Affected Component:** `apps/mobile/app/(tabs)/chats/[conversationId].tsx`
- **Root Cause:** Inline `onRetry` arrow function and inline `renderItem` callback were recreated on every `draft` keystroke, bypassing `React.memo` shallow equality checks on visible rows. Additionally, the Android keyboard auto-scroll `setTimeout` was not cleared on unmount.
- **Solution:** Stabilized `handleRetryMessage` via `sendTextRef` + `useCallback`, memoized `renderTimelineItem` via `useCallback`, and added cleanup return to the keyboard scroll timer.
- **Priority:** **P0** | **Status:** **Implemented**

### 7. Redundant `Image.prefetch` Calls & Uncleaned Double-Tap Timer on Discover
- **Affected Component:** `apps/mobile/app/(tabs)/discover.tsx`
- **Root Cause:** Every candidate swipe re-triggered `Image.prefetch` for overlapping upcoming cards, and the `160ms` double-tap `setTimeout` lacked unmount cleanup.
- **Solution:** Added bounded `prefetchedUrlsRef` (`Set`, resets at `>120` entries) passing explicit `'memory-disk'` policy, and added unmount cleanup for `doubleTapTimerRef`.
- **Priority:** **P1** | **Status:** **Implemented**

### 8. `PortraitFrame` Re-renders & Missing Explicit `cachePolicy` on Chats Rail
- **Affected Components:** `apps/mobile/src/components/ui/PortraitFrame.tsx`, `apps/mobile/app/(tabs)/chats/index.tsx`
- **Root Cause:** `PortraitFrame` was not wrapped in `React.memo`, and `chats/index.tsx` `<Image>` avatars omitted explicit `cachePolicy="memory-disk"` and `recyclingKey` on the Matches rail.
- **Solution:** Wrapped `PortraitFrame` in `React.memo` and added `recyclingKey={m.matchId}` + `cachePolicy="memory-disk"` on `chats/index.tsx` avatars.
- **Priority:** **P2** | **Status:** **Implemented**
