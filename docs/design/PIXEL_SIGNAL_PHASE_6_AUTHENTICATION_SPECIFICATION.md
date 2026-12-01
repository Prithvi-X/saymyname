# Pixel Signal Phase 6 — Authentication Specification

> THE INTERVAL: PIXEL SIGNAL — Authentication Experience Architecture

## 1. Scope

This specification documents the production Pixel Signal authentication experience for SayMyName Phase 1:

- **`/login`** — Member Sign In
- **`/forgot-password`** — Account Recovery Request
- **`/reset-password`** — Set New Password
- **`/register`** — Safe redirect to `/onboarding`

These pages are public (no session required to reach them) but all authentication logic executes server-side via BFF API endpoints.

## 2. Visual System

### 2.1 Colour Tokens

| Token | Hex | Usage |
|---|---|---|
| Canvas | `#070B16` | Page background, deep surface |
| Surface | `#0D172A` | Card/panel background |
| Surface-alt | `#0A1430` | Brand canvas, pixel signal field |
| Border | `#2B4266` | Card borders, dividers |
| Border-hover | `#48699B` | Interactive hover state |
| Primary | `#1263CC` | Buttons, links |
| Primary-hover | `#1677F2` | Button hover, active tab |
| Accent-cyan | `#8CE7FF` | Monospace labels, links, focus rings |
| Accent-cyan-bright | `#5CB8FF` | Focus ring, active selection |
| Text-primary | `#F1F5FB` | Headings, primary content |
| Text-secondary | `#B6C3D6` | Body text, labels |
| Text-muted | `#8797B0` | Helper text, metadata |
| Alert-green | `#77C5A1` | Success indicators |
| Alert-red | `#F07878` | Error text, danger states |

### 2.2 Typography

- **Headings**: `font-display` (Instrument Serif fallback), bold, negative tracking
- **Labels**: `font-mono`, 11px, uppercase, wide letter-spacing (`0.16em`), cyan accent
- **Body**: System sans (Instrument Sans), 13-14px, relaxed leading
- **Code/Mono**: OTP fields, step counters, verification codes

### 2.3 Layout Architecture

| Shell Variant | Usage | Desktop | Mobile |
|---|---|---|---|
| `split` | Login, registration | 12-col grid: 6-col brand canvas + 6-col form | Compact identity strip + full-width form |
| `quiet` | Forgot/Reset password | Centered max-w-440px card | Same centered card, scaled |

### 2.4 Pixel Signal Integration

- `PixelSignalField variant="auth"` on login desktop brand canvas (medium intensity, subtle pink accent)
- `PixelSignalField variant="ambient"` on recovery pages and onboarding (low intensity, no pink)
- `PixelSignalMark` compact 24px with rose center tone in recovery page headers
- All pixel elements are `aria-hidden="true"` and `pointer-events-none`

## 3. Login (`/login`)

### 3.1 Layout

**Desktop (≥1024px)**: Two-column split. Left column contains PixelSignalField auth canvas with brand identity, headline ("Two identities. One quiet interval."), trust badges (Mutual Consent, Private Verification). Right column contains the sign-in form.

**Mobile (<1024px)**: Compact identity strip (PixelSignalMark + headline) followed by full-width form card.

### 3.2 Form Elements

1. **IITM Student Email** — `Input theme="pixel-signal"`, type email, autocomplete email
2. **Password** — `PasswordInput theme="pixel-signal"` with 44×44px WCAG visibility toggle
3. **Forgot password?** — Link to `/forgot-password`, positioned inline with password label
4. **Sign In** — `Button theme="pixel-signal" variant="primary" size="lg"`, full width
5. **Security notice** — Lock icon + httpOnly session description
6. **Create account** — Link to `/onboarding` with safe returnUrl forwarding

### 3.3 Error Handling

- Empty email → "Enter your IITM student email address."
- Empty password → "Enter your password."
- `EMAIL_NOT_VERIFIED` error code → Shows error + "Verify Email with OTP" link routing to `/onboarding?stage=otp&email=...`
- Generic API error → Displays server error message
- Account deleted (`?deleted=1`) → Success alert "Your account has been permanently deleted."

### 3.4 Session Flow

1. `api.login()` → server-side password verification
2. `hydrateSessionUser()` → stores session context
3. `ACTIVE_MEMBER` → redirect to `returnUrl` or `/discover`
4. Other lifecycle states → redirect to `/onboarding`

### 3.5 Security Boundaries

- **Zero Google OAuth** — No third-party SSO button
- **No decorative arrows** — Zero `→`, `←`, `➜`, `➝` glyphs
- **Safe returnUrl** — External URLs stripped before redirect
- **httpOnly session cookie** — Not accessible via JavaScript

