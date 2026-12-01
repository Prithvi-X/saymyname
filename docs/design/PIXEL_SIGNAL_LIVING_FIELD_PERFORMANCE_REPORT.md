# Pixel Signal: Living Field — Performance Report

**Telemetry Artifact:** `docs/design/pixel-signal/living-field/performance/living-field-telemetry.json`  
**Test Environment:** Local production Next.js build (`next start -p 3008`) running headless Chromium (`Playwright`) with active pointer sweeps, ripples, route transitions, and reduced-motion emulation.

---

## 1. Measured Browser Telemetry

| Scenario | Route | Active Pixels Updated | `lastFrameDurationMs` | `listenersAttached` | `rafScheduled` (Settled) | Horizontal Overflow |
|---|---|---:|---:|---|---|---|
| Initial idle load | `/` (`1440x900`) | `0` | `0 ms` | `true` | `false` (`frameCount: 0`) | `false` |
| Active blue diagonal sweep | `/login` (`1440x900`) | `34` (capped) | `0.2 ms` | `true` | N/A (active sweep) | `false` |
| Active pink diagonal sweep | `/login` (`1440x900`) | `34` (capped) | `0.3 ms` | `true` | N/A (active sweep) | `false` |
| Background click ripple | `/login` (`1440x900`) | `8` ring rects | `0.2–0.8 ms` | `true` | — | `false` |
| Idle settle (`900ms` post-click) | `/login` (`1440x900`) | settled | `0.8 ms` | `true` | **`false`** (`0` active ripples/trails) | `false` |
| Homepage pointer sweep | `/` (`1440x900`) | `1–29` | `0.3 ms` | `true` | — | `false` |
| Member Quiet transition (`Login -> /discover`) | `/discover` | **`0`** | **`0 ms`** (`0.1ms` teardown) | **`false`** | **`false`** | `false` |
| Member Quiet navigation | `/chats`, `/profile` | **`0`** | **`0 ms`** | **`false`** | **`false`** | `false` |
| Logout restoration | `/` (`1440x900`) | `29` | `0.3 ms` | `true` (`hostCount: 1`) | — | `false` |
| Reduced motion (`reduce`) | `/` (`1440x900`) | **`0`** | **`0 ms`** | **`false`** | **`false`** | `false` |

---

## 2. Resource & Layout Safeguards

- **Zero Idle CPU Loop:** `frameCount === 0` prior to pointer input, and `rafScheduled` returns to `false` automatically after transient trails (`<= 420ms`) and ripples (`<= 740ms`) complete.
- **Bounded Memory:** Trail pool preallocates fixed `10` `<rect>` nodes; ripple pool preallocates `2 × 8` `<rect>` nodes (`0` dynamic DOM element creation or garbage churn during interaction).
- **Zero Layout Shift:** Verified across all `7` responsive viewports (`1920x1080`, `1440x900`, `1280x800`, `430x932`, `390x844`, `390x540`, `360x800`): `scrollW === vw` (`horizOv: false`) and static `scrollH` match baseline values identically.
- **Zero Per-Frame React Re-Renders:** Frame mutations write directly via SVG attributes and `translate3d` transforms without triggering React reconciler cycles.
