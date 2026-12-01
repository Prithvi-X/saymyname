# Pixel Signal Redesign — Phased Implementation Roadmap

**Execution Principle (Pixel Signal Spec §18 & Document 08):** Work in a dedicated branch/worktree (`main` untouched), build **foundations + prototype** first, validate via owner visual & contrast sign-off before wide rollout, and run functional + accessibility + visual gates after every phase. **Zero API, Prisma schema, auth, or security contract changes.**

---

## Phase 1: Design Tokens, Palette Validation & Foundations
**Goal:** Establish verified Pixel Signal CSS/TS tokens without altering live page logic yet.  
- Contrast-test every proposed Pixel Signal token pair (`#070B16` Void, `#0D172A` Coal, `#14213A` Iron, `#1B2C49` Slate, `#F1F5FB` Chalk, `#B6C3D6` Silver, `#8797B0` Ash, `#1677F2` Signal Blue with `#FFFFFF` vs `#070B16` button text, `#35C8F4` Cyan, `#EB37A8` Rose) against WCAG 2.2 AA (`>= 4.5:1` body, `>= 3:1` UI/large).  
- Update `packages/design-tokens` (`styles/tokens.css`, `src/colors.ts`, `src/typography.ts`, `src/spacing.ts`) & `apps/web/tailwind.config.ts`.  
- Clean `apps/web/app/globals.css`: remove `.smn-glass-nav`, `.smn-glass-overlay`, `.smn-ambient-breathe`, and conflicting legacy `.btn-*` shadows; fix undefined `sage` classes cleanly.  
**Exit Gate:** `@saymyname/design-tokens` builds; `@saymyname/web typecheck` + contrast matrix passes.

## Phase 2: Pixel Signal Background Architecture & Brand Assets
**Goal:** Produce lightweight, deterministic Pixel Signal artwork & brand SVG updates.  
- Finalize `Logo`, `Symbol`, and `ThresholdMark` vector masters (Pixel Signal square resolution in center interval, flat monochrome compatibility).  
- Build `PixelSignalField` component (`macro 24–48px` / `medium 12–24px` / `micro 6–12px` directional blue/cyan light path + rare lower-left rose cluster) as deterministic SVG/lightweight CSS mask + opaque content-safe surface dimming + `prefers-reduced-motion` static fallback.  
- Profile bundle size & Lighthouse mobile paint impact (must add zero runtime heavy canvas loop or 3D deps).  
**Exit Gate:** Asset renders identically across Safari/Chrome/Firefox/Edge with verified contrast behind overlay text.

## Phase 3: Visual Prototype Validation Gate (Owner Review Before Broad Rollout)
**Goal:** Prototype the 5 canonical screens per Pixel Signal §18 before rewriting all 17 routes:
1. `/login` (Sign In — reference PNG anchor composition)
2. `/onboarding` Step 1 Account
3. `/discover` Candidate profile & Like/Pass controls
4. `/chats` Active conversation thread
5. `MutualMatchDialog` (signature Pixel convergence moment)  
**Exit Gate:** Captures at `1440x900`, `768x1024`, `390x844` reviewed and approved by Human Product Owner.

## Phase 4: Global Shell & Shared UI Components
**Goal:** Upgrade shared chrome and `components/ui/` primitives centrally.  
- Refactor `Navbar`, `BottomNav`, `PublicFooter`: opaque `#0D172A` chrome, fix `768px` tablet member-nav overlap (`Discover..Profile` colliding with logo & `Verified`), align mobile/tablet drawer breakpoint consistently at `md` (`768px`), remove duplicate badges.  
- Refactor `Button` (consistent `46–48px` heights across pages), `Input` + new `PasswordInput` (`44x44px` reveal toggle), `Tabs`, `Dialog` (mobile keyboard safe-height + crisp secondary buttons), `PageHeader`, `StructuredListRow`, `Avatar`, `Badge`, and consolidated `IntervalEmptyComposition`.  
- Fix `/design-system` HTTP 404 status handling in dev vs prod.  
**Exit Gate:** Existing Web tests (`41/41`) pass; keyboard navigation & focus trap verified across shell & dialogs.

## Phase 5: Public Website (`/`, `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support`, `/404`, `/error`)
**Goal:** Unify public surfaces and reduce card/label clutter.  
- Consolidate homepage `/` (`LegacyHomePage` + `LandingPage` per Product Decision `D-PS-03`) around asymmetric hero + Pixel Signal artwork + restrained lower sections (removing duplicate CTAs, `v1.0` decorative box, badge stacks).  
- Simplify `/eligibility` into open track rows (consistent `BS · DS/ES/AST/MDS` labels) + clear 18+ & manual review boundary.  
- Tune `/safety`, `/privacy`, `/terms`, `/support` (`48px` buttons on `/support`, fix verification link wording), `not-found.tsx`, `error.tsx`, and `global-error.tsx`.  
**Exit Gate:** Public route E2E & responsive screenshots verified at `1920`, `1440`, `1024`, `768`, `390`, `360` px.

