# Google Sign-Up & Onboarding Integration Flow

**Route:** `/onboarding` (Steps 01–05 preserved)  
**Components:** `apps/web/app/onboarding/page.tsx`, `apps/web/components/onboarding/StepAccountForm.tsx`

---

## 1. Preserved 5-Stage Gate

1. **Step 01 — Account (`register`):** Institutional email (plus optional public pseudonym/first name, optional Google entry).
2. **Step 02 — Email OTP (`otp`):** Mandatory 6-digit OTP sent exclusively to the IITM non-campus BS study email (`10m` expiry, `60s` cooldown, max `5` attempts).
3. **Step 03 — Age 18+ (`age`):** Mandatory DOB verification screen (`>= 18` years, kept private).
4. **Step 04 — BS Track & Review (`student` / `review`):** One of 4 approved non-campus BS programme families + pathway + manual enrolment review.
5. **Step 05 — Profile (`profile`):** Explicit user-authored public display name, bio, interests, prompts, private R2 portraits, and community guidelines consent.

---

## 2. Google Sign-Up Paths

### Path A: User Starts at `/onboarding` -> `Continue with Google`
1. `StepAccountForm` displays the official dark-theme Google button above an `"or continue with email"` divider **only when `GOOGLE_OAUTH_ENABLED=true`**.
2. Completing Google OAuth creates an opaque `HttpOnly` reservation (`smn_google_signup`) stored server-side in `oauth_transactions` (`kind = 'google_signup_pending'`).
3. `/onboarding?google=1` switches Step 01 into institutional-email verification mode (`googleSignupActive = true`):
   - Displays verified Google status (`emailHint`, e.g., `p***@gmail.com`) and an option to `"Use email & password instead"` (`DELETE /api/auth/google/signup-status`).
   - Collects **IITM Student Email** + optional **Public First Name or Pseudonym** (never pre-filled from Google profile name/photo).
   - Omits password creation fields (`password_hash = null`).
4. Submitting calls `POST /api/auth/google/complete-signup` -> atomically validates `isApprovedIitmBsEmail`, creates `Account (registered)` + `ExternalIdentity` + `AccountEligibility` + `OtpChallenge`, dispatches OTP to the institutional inbox, clears `smn_google_signup`, and advances cleanly to **Step 02 (`otp`)**.

### Path B: Unlinked Google Identity Initiated From `/login`
1. User clicks **Sign in with Google** on `/login` using a Google `sub` with no linked SayMyName account.
2. Backend does **not** auto-create an active member and does **not** merge by email.
3. BFF redirects to `/onboarding?google=1&from=signin` with a non-enumerating banner instructing the user either to enter their IITM BS email to register or to Sign In with email/password to link Google from Account Security.

### Path C: Resuming Interrupted Onboarding
- **Interrupted before Step 02 OTP verification:** Re-authenticating with the same linked Google `sub` detects `emailVerifiedAt === null`, avoids duplicate account creation, and redirects straight to `/onboarding?stage=otp&email=...` (`outcome = 'resume_otp'`).
- **Interrupted at Steps 03–05 or Pending Review:** Re-authenticating with Google issues a normal session for that account, and `/login` / `OnboardingPage` lifecycle sync resumes automatically at `AGE_VERIFICATION`, `STUDENT_VERIFICATION`, `VERIFICATION_PENDING`, `VERIFICATION_NEEDS_INFORMATION`, or `PROFILE_INCOMPLETE`.
- **Expired reservation / cancelled consent:** Displays clear fallback to restart Google auth or register with institutional email and password without leaving partial rows.
