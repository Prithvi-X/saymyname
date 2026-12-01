# THE INTERVAL: PIXEL SIGNAL — Phase 3 Prototype Specification

**Status:** Visual Prototype System Validated (Pre-Migration)  
**Routes (Development Only, `404` in Production):**
- `/__dev/pixel-signal/prototypes` (Gallery Hub)
- `/__dev/pixel-signal/prototypes/home` (Prototype 1: Public Homepage)
- `/__dev/pixel-signal/prototypes/login` (Prototype 2: Member Sign In)
- `/__dev/pixel-signal/prototypes/onboarding` (Prototype 3: Sign Up & Five-Step Onboarding)
- `/__dev/pixel-signal/prototypes/discover` (Prototype 4: Discover)
- `/__dev/pixel-signal/prototypes/chats` (Prototype 5: Chats & Conversation)

---

## 1. Cross-Screen Design Constitution & Pixel Distribution

| Screen | `PixelSignalField` Variant | Pixel Intensity / Pink | Surface Focus | Key Typography |
|---|---|---|---|---|
| **01 Home** | `public` | `medium` / `subtle` | Dark `#070B16` Void hero with right `Consent-First Architecture` panel | `Hero Display` (`38–64px`), `Section Heading`, compact track rows |
| **02 Sign In** | `auth` | `medium` / `default` | Directional left Electric Blue field + lower-left Rose bloom; right `#0D172A` panel | White `56px` headline + restrained form inputs |
| **03 Onboarding** | `member` | `low` / `none` | Calm neutral background; form priority + compact 5-step bar | `24px` step heading, clean single-row `01..05` stepper |
| **04 Discover** | `member` | `low` / `none` | Quiet dark perimeter; zero pixel pattern behind portrait or bio | `24–28px` candidate name/age, typography-led metadata |
| **05 Chats** | None | `none` | Pure dark `#070B16` / `#0D172A` conversation workspace | `16px` thread header, `14px` readable bubbles, subtle timestamps |

### Consistent Shell, Typography & Surface Tokens
- **Canvas & Surfaces:** Void `#070B16`, Night `#0A1430`, Coal `#0D172A`, Iron `#14213A`, Slate `#1B2C49`.
- **Interactive Controls:** Primary CTA Cobalt `#1263CC` (`5.70:1` w/ `#FFFFFF`) hover `#0F56B5`; control border `#6489C4` / `#48699B`; `:focus-visible` halo `#5CB8FF` (`2px` outline + halo); `44px–48px` touch targets.
- **Monospace (`JetBrains Mono`):** Used selectively for small uppercase eyebrows (`11–12px`) and step/programme codes (`BS-DSA`, `BS-ES`, `BS-AST`, `BS-MDS`).

---

## 2. Screen Compositions & Content Reduction Decisions

### Prototype 1 — Public Homepage (`PrototypeHome.tsx`)
- **Primary Task:** Introduce SayMyName cleanly and route visitors to onboarding or eligibility rules without scroll bloat.
- **Header (`PixelSignalPublicHeader`):** Minimal horizontal bar (`Logo + Eligibility + Safety + Sign In + Sign Up`), collapsing cleanly to a single mobile toggle below `768px` (`md`).
- **Content Reduction Decisions:**
  - Replaced legacy nested step grids and repeated disclaimer boxes with 3 focused cards (*Discover verified peers*, *Express interest privately*, *Connect through mutual consent*) and 1 consolidated cohort/independence block.
  - Preserved all mandatory disclosures: 18+ requirement, 4 approved BS families, manual enrolment review, independent non-IITM status.

### Prototype 2 — Member Sign In (`PrototypeLogin.tsx`)
- **Primary Task:** Authenticate returning IITM BS members against the signature Pixel Signal light composition.
- **Content Reduction Decisions:** Removed legacy Phase 1 multi-paragraph hero copy, supporting card chrome around badges, and redundant card-footer `Create account` link (already prominent as `Sign Up` in header).
- **Controls:** Email, Password with accessible `44×44px` Show/Hide button, discreet `Forgot password?` link, primary Cobalt `Sign In`, quiet `or` rule, and an **explicitly disabled `Continue with Google` (`Design Placeholder`) visual button** noting email sign-in remains active (`D-PS-02` dependency recorded).

### Prototype 3 — Account Registration & Five-Step Onboarding (`PrototypeOnboarding.tsx`)
- **Primary Task:** Guide candidates seamlessly across *01 Account -> 02 Email -> 03 Age 18+ -> 04 BS Track -> 05 Profile*.
- **Progress Architecture:** Replaced legacy 5-box wrap (`2+2+1` on mobile) with a unified 5-column responsive grid (`grid-cols-5`, compact labels `Acct`, `OTP`, `18+`, `Track`, `Profile` below `640px`).
- **States Verified:** Normal steps 1–5 + `invalid-email`, `invalid-password`, `password-mismatch`, `otp-invalid`, `otp-expired`, `resend-cooldown`, `verification-pending`, `student-pending`, `verification-failed`, `incomplete-profile`, and `completed`.
- **Content Reduction Decisions:** Removed the large adjacent *Verification Rules* wall on desktop, distilling eligibility/privacy guidance into inline field helper text directly where needed (e.g., DOB never public, non-government ID only, optional vs `>=1` photo publish gate).

### Prototype 4 — Discover (`PrototypeDiscover.tsx`)
- **Primary Task:** Evaluate one verified peer thoughtfully with Pass / Like consent actions.
- **Member Navigation (`PixelSignalMemberHeader`):** Fixed tablet (`768px`) collision by hiding verbose account text and collapsing secondary account status behind an `Account` button below `1024px`.
- **Content Reduction Decisions:** Removed duplicate side filter/thumbnail rail; collapsed Programme/Level preferences behind a compact `Filters` toggle; replaced per-interest pill clutter with clean typographic middot separation (`Interests: a · b · c`) and inline `Verified · Track · Level` identity text; replaced the oversized empty-state rectangle with lightweight `PixelEmptyStateStudy`.
- **Emotional Restraint:** `Like` uses high-contrast Cobalt fill with a subtle `2px` Rose border & crisp square dot cue — no pulsing glows or heart animations.

### Prototype 5 — Chats & Conversation (`PrototypeChats.tsx`)
- **Primary Task:** Support focused mutual conversation, voice notes, and consent-gated audio/Together sessions.
- **Desktop vs Mobile:** `12-column` split list + thread at `>=768px`; explicit toggle between full-screen `Conversation List` and `Active Thread` (`←` back control) below `768px`.
- **Hierarchy:** Primary `Call` and `Together` controls sit in the thread header; `Unmatch`, `Report`, and `Block` live cleanly in a compact `⋯` safety menu. Conversation bubbles avoid gradients or decorative pixels completely.
- **States:** `active`, `incoming-message`, `delivered-message`, `failed-message` (with retry), `voice-note`, `incoming-call`, `active-call`, `together-invite`, and `empty`.
