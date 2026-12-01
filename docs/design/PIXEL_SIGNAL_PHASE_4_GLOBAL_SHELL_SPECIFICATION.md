# THE INTERVAL: PIXEL SIGNAL — Phase 4 Global Shell Specification

**Branch:** `design/pixel-signal-foundation`  
**Status:** Implemented (Phase 4 Global Shell Migration Only; Page Bodies Preserved Until Phase 5+)  
**Owned Modules:** `apps/web/lib/shell-routes.ts`, `apps/web/components/SiteChromeGuard.tsx`, `apps/web/components/Navbar.tsx`, `apps/web/components/BottomNav.tsx`, `apps/web/components/PublicFooter.tsx`, `apps/web/components/brand/{Logo,Wordmark,index}.ts`, `apps/web/app/layout.tsx`, `apps/web/app/globals.css`

---

## 1. Explicit Route Classification (`apps/web/lib/shell-routes.ts`)

`classifyShellRoute(pathname)` assigns every route deterministically using full segment prefix matching (`pathname === route || pathname.startsWith(route + '/')`):

| Category (`ShellRouteKind`) | Matched Routes | Header Mode | Footer | Mobile BottomNav |
|---|---|---|---|---|
| `public` | `/`, `/eligibility`, `/safety`, `/privacy`, `/terms`, `/support` | Public Header (`Eligibility`, `Safety`, `Sign In`, `Sign Up`) or Member Header if `ACTIVE_MEMBER` | Rendered (`PublicFooter`) | Rendered on `< 768px` only if `ACTIVE_MEMBER` |
| `auth` | `/login`, `/register`, `/onboarding`, `/forgot-password`, `/reset-password` | Public Header (or `Continue Setup` + `Sign Out` when incomplete session) | Rendered (`PublicFooter`) | Hidden (`null`) |
| `member` | `/discover`, `/likes`, `/matches`, `/chats`, `/profile` | Member Header (`Discover`, `Likes`, `Matches`, `Chats`, `Profile`) | **Omitted** (`null`) | Rendered on `< 768px` (`ACTIVE_MEMBER` only) |
| `dev` | `/__dev`, `/__dev/*` | **Omitted** (`SiteChromeGuard` renders `{children}` directly) | **Omitted** | **Omitted** |

Unknown non-dev routes (e.g., 404 boundaries) safely default to `'public'`.

---

## 2. Public & Authentication Navigation (`Navbar.tsx`)

- **Surface & Borders:** Opaque `#0D172A` (`var(--smn-ps-coal)`) with `1px solid #2B4266` bottom border (`h-[64px] md:h-[68px]`, `sticky top-0 z-50`).
- **Left Brand Anchor:** `<Logo size="sm" brandSystem="pixel-signal" />` combining `PixelSignalMark` (`compact` on `< lg`, `color` on `lg+`, `centerTone="rose"`) and `SayMyName` `Wordmark` with Electric Blue interval dot (`#1677F2`).
- **Desktop (`>= 768px`, `md+`):**
  - Center links: `Eligibility` (`/eligibility`), `Safety` (`/safety`) (plus `#how-it-works` when `editorialEnabled && pathname === '/'`), highlighted via `2px` `#1677F2` active bottom rule and `aria-current="page"`.
  - Right actions (`hidden md:flex`):
    - Unauthenticated: quiet bordered `Sign In` (`/login`) + Accessible Cobalt `Sign Up` (`/onboarding`, `#1263CC` / hover `#0F56B5`). Zero pink CTA buttons; zero decorative arrows.
    - Incomplete account (`isAuthenticatedIncomplete`): `Continue Setup` (`/onboarding`) + `Sign Out` (`logout()`).
- **Mobile (`< 768px`):**
  - Compact header (`Logo` + `44×44px` menu toggle `#mobile-public-drawer`).
  - Strictly unified breakpoint at `768px` (`hidden md:flex` vs `md:hidden`), eliminating the prior `640–767px` mismatch where desktop buttons and hamburger icon rendered simultaneously.
  - Accessible drawer enforces `aria-expanded`, `aria-controls="mobile-public-drawer"`, `Escape` close with focus return to toggle button, pointer-outside dismissal, navigation-change auto-close, and background `document.body.style.overflow = 'hidden'` scroll lock.

---

## 3. Authenticated Member Navigation & Breakpoint Architecture (`Navbar.tsx` + `BottomNav.tsx`)

### Desktop & Tablet Member Header
- **Active State Binding:** Connected exclusively to live `AuthProvider` (`lifecycleState === 'ACTIVE_MEMBER' || authState === 'VERIFIED_MEMBER'`).
- **Verification State:** Single compact shield badge (`#132B24` / `#77C5A1`) rendered only when `user?.lifecycleState === 'ACTIVE_MEMBER' || Boolean(user?.eligibility?.discoveryEligible)` — never hardcoded and never duplicated on header avatars.
- **Responsive Collision Prevention (`1920px → 768px`):**
  - **1280px+ (`xl:`):** Left Lockup + 5 centered tabs (`Discover`, `Likes`, `Matches`, `Chats`, `Profile`) + `Verified` pill + `Avatar` + sanitized `displayName` link (`/profile`) + `Sign Out`.
  - **1024px–1279px (`lg:`):** Display name label collapses (`hidden xl:inline`), preserving `Avatar` + `Verified` + `Sign Out` with ample breathing room.
  - **768px–1023px (`md:`):** Compact `compact` brand mark + tighter tab padding (`px-2.5 text-[13px]`) + icon-only Verified shield (`sr-only lg:not-sr-only`) + compact `Account` dropdown (`#member-account-menu` exposing member name, verification status, `Profile & Account`, `Safety & Consent`, and `Sign Out`). Resolves historical `768px` logo/tabs/badge overlap with zero collisions across `1024`, `900`, `820`, `768`.

### Mobile Member Header & Docked BottomNav (`< 768px`)
- **Mobile Header:** Left brand lockup + compact Verified shield + `Account` menu button (`>= 44×40px`). **Does not duplicate** the 5 member navigation links.
- **Mobile BottomNav (`BottomNav.tsx`):** Fixed bottom navigation bar (`h-[62px]`, `#0D172A`, top `#2B4266` hairline, `pb-[env(safe-area-inset-bottom,0px)]`, `.nav-mobile-bar`), strictly visible below `768px` (`@media (max-width: 767.98px)`) and hidden at `>= 768px`. Contains `Discover`, `Likes`, `Matches`, `Chats`, `Profile` with `>= 44px` touch targets, `aria-current="page"`, `#1677F2` active top bar, and `#6BB5FF` active icon tint. Aligned `@media (max-width: 767.98px)` cleanly eliminates the previous `767px` 1px dead zone between CSS media queries and Tailwind `md:` (`768px`).

---

## 4. Public Footer (`PublicFooter.tsx`)

- Opaque Void `#070B16` background with `#2B4266` hairline top border.
- Displays Pixel Signal `Logo`, Phase 1 IITM BS 18+ eligibility summary, explicit non-affiliation disclaimer, streamlined navigation links (`Eligibility`, `Safety`, `Sign In`, `Sign Up`, `Privacy`, `Terms`, `Support`), optional configured `supportEmail` (`#6BB5FF`), and minimal bottom baseline.
- Automatically returns `null` on authenticated member workspace routes (`isMemberWorkspaceRoute(pathname)`).