## 4. Forgot Password (`/forgot-password`)

### 4.1 Layout

Uses `AuthSplitShell variant="quiet"` — centered card, max-width 440px.

### 4.2 Form Elements

1. **PixelSignalMark** compact icon + "Account Recovery" / "Reset your password" header
2. **IITM Student Email** — Validated against approved BS domains
3. **Send Reset Link** — Primary action button
4. **Back to Sign In** — Navigation link

### 4.3 Behaviour

- Invalid email domain → "Enter your verified IITM student email address."
- Successful submission → Generic success message (no account enumeration)
- Development mode → Shows `devResetToken` link to `/reset-password?token=...`
- Footer note: "Password reset tokens are single-use and do not reveal account registration status."

### 4.4 Anti-Enumeration

The generic success message is always shown regardless of whether the email exists. This prevents account existence probing.

## 5. Reset Password (`/reset-password`)

### 5.1 Layout

Uses `AuthSplitShell variant="quiet"` — centered card, max-width 440px.

### 5.2 Form Elements

1. **Reset Token** — Shown only when `?token` query parameter is absent
2. **New Password** — `PasswordInput`, minimum 10 characters, autocomplete new-password
3. **Confirm New Password** — `PasswordInput`, must match
4. **Update Password** — Primary action button
5. **Back to Sign In** — Navigation link

### 5.3 Validation

- Missing token → "Reset token is missing. Please use the link from your email or paste the token."
- Password < 10 chars → "New password must be at least 10 characters long."
- Mismatch → "Passwords do not match."
- Expired/invalid token → Server error message displayed

### 5.4 Success Flow

Shows success message + "Proceed to Sign In" styled button linking to `/login`.

Footer note: "Changing your password invalidates existing active sessions across devices."

## 6. Register (`/register`)

Preserved verbatim from pre-Pixel Signal. Server component that redirects to `/onboarding` with:

- Safe `stage` parameter forwarding (only `otp` accepted)
- Email forwarding (length ≤ 254, no CRLF injection)
- Safe `returnUrl` filtering (must pass `isSafeInternalReturnPath`)
- External URLs silently dropped

## 7. Shared Components

### 7.1 AuthSplitShell

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `'split' \| 'quiet'` | `'split'` | Layout mode |
| `headline` | `ReactNode` | "Two identities..." | Desktop hero headline |
| `subheadline` | `string` | Phase 1 description | Desktop hero subtext |
| `footerNote` | `string` | IITM independence note | Below-card footer |

### 7.2 PasswordInput

Wraps `Input` with accessible visibility toggle:
- 44×44px minimum touch target (WCAG AAA)
- `aria-pressed` state tracking
- `aria-label` for screen readers ("Show password" / "Hide password")
- Eye/eye-off SVG icons

### 7.3 OnboardingAlert

| Variant | Border Colour | Background | Icon Area Colour |
|---|---|---|---|
| `danger` | `#F07878` | `#1A0A0A` | Red |
| `warning` | `#F5B461` | `#1A1408` | Amber |
| `info` | `#5CB8FF` | `#0A1430` | Blue |
| `success` | `#77C5A1` | `#0A1A14` | Green |

## 8. Responsive Behaviour

### 8.1 Breakpoints

- **≥1024px (lg)**: Two-column split layout for login; full brand canvas visible
- **768-1023px**: Single column, compact identity strip, full-width forms
- **<768px**: Mobile-optimised, stacked layout, reduced padding

### 8.2 Key Mobile Adaptations

- Login brand canvas hidden; replaced with compact identity strip
- Form inputs maintain minimum 44px touch targets
- Password fields maintain visibility toggle accessibility
- No horizontal overflow at 360px minimum width

## 9. Accessibility

- All forms use `noValidate` for custom error presentation
- `aria-label` on password toggle buttons
- `aria-pressed` on visibility toggle state
- Focus indicators use `ps-focus-ring` utility (2px cyan ring)
- Semantic `<form>`, `<label>`, `<input>` relationships maintained
- Colour contrast ratios meet WCAG AA for all text/background combinations
- No `tabindex` manipulation that breaks natural tab order

## 10. Security Requirements Preserved

- Password hashing: Server-side only (unchanged)
- Session: httpOnly cookie (unchanged)
- OTP: 6-digit, server-validated, cooldown-gated (unchanged)
- CSRF: Server-side token validation (unchanged)
- Rate limiting: Server-enforced (unchanged)
- Safe redirects: `isSafeInternalReturnPath` validation (unchanged)
- No credential logging: Passwords, tokens, OTPs never logged
- No account enumeration: Forgot password returns generic message
