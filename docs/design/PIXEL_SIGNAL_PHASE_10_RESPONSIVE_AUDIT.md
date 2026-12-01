# THE INTERVAL: PIXEL SIGNAL — Phase 10 Responsive & Viewport Audit

**Viewport Matrix Covered:**
`1920×1080`, `1440×900`, `1024×768`, `768×1024`, `430×932`, `390×844`, `390×540` (short mobile), `360×800`

**Verification Method:** Headless Chromium Playwright checks (`phase10-audit.mjs` + `phase10-verify-chats-profile.mjs`) against `next dev` using controlled synthetic `page.route` API responses. Live real-device iOS/Android physical hardware testing is marked `Not verified`.

---

## 1. Application-Wide Viewport Sweep (`Verified`)

| Route Surface | 8-Viewport Horizontal Overflow | Clipped Controls / Nav Overlap | Status |
|---|---|---|---|
| `/` | `0` overflow (`scrollWidth === innerWidth`) | None (`Navbar` wraps cleanly to drawer at `<768px`) | `Verified` |
| `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`, `/not-found` | `0` overflow across all 8 viewports | None (`LegalDocumentLayout` uses collapsible `<details>` below `1024px`) | `Verified` |
| `/login`, `/forgot-password`, `/reset-password` | `0` overflow across all 8 viewports | Compact mobile header above `AuthSplitShell` stays legible | `Verified` |
| `/discover` | `0` overflow across all 8 viewports | Mobile sticky Pass/Like dock clears `BottomNav` cleanly (`pb-40 md:pb-12`) | `Verified` |
| `/likes` | `0` overflow across all 8 viewports | Action rows stack cleanly without button clipping | `Verified` |
| `/matches` | `0` overflow across all 8 viewports | Filter bar, cards, and action dialogs fit `360×800` and desktop split | `Verified` |
| `/chats` | `0` overflow across all 8 viewports | Thread header & composer stay above `BottomNav` (see §3) | `Verified` |
| `/profile` | `0` overflow across all 8 viewports | 6 tabs previously clipped `< 430px`; resolved via wrapping (see §2) | `Fixed` & `Verified` |

---

## 2. Specific Phase 9 Issue — Profile 6-Tab Mobile Discoverability (`Fixed`)
- **Baseline Observation (`docs/design/pixel-signal/phase10/baseline/profile-mobile-360.png`):**
  At `430×932`, `390×844`, `390×540`, and `360×800`, `Preferences`, `Visibility`, and `Account` clipped horizontally off the right edge of the scrollable tab strip (`tablistScrollable: true`, `clipped: ['Preferences', 'Visibility', 'Account']`). Users had no immediate visual indication that `Visibility` and `Account` existed without guessing horizontal touch scrolling.
- **Fix Applied:** Added opt-in `mobileWrap` (`flex-wrap sm:inline-flex sm:flex-nowrap`, `px-3 sm:px-4`) to [Tabs.tsx](file:///i:/saymyname/apps/web/components/ui/Tabs.tsx) and enabled `mobileWrap` on `/profile` ([profile/page.tsx](file:///i:/saymyname/apps/web/app/(app)/profile/page.tsx)). No second navigation system or extra chrome was added.
- **Post-Fix Verification (`docs/design/pixel-signal/phase10/after/profile-mobile-360.png`):**
  All six tabs wrap neatly across two compact rows at `360×800`, `390×844`, `390×540`, and `430×932` with `tablistScrollable: false` and `0` clipped tabs, while desktop (`>= 640px`) retains a single crisp horizontal tab strip.

---

## 3. Specific Phase 8 Issue — Chats Mobile Composer & Incoming Call Overlay (`Verified`)
- **Short & Standard Mobile Thread Measurements (`phase10-verify-chats-profile.mjs`):**
  - `390×844`: `composerTop = 712`, `composerBottom = 783`, `BottomNav.top = 782` (`overlapsBottomNav: false`, `overflow: false`).
  - `390×540` (short viewport / virtual keyboard simulation): `composerTop = 408`, `composerBottom = 479`, `BottomNav.top = 478` (`overlapsBottomNav: false`, `overflow: false`).
  - `360×800`: `composerTop = 668`, `composerBottom = 739`, `BottomNav.top = 738` (`overlapsBottomNav: false`, `overflow: false`).
- **Incoming Audio Call Overlay (`390×540`, `docs/design/pixel-signal/phase10/responsive/chats-incoming-call-390x540-after.png`):**
  With `Incoming Audio Call` (`Decline` + `Accept Audio`) rendered, `callBannerBottom = 336`, `composerTop = 408`, leaving `72px` unobstructed message stream height between the call banner and composer (`composerOverlapsCallBanner: false`, `composerOverlapsBottomNav: false`).

---

## 4. Remaining Responsive Items
- **Physical iOS Safari / Android Chrome On-Screen Keyboard & Safe-Area Inset Test (`Not verified`):** `100dvh` + `env(safe-area-inset-bottom)` layout behavior was verified in headless Chromium viewport emulation (`390×540` short height), not on physical iOS/Android IME keyboards.
