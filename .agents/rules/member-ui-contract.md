\---

description: Permanent UI/UX contract for all authenticated member screens (/discover, /likes, /matches, /chats, /profile, and future member features).

globs:

&#x20; - "apps/web/app/(app)/\*\*"

&#x20; - "apps/web/components/ui/\*\*"

&#x20; - "apps/web/components/member/\*\*"

&#x20; - "packages/design-tokens/\*\*"

\---



\# SayMyName Member UI Contract (Always Active)



Every authenticated member screen and future feature MUST follow these rules.



\## 1. Visual Tone \& Surface Restraint

\- \*\*Mode:\*\* Strictly `member-quiet` — zero cursor reticles, zero pointer trails, zero click ripples, zero ambient particle/dot backgrounds.

\- \*\*Tonal depth over borders:\*\* Separate layers using subtle dark surface luminance (`--surface-canvas`, `--surface-base`, `--surface-elevated`) and hairline borders (`rgba(255, 255, 255, 0.07)`).

\- \*\*No "box-itis":\*\* Never nest a bordered card inside another bordered card more than 1 level deep. Use spacing and subtle dividers instead of extra boxes.

\- \*\*Soft, desaturated accents:\*\* Reserve primary accent fill for \*\*at most 1 primary CTA per viewport/modal\*\*. Secondary actions use ghost or subtle tonal fills.

\- \*\*Typography:\*\* Self-hosted `Instrument Sans` only. No uppercase tracked micro-headers above every card unless functionally required for form grouping.



\## 2. Universal Portrait \& Media Rules

\- \*\*Single portrait ratio:\*\* Every member portrait MUST render inside `<PortraitFrame>` (`aspect-\[4/5] object-cover object-top`).

\- \*\*Hard bans on photos:\*\*

&#x20; - NEVER stretch or crop a portrait into a landscape banner.

&#x20; - NEVER render black letterbox bars around portraits.

&#x20; - NEVER use text buttons like `Photo 1` / `Photo 2` to switch photos — use thin top progress segments with tap/click left-right zones and keyboard arrow support.

&#x20; - Photo management grids MUST be uniform (`3x2` desktop, `2x3` mobile), never uneven masonry.



\## 3. Navigation, Modals \& Controls

\- \*\*Global navbar:\*\* Keep top nav minimal (`SayMyName` + 5 primary destinations + single Avatar menu on the right). NEVER place persistent `Verified` pills, full user names, or standalone `Sign Out` buttons in the top bar.

\- \*\*Mobile navigation:\*\* Fixed bottom 5-tab bar (`Discover`, `Likes`, `Matches`, `Chats`, `Profile`) respecting `env(safe-area-inset-bottom)`.

\- \*\*Modals (`<ModalSheet>`):\*\* Centered dialog on desktop (`max-w-\[520px]`), bottom sheet on mobile. Use ONLY the top-right `×` icon to close — NEVER add a duplicate bottom `Close` button.

\- \*\*No raw native inputs:\*\* NEVER render unstyled browser `<select>`, native `<input type="number">` white spinner arrows, or unstyled `<input type="datetime-local">` pickers. Use shared `<FormField>`, `<PixelSelect>`, `<RangeSlider>`, and `<SegmentedControl>` primitives.

\- \*\*One status badge max:\*\* Never repeat `Verified` or `Live in Discover` more than once on the same screen.



\## 4. Progressive Disclosure \& Human Copy

\- \*\*Hide completed onboarding chrome:\*\* Once a member's profile is 100% ready/published, hide readiness checklists completely.

\- \*\*No spec-sheet copy:\*\* Never expose engineering, compliance, or internal terms in member UI (e.g., replace "Bilateral connections", "Verified Cohort Status", "18+ Adult Boundary", "Discoverability Controls", "Private Matching Scope" with plain, warm language).

\- \*\*Reading comfort:\*\* Cap chat message threads to `max-w-\[760px]` centered inside the chat pane, and single-column settings/profile forms to `max-w-\[680px]`.



\## 5. Non-Negotiable Safety \& Privacy Preservation

\- Never weaken server-side auth, CSRF, BFF cookie isolation, or `member-quiet`.

\- Never expose institutional email, roll number, DOB, or verification evidence on public cards or Peer Preview.

\- Keep all safety actions (`Report`, `Block`, `Unmatch`) accessible in ≤2 clicks without cluttering primary romance actions.



