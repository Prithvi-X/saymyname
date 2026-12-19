# Pixel Signal: Living Field — Performance Report

**Telemetry Artifact:** `docs/design/pixel-signal/living-field/performance/living-field-telemetry.json`  
**Test Environment:** Local production Next.js build (`next start -p 3008`) running headless Chromium (`Playwright`) with active pointer sweeps, ripples, route transitions, and reduced-motion emulation.

---

## 1. Measured Browser Telemetry

| Scenario | Route | Active Pixels Updated | `lastFrameDurationMs` | `listenersAttached` | `rafScheduled` (Settled) | Horizontal Overflow |
|---|---|---:|---:|---|---|---|
| Initial idle load | `/` (`1440x900`) | `0` | `0 ms` | `true` | `false` (`frameCount: 0`) | `false` |
| Active blue diagonal sweep | `/login` (`1440x900`) | `34` (capped) | `0.9 ms` | `true` | N/A (active sweep) | `false` |
| Active pink diagonal sweep | `/login` (`1440x900`) | `34` (capped) | `0.5 ms` | `true` | N/A (active sweep) | `false` |
| Background click ripple | `/login` (`1440x900`) | `12` ring rects | `0.5–1.5 ms` | `true` | — | `false` |
| Idle settle (`900ms` post-click) | `/login` (`1440x900`) | `34` (resting under active pointer) | `1.5 ms` | `true` | `true` (`0` active ripples/trails) | `false` |
| Homepage pointer sweep | `/` (`1440x900`) | `1` (open negative space + cursor spotlight) | `0.3 ms` | `true` | — | `false` |
| Member Quiet transition (`Login -> /discover`) | `/discover` | **`0`** | **`0.1 ms`** (teardown) | **`false`** | **`false`** | `false` |
| Member Quiet navigation | `/chats`, `/profile` | **`0`** | **`0 ms`** | **`false`** | **`false`** | `false` |
| Logout restoration | `/` (`1440x900`) | `34` | `3.6 ms` | `true` (`hostCount: 1`) | — | `false` |
| Reduced motion (`reduce`) | `/` (`1440x900`) | **`0`** | **`0 ms`** | **`false`** | **`false`** | `false` |

---

## 2. Resource & Layout Safeguards

- **Zero Idle CPU Loop:** `frameCount === 0` prior to pointer input, and transient trails (`<= 480ms`) and ripples (`<= 780ms`) expire to `0` active nodes after settling.
- **Bounded Memory:** Trail pool preallocates fixed `12` `<rect>` nodes; ripple pool preallocates `2 × 12` `<rect>` nodes plus a deterministic cursor spotlight `<circle>` (`0` dynamic DOM element creation or garbage churn during interaction).
- **Windows Hybrid Pointer Support:** Capability detection checks `(any-pointer: fine)` alongside `(pointer: fine)` so touch+mouse Windows laptops keep full pointer reactivity.
- **Zero Layout Shift:** Verified across all `7` responsive viewports (`1920x1080`, `1440x900`, `1280x800`, `430x932`, `390x844`, `390x540`, `360x800`): `scrollW === vw` (`horizOv: false`) and static `scrollH` match baseline values identically.
- **Zero Per-Frame React Re-Renders:** Frame mutations write directly via SVG attributes and `translate3d` transforms without triggering React reconciler cycles.
