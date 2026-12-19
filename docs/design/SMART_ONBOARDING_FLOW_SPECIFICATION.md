# Smart Onboarding Flow Specification

**Frontend Entry:** [onboarding/page.tsx](file:///i:/saymyname/apps/web/app/onboarding/page.tsx)  
**Components:** [StepAccountForm.tsx](file:///i:/saymyname/apps/web/components/onboarding/StepAccountForm.tsx), [IdentityRecognitionCard.tsx](file:///i:/saymyname/apps/web/components/onboarding/IdentityRecognitionCard.tsx), [OnboardingProgress.tsx](file:///i:/saymyname/apps/web/components/onboarding/OnboardingProgress.tsx)

---

## 1. Adaptive Progress Modes

### Mode A: Smart IITM Google Flow (3 Steps)
Used automatically when `user.authMethods.googleLinked || user.eligibility.credentialSource === 'IITM_ISSUED_STUDENT_EMAIL'`:
1. **Step 01 · IITM Google:** User clicks **Continue with IITM Google** (`StepAccountForm` or `/login`), sees clear pre-consent explanation covering programme detection + optional `user.birthday.read` age check.
2. **Step 02 · Identity & Age:**
   - Displays `IdentityRecognitionCard`: *"Your IITM identity is recognised."* showing Verified Institutional Email, Detected Programme (with `Report incorrect mapping` link), optional Admission Entry Cohort (`January 2026`), and 18+ status. Never shows roll numbers or raw DOB.
   - **Happy path (complete 18+ Google birthday):** Email, programme, student credential (`IITM_ISSUED_STUDENT_EMAIL`), and 18+ age are already `approved` (`PROFILE_INCOMPLETE`) → onboarding jumps directly into Profile Creation!
   - **Fallback path (birthday missing/denied/partial):** Routes cleanly to `AGE_VERIFICATION` displaying fallback explanation, manual `StepAgeForm`, and optional `Retrieve Birthday from IITM Google` retry button.
   - **Under-18 path:** Routes to `VERIFICATION_REJECTED`.
3. **Step 03 · Profile:** User completes chosen public display name (no Google photo or roll number auto-published), bio, interests, prompt, portrait photo, and community guidelines consent → `publishProfile` transitions to `ACTIVE_MEMBER` (`/discover`).

### Mode B: Standard Institutional Email & Password Flow (5 Steps — Preserved)
Legacy / fallback registration without IITM Google continues identically across Steps `01 Account` → `02 Email OTP` → `03 Age 18+` → `04 BS Track` → `05 Profile`.
