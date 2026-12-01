# Pixel Signal `/login` Visual Restoration Report

**Repository:** `I:\saymyname`  
**Branch:** `design/pixel-signal-foundation` (at clean starting commit `df62ecb31fc86555143864d6683321ca6faac77b`; no new commits, pushes, or deployments performed)  
**Scope:** Production Sign-In experience (`apps/web/app/login/page.tsx`) and scoped visual canvas (`apps/web/components/auth/LoginCanvas.tsx`), top-nav integration (`apps/web/components/Navbar.tsx`), and Pixel Signal diagonal composition (`apps/web/components/pixel-signal/pixel-field-data.ts`, `PixelSignalField.tsx`).

---

## 1. Original Visual References Inspected

1. User-supplied primary reference sign-in composition (`media_1796128865229_9975c2a2.jpg`) and variant exploration (`media_1796128875306_ddf49b8d.jpg`).
2. `I:\saymyname\new-design insp\Futuristic Member Sign In Interface.png`.
3. `I:\saymyname\new-design insp\SayMyName_Pixel_Signal_Full_Website_Redesign_Specification_v1.0.docx`.
4. Existing production login (`apps/web/app/login/page.tsx`), `AuthSplitShell`, `PixelSignalField`, `PixelSignalMark`, `Navbar`, and design tokens.

---

## 2. Problems in the Previous Production Implementation

- **Boxed Left Card:** Left artwork sat inside a bordered `rounded-[12px] bg-[#0A1430]` container rather than opening into a unified full-bleed dark page canvas, leaving dead dark surrounds on desktop (`1920x1080`, `1440x900`) and disappearing completely on tablet/mobile (`hidden lg:flex`).
- **Incorrect Pixel Field Movement:** `buildDesktopCells()` clustered pixels in a dense vertical column (`colEnvelope` around `x = 600`) rather than reproducing the diagonal upper-left electric-blue waterfall, wide quiet headline negative space, sparse outer micro particles, and lower-left diagonal electric-pink stream.
- **Overloaded Left Hierarchy:** Included a small framed icon, `THE INTERVAL` / `Verified IITM BS Cohort` eyebrow labels, a long explanatory paragraph, and a two-column `Mutual Consent` / `Private Verification` block competing with the headline.
- **SaaS-Style Form Card & Copy Noise:** Displayed `MEMBER SIGN IN`, `Sign in to SayMyName`, subtitle paragraph, verbose labels, boxed session callout, divider, `New to SayMyName?`, and redundant registration CTA on desktop despite `Sign Up` in the header.

---

## 3. Changes to the Full-Page Composition

- Added dedicated `LoginCanvas` (`apps/web/components/auth/LoginCanvas.tsx`, exported from `apps/web/components/auth/index.ts`) scoped strictly to `/login` so `AuthSplitShell` remains completely intact for `/forgot-password` and `/reset-password`.
- Extended the unified dark `#060A15` canvas seamlessly under the transparent desktop `<Navbar>` via `-mt-[64px] md:-mt-[68px] pt-[64px] md:pt-[68px]`.
- Made `<Navbar>` render transparently over `/login` (`md:bg-transparent border-b border-transparent` when mobile drawer is closed; solid `#070B16` backdrop on opened drawer and untouched on every other route).

---

## 4. Background & Pixel-Field Changes

- **`apps/web/components/pixel-signal/pixel-field-data.ts`:** Replaced the vertical cluster `colEnvelope` in `buildDesktopCells()` with:
  - Upper-left/top diagonal electric-blue/cyan waterfall sweeping down-right along `395 + cy * 0.68` (`#35C8F4` crest -> `#1677F2` -> `#1249A8` / `#0F2557`),
  - Wide quiet dark negative-space pocket (`x < 410, 170 <= y <= 670`) behind the brand mark & headline,
  - Sparse isolated peripheral blue fragments (`x: 680..860`),
  - Lower-left diagonal electric-pink/rose flow (`980 - cx * 0.56` inside `y >= 640, x <= 560`) with `#F2789F` / `#EB37A8` / `#835BE7` cells,
  - Preserved zero-cell right content zone (`x: 880..1460`) and `DESKTOP_PIXEL_CELLS` / `MOBILE_PIXEL_CELLS` invariant bounds.
- **`apps/web/components/pixel-signal/PixelSignalField.tsx`:** Calibrated diagonal blue/cyan and lower-left rose lighting gradients and added a faint local `36px` structural grid masked strictly behind the upper diagonal and lower-left trails on `variant="auth"`.

---

## 5. Left Brand Composition Changes

- Removed every card border, fill, shadow, `THE INTERVAL` / cohort labels, long subheadline, and two-column footer inside the left hero.
- Rendered the existing `PixelSignalMark` (`variant="color"`, `centerTone="rose"`, `size={72}` desktop / `46` mobile) floating cleanly above **`Two identities. / One quiet interval.`** (`font-display font-bold`, large white Instrument Sans).

---

## 6. Form Panel Changes

