# THE INTERVAL: PIXEL SIGNAL — Phase 3 Visual Review & Scoring

**Review Environment:** Local Next.js Dev Server (`http://127.0.0.1:3005/__dev/pixel-signal/prototypes/*`)  
**Screenshots Archived:** `docs/design/pixel-signal/prototypes/{home,login,onboarding,discover,chats}-{desktop-1440,mobile-390}.png`  
**Console / HTTP Errors:** `0` console errors and `0` failed requests across all inspected routes and states.

---

## 1. Multi-Viewport Matrix (6 Required Viewports)

| Prototype | `1920×1080` | `1440×900` | `1024×768` | `768×1024` | `390×844` | `360×800` |
|---|---|---|---|---|---|---|
| `home` | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) |
| `login` | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) |
| `onboarding` | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`1`-row stepper) | PASS (`1`-row stepper) |
| `discover` | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (Navbar `0` overlap) | PASS (`0` overflow) | PASS (`0` overflow) |
| `chats` | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`0` overflow) | PASS (`List<->Thread`) | PASS (`0` overflow) |

*Note:* Virtual software-keyboard resizing was evaluated analytically via container `flex-1` + `sticky bottom` safe-area rules and DOM composer positioning; an interactive OS soft-keyboard overlay event was not emulated by headless Playwright.

---

## 2. Quality Scores (1–5 Scale Across 10 Criteria)

| Criterion | 01 Home | 02 Sign In | 03 Onboarding | 04 Discover | 05 Chats |
|---|---|---|---|---|---|
| 1. Brand Identity | 5 | 5 | 5 | 5 | 4 |
| 2. Visual Hierarchy | 5 | 5 | 5 | 5 | 5 |
| 3. Content Simplicity | 5 | 5 | 5 | 5 | 5 |
| 4. Pixel Integration | 5 | 5 | 4 | 4 | 4 |
| 5. Typography | 5 | 5 | 5 | 5 | 5 |
| 6. Layout & Spacing | 5 | 5 | 5 | 5 | 5 |
| 7. Interaction Clarity | 5 | 5 | 5 | 5 | 5 |
| 8. Desktop Composition | 5 | 5 | 5 | 5 | 5 |
| 9. Mobile Composition | 4 | 4 | 5 | 4 | 4 |
| 10. Accessibility | 5 | 5 | 5 | 5 | 5 |
| **Average** | **4.9** | **4.9** | **4.9** | **4.8** | **4.7** |

---

## 3. Defects Found During Visual Inspection & Refinements Applied

1. **`Member Header Sign Out` Vertical Alignment:** Fixed `Sign Out` button vertical centering on `discover` & `chats` (`items-center justify-center h-9 leading-none`).
2. **State Inspector `<select>` Padding:** Fixed top-aligned label inside `onboarding` & `chats` state dropdowns (`h-9 py-1 leading-normal`).
3. **`home` Mobile Eyebrow Contrast Over Pixels (`390×844`):** Added dark crisp pill bed (`bg-[#070B16]/85 border-[#2B4266]/85`) behind `[·]` + `VERIFIED IIT MADRAS BS · ADULTS 18+`.
4. **`login` Disclaimer Orphan Line Wrap (`1440×900`):** Tightened Google placeholder caption to `"Visual study only — email sign-in remains active."` so it renders on one crisp centered line.
5. **`chats` Mobile Thread Header Truncation (`390×844`):** Hid secondary `MK` avatar circle below `sm` and tightened action pills (`h-8/min-h-[36px]`), giving `"Meera Krishnan"` unobstructed horizontal width.
6. **`discover` Mobile Portrait Compactness (`390×844`):** Tuned mobile portrait height (`h-[200px]`) and card spacing (`p-4 gap-3.5`).

---

## 4. Remaining Observations & Human Approval Items

- **Dev Chrome Stacking Note:** When viewing `/__dev/pixel-signal/prototypes/*` inside Next's global `RootLayout`, the legacy production `<Navbar />` (`68px`) and `Dev Preview` switcher strip (`~36px`) appear above the prototype's own header, shifting mobile fold targets down by `~104px`. On direct Phase 4+ migration (when production `Navbar` is replaced), `Discover` Pass/Like buttons will sit inside the initial `844px` mobile fold cleanly.
- **Decisions Requiring Sign-Off Before Phase 4:**
  - Confirm adopting `PrototypeLogin` visual composition (`PixelSignalField variant="auth"` + `PixelSignalMark` + concise hero).
  - Confirm **Google Sign-In treatment (`D-PS-02`)**: omit placeholder on production `/login` until backend OAuth epic is approved vs commission OAuth epic first.
  - Confirm unified public homepage direction (`D-PS-03`) retiring legacy/editorial feature-flag split.
