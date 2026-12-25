# SayMyName Mobile Performance Budgets (`MOBILE_PERFORMANCE_BUDGETS.md`)

**Target App:** `apps/mobile` (Expo SDK `58.1.5`, React Native `0.88.2`, React `19.3.0`, Hermes, `newArchEnabled: true`)  
**Baseline Status:** Code-level budgets & regression tests active; **live Android hardware baselines are `PENDING`** (no physical Android device, emulator, or local Android SDK is attached in this workspace).

---

## 1. Runtime Budgets (To Be Populated After First EAS Preview APK + Real-Device Run)

| Metric | Target (60 Hz Budget Device) | Baseline (Measured) | Regression Tolerance | Measurement Procedure |
|---|---|---|---|---|
| **Cold Startup (force-stop -> first usable screen)** | `< 2500 ms` | `PENDING (no device)` | `+15%` median over 5 runs | `adb shell am start -W in.saymyname.mobile/.MainActivity` on release APK |
| **Warm Startup** | `< 800 ms` | `PENDING (no device)` | `+15%` median over 5 runs | Background + resume via `am start -W` |
| **Discover Swipe Frame Time (P95)** | `<= 16.67 ms` (60 FPS) | `PENDING (no device)` | `+2 ms` P95 | Perfetto / `dumpsys gfxinfo` across 30 swipes |
| **Chat Scroll Frame Time (100+ msgs, P95)** | `<= 16.67 ms` (60 FPS) | `PENDING (no device)` | `+2 ms` P95 | `dumpsys gfxinfo` during fling scroll |
| **Extended Browsing Memory Growth (10 min)** | Stabilizes (`< 25%` growth after warm-up) | `PENDING (no device)` | No monotonic upward slope | `dumpsys meminfo in.saymyname.mobile` at t=1m, 5m, 10m |
| **Badge Background Poll Interval** | `>= 30 s` | `30 s` (**ENFORCED**) | Must not drop below `20 s` | Static review of `badges-context.tsx` |
| **Concurrent Identical GET Calls** | `1` network request | `1` (**VERIFIED**) | `0` duplicates | `apps/mobile/test/api-client-isolation.test.mjs` |
| **Cross-Account In-Flight Leakage** | `0` leaked responses | `0` (**VERIFIED**) | Zero tolerance | `apps/mobile/test/api-client-isolation.test.mjs` |

---

## 2. Automated Verification Commands (CI & Local)

Run from repository root:
```powershell
npm run --workspace=@saymyname/mobile typecheck
node --test apps/mobile/test/api-client-isolation.test.mjs
```

---

## 3. Regression Policy
1. Never ship changes that weaken `sessionGeneration` / `clearInFlightGetRequests()` isolation.
2. Never remove `React.memo(TimelineRow)`, stable `renderTimelineItem` / `handleRetryMessage` callbacks, or `isNearBottomRef` scroll protection on chat threads.
3. Keep `expo-image` `cachePolicy="memory-disk"` and `recyclingKey` on list/rail avatars and `PortraitFrame`.
4. Clean up all timers (`setTimeout` / `setInterval`) and listeners on unmount.
5. Re-baseline device budgets on the **same device model and Android version** after any Expo SDK or React Native upgrade.