## Phase 6: Authentication, Recovery & 5-Step Onboarding (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`)
**Goal:** Streamline auth & verification clarity while preserving every security & privacy rule.  
- Finalize `/login` Pixel Signal split (mobile hides bulky marketing hero so Sign In sits above fold; Google OAuth omitted unless approved).  
- Quiet single-column `/forgot-password` and `/reset-password` (adding password toggle & `Back to Sign In`).  
- Split `onboarding/page.tsx` into modular sub-steps (`StepAccount`, `StepOtp`, `StepAge`, `StepTrack`, `StepProfile`, `StepReview`) with horizontal `PixelProgressStepper` (no 2x2+1 orphan wrap), 60s/5-attempt OTP invariants, private R2 upload & publish gate clarity.  
**Exit Gate:** Full Phase 2 auth/OTP/onboarding/R2 E2E script passes (`scripts/test-phase2-e2e.mjs` / `test-identity-flow.mjs`).

## Phase 7: Discover, Preferences Preview & Likes (`/discover`, `/likes`)
**Goal:** Quiet, human-first profile evaluation above the fold.  
- Refactor `/discover`: compact portrait height on mobile so Pass/Like are visible immediately; remove duplicate side filter card & duplicate thumbnail box; reserve Signal Rose strictly for primary Like confirmation + `MutualMatchDialog` convergence; keep explicit accessible buttons.  
- Refactor `/likes`: clean `Received`/`Sent` tabs with `StructuredListRow`, quiet Sent state, single tab count.  
**Exit Gate:** `scripts/test-phase3-2-discover-e2e.mjs` and `scripts/test-phase3-3-likes-e2e.mjs` pass.

## Phase 8: Mutual Matches, Private Messaging, Voice Notes, Calling & Together Space (`/matches`, `/chats`)
**Goal:** Quiet, comfortable long-session communication surfaces.  
- Refactor `/matches` list/detail pane with unified relative date formatting & clear `Open Conversation` / `Unmatch` / Safety separation.  
- Modularize `/chats` (`ConversationListPane`, `ThreadHeader` single-row mobile layout with overflow menu, `MessageStream` zero background pixels, sticky mobile composer), `VoiceNotePlayer`, `AudioCallOverlay` (fixing `bg-sage` bug + state-tied connection pixel), and `TogetherModals` (bilateral Signal Rose alignment only when active).  
**Exit Gate:** `test-phase3-4-matches-e2e.mjs`, `test-phase3-5-chats-e2e.mjs`, `test-phase4-1-browser-calling-e2e.mjs`, and `test-phase4-2-together-e2e.mjs` pass.

## Phase 9: Profile, Preferences, Visibility & Account Security (`/profile`)
**Goal:** Eliminate redundant readiness cards & expose settings cleanly.  
- Modularize `/profile` into 6 clean tab components; consolidate `Overview` to Public Preview + single actionable readiness panel; clean Preferences rectangular checkboxes, neutral R2 photo grid, clear Visibility Pause/Live state, isolated Account Security / DPDP deletion controls.  
**Exit Gate:** `test-phase3-1-profile.test.js` & `test-phase5-retention-e2e.mjs` pass.

## Phase 10: Cross-Viewport QA, Accessibility, Performance & Pre-Release Gate
**Goal:** Full visual, WCAG 2.2 AA, and regression verification across all required viewports.  
- Capture final before/after screenshots across `1920x1080`, `1600x900`, `1440x900`, `1280x800`, `1024x768`, `768x1024`, `430x932`, `390x844`, `375x812`, `360x800` + mobile software-keyboard open check on `/login` & `/chats`.  
- Keyboard-only & screen-reader smoke check, `prefers-reduced-motion` check, `200%` text zoom reflow check, Next.js bundle/LCP check, and full workspace `build`, `typecheck`, and `test` runs.  
- **(Note on Staff/Reviewer UI):** `0` web reviewer routes exist today; manual verification uses CLI `scripts/review-verification-queue.mjs` + API (`ReviewerGuard`). Reviewer web UI is omitted unless separately commissioned.  
**Exit Gate:** Owner sign-off before any PR merge or production deployment.
