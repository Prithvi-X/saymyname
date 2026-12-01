# THE INTERVAL: PIXEL SIGNAL — Phase 9 Privacy, Visibility & Account Security Specification

**Components:** `apps/web/components/profile/VisibilitySection.tsx`, `apps/web/components/profile/AccountSecuritySection.tsx`, `apps/web/components/profile/LivePreviewAndModals.tsx` (`DeleteAccountDialog`)  
**Route Host:** `/profile` (`Visibility` and `Account` tabs, `#account-security` hash deep link)

---

## 1. Discoverability & Privacy Commitments (`VisibilitySection`)
- **Supported Server States:**
  - `Published (Live)` (`isPublished && !isPaused`): surfaced to eligible peers in Discover.
  - `Paused (Hidden from new peers)` (`isPaused`): hides from new Discover batches via `api.togglePublish(false)` without affecting existing mutual matches, active conversations, messages, or Trust & Safety records.
  - `Draft (Not published)`: requires at least 1 validated R2 portrait photo and explicit Safety & Community Commitments consent (`acceptGuidelinesConsent: true` via `api.publishProfile`) to publish.
- **Truth-in-Controls:** Displays only controls actually backed by server APIs (`Publish` / `Pause Discovery Visibility` + `View Peer Preview`). Zero fabricated per-photo toggles or pseudo-incognito switches.

## 2. Confidential Account, Verification & Security Controls (`AccountSecuritySection`)
- **Verified Enrolment Summary:** Shows server-verified `18+ Adult Verified` and `IITM Non-Campus BS Enrolled` track cards alongside the member's own confidential institutional email (`user?.email`, visible solely within this Account view) and institutional isolation notice (roll numbers, verification evidence, email, and exact DOB never leave confidential endpoints).
- **Session & Credential Actions:**
  - `Sign Out Other Active Devices`: invokes `POST /api/auth/revoke-others` (`api.revokeOtherSessions()`).
  - `Reset Password via Email`: routes cleanly to the migrated `/forgot-password` OTP/email flow (no fabricated in-page `/change-password` form was invented because backend `identity.controller.ts` does not expose an authenticated password-change endpoint).
  - `Sign Out`: clears current session via `AuthProvider.logout()`.
- **Account Deletion (`DeleteAccountDialog`):** Invokes `DELETE /api/bff/v1/identity/me` (`api.deleteAccount`) preserving current-password check (`PasswordInput theme="pixel-signal"`, when `hasPassword !== false`), exact confirmation phrase `"DELETE MY ACCOUNT"`, 30-day DPDP purge notice + safety/legal hold caveat, cache purge (`clearAllQueryCache()`), and `/login?deleted=1` redirect.