- Framed the right-side sign-in panel (`w-full max-w-[540px] lg:max-w-[580px] rounded-[16px] bg-[#070E20]/[0.92] border border-[#2C6EC4]/65`) with restrained cobalt/cyan rim illumination and `SteppedPixelCorner` 4px-grid cyan/blue stepped pixels masking the underlying corner curves at opposite top-left and bottom-right corners.
- Added pixel mosaic art accents inside the right edge of the primary `Sign In` button and navbar `Sign Up` pill.
- Added a subtle `"New to SayMyName?"` + `"Create an account"` row inside the panel above the quiet session disclosure line.
- Heading changed to **`Sign In`** with no eyebrow above it.
- Kept existing `Input` & `PasswordInput` controls with envelope and lock `leftIcon`s, placeholders `"IITM study email"` and `"Password"`, visually hidden `<label className="sr-only">` labels for screen readers, accessible eye visibility toggle, right-aligned **`Forgot password?`** link, and full-width gradient cyan-cobalt **`Sign In`** primary button (no arrow suffix, WCAG AA `>= 4.9:1` contrast across gradient stops).

---

## 7. Removed Redundant Elements

- Removed from `/login`: left card wrapper, cohort badge, `THE INTERVAL` / `MEMBER SIGN IN` eyebrows, `Sign in to SayMyName` heading & subtitle, external visible email/password field labels (replaced by accessible icons + `sr-only` `<label>`s), bottom two-column consent summary cards inside the hero, boxed `Protected httpOnly session` container, and duplicate desktop `"Create an account"` block.
- Preserved: inline restrained disclosure (`18+ verified IITM BS · Protected httpOnly session`), conditional `accountDeleted` and auth error / OTP-resume banners, `Forgot password?` link, and mobile-only `md:hidden` `"Create an account"` registration link.

---

## 8. Responsive Implementation

Tested across all 9 required viewports with zero horizontal overflow (`horizOv: false`) and zero public footer (`footerCount: 0`):
- `1920x1080` (`1080px` exact viewport fit)
- `1440x900` (`900px` exact viewport fit)
- `1280x800` (`800px` exact viewport fit)
- `1024x768` (`768px` exact viewport fit; improved from `771px` baseline)
- `768x1024` (`1024px` exact viewport fit; stacked hero + centered atmospheric panel)
- `430x932` (`932px` exact viewport fit)
- `390x844` (`844px` exact viewport fit)
- `390x540` (`673px` natural document scroll; improved from `777px` baseline)
- `360x800` (`800px` exact viewport fit)

---

## 9. Existing Authentication Behaviour Preserved

- Preserved `api.login`, `hydrateSessionUser`, `ACTIVE_MEMBER` vs incomplete onboarding routing, `buildSafeOtpResumeHref`, `resolveSafeReturnUrl`, client-side email/password validation, server error handling (`EMAIL_NOT_VERIFIED` OTP resume link), `accountDeleted` notice (`?deleted=1`), loading `aria-busy` state, and CSRF/httpOnly cookie session behaviour verbatim.

---

## 10. Google OAuth Intentionally Not Introduced

- Neither Google OAuth UI buttons, `"or"` dividers, placeholder providers, nor OAuth routes were added to production `/login`, respecting existing NestJS API and Web BFF boundaries.

---

## 11. Screenshots Captured

- Baseline captures: `docs/design/pixel-signal/login-restoration/before/login-*.png` (all 9 viewports)
- Restored captures: `docs/design/pixel-signal/login-restoration/after/login-*.png` (all 9 viewports) and metrics in `metrics.json`

---

## 12. Tests & Build Verification

- `@saymyname/design-tokens` typecheck (`npm --prefix packages/design-tokens run typecheck`): **PASS**
- `@saymyname/web` typecheck (`npm --prefix apps/web run typecheck`): **PASS**
- Full Web unit test suite (`Set-Location apps/web; node --test test/*.test.ts`): **PASS (`93/93` tests passed, `0` failed, `0` skipped)**, including new `apps/web/test/pixel-signal-login-restoration.test.ts` and updated heading assertion in `apps/web/test/pixel-signal-phase6-auth.test.ts`
- Clean Next.js production build (`npm --prefix apps/web run build`): **PASS** (`33/33` routes compiled cleanly)
- Playwright interactive & reduced-motion regression (`capture-login-restoration.mjs --after`): Verified empty email/password validation, password show/hide toggle (`password` -> `text`), mocked 401 server error banner, mocked network failure alert, `aria-busy="true"` loading state during delayed response, mobile drawer open/Escape close, `prefers-reduced-motion: reduce`, and `/forgot-password` boxed `AuthSplitShell` isolation. *(Note: Backend live login was tested with Playwright HTTP route mocks for the `/api/auth/login` negative/loading cases on the frontend build.)*

---

## 13. Remaining Visual Limitations

- Primary reference explores a soft neon cyan-white gradient (`"Sign In"` button) against pure white text; to maintain WCAG 2.2 AA contrast (`>= 4.5:1`) on `#FFFFFF` text across all stops, the restored button calibrates the cyan-cobalt gradient within accessible `#136BD0`–`#0D4FA8` stops paired with a `#5CB8FF` edge highlight.

---

## 14. Git State Confirmation

- All work remains uncommitted on local branch `design/pixel-signal-foundation`; no commits, pushes, merges, or deployments occurred during this task.
