# Pixel Signal Phase 6 — Onboarding Specification

> THE INTERVAL: PIXEL SIGNAL — Five-Stage Onboarding Architecture

## 1. Overview

The SayMyName onboarding flow is a five-stage verified registration experience exclusively for adults (18+) currently enrolled in the four approved IIT Madras non-campus BS programme families.

The original 1,371-line monolithic `onboarding/page.tsx` has been modularised into a ~530-line orchestrator with seven extracted subcomponents while preserving 100% of the backend state machine, all API integrations, and R2 presigned upload flows.

### Route

`/onboarding` — public entry point (no session required for Step 01).

### Stages

| Step | Num | Stage Key | Component | Purpose |
|---|---|---|---|---|
| 01 | Account | `register` | `StepAccountForm` | IITM email + password registration |
| 02 | Email OTP | `otp` | `StepEmailOtpForm` | 6-digit institutional email verification |
| 03 | Age 18+ | `age` | `StepAgeForm` | Date of birth eligibility gate |
| 04 | BS Track | `student` | `StepStudentTrackForm` | Programme family + pathway + evidence |
| 04B | Review | `review` | `StepVerificationReview` | Pending/needs-info/rejected states |
| 05 | Profile | `profile` | `StepProfileSetup` | 5-tab profile builder + publish |

## 2. Backend State Machine

The orchestrator maps `AccountLifecycleState` (from `@saymyname/contracts`) to view stages:

```
UNAUTHENTICATED ──────────── register (or otp if ?stage=otp&email=...)
EMAIL_PENDING ────────────── otp
AGE_VERIFICATION ─────────── age
STUDENT_VERIFICATION ──────── student
VERIFICATION_PENDING ──────── review
VERIFICATION_NEEDS_INFORMATION review
VERIFICATION_REJECTED ──────── review
PROFILE_INCOMPLETE ─────────── profile
ACTIVE_MEMBER ──────────────── redirect to /discover
SUSPENDED ──────────────────── suspended (blocked message)
```

This mapping is implemented in a `useEffect` that runs on `[authLoading, lifecycleState]` changes. The backend `lifecycleState` is authoritative — the UI never self-advances without a successful API response and `refreshUser()`.

## 3. Stage 01 — Account Registration (`StepAccountForm`)

### Fields

| Field | Type | Required | Validation |
|---|---|---|---|
| IITM Student Email | email | Yes | Must match approved BS domains |
| Public First Name / Pseudonym | text | No | Cannot be email/roll number |
| Password | password | Yes | Minimum 8 characters |
| Confirm Password | password | Yes | Must match password |

### Approved Domains

- `@study.iitm.ac.in`
- `@ds.study.iitm.ac.in`
- `@es.study.iitm.ac.in`

### API Call

`api.register({ email, password, displayName? })` → sets `cooldownSeconds`, optional `devOtp`, transitions to OTP stage.

### Privacy

- Display name helper text: "Keep full legal name, roll number, and phone number private."
- `isPrivateIdentifierLike()` check blocks email/roll patterns in display name.

## 4. Stage 02 — Email OTP Verification (`StepEmailOtpForm`)

### Fields

| Field | Type | Validation |
|---|---|---|
| 6-Digit Code | text (inputMode numeric) | Exactly 6 digits |

### Display

- Masked email destination: first 2 characters + `***@domain`
- Dev environment: shows `devOtpHint` in info alert
- Resend button with cooldown timer (default 60s)
- Optional "Change Email" button (only when `UNAUTHENTICATED`)

### API Calls

- `api.verifyOtp({ email, otp })` → verifies email ownership
- `api.resendOtp(email)` → resets cooldown timer

### OTP Security

- OTP input strips non-digits: `value.replace(/\D/g, '').slice(0, 6)`
- Cooldown prevents rapid resend
- Server validates expiry and retry limits (unchanged)

## 5. Stage 03 — Age 18+ Verification (`StepAgeForm`)

### Fields

| Field | Type | Required | Validation |
|---|---|---|---|
| Date of Birth | date | Yes | Must calculate to ≥18 years |

### API Call

`api.verifyAge({ dateOfBirth })` → server-side age calculation and enforcement.

### Privacy

- DOB is stored privately for eligibility only
- Never displayed on member profiles
- Never exposed in client logs or screenshots
- Helper: "Under-18 accounts are automatically denied dating capabilities in accordance with Phase 1 safety rules."

## 6. Stage 04 — IITM BS Track Selection (`StepStudentTrackForm`)

### Programme Families (Exactly 4)

| Enum Value | Label |
|---|---|
| `data_science_applications` | BS in Data Science and Applications |
| `electronic_systems` | BS in Electronic Systems |
| `aeronautics_space` | BS in Aeronautics and Space Technology |
| `management_data_science` | BS in Management and Data Science |

### Academic Levels

| Code | Label |
|---|---|
| `foundation` | Foundation Level |
| `diploma` | Diploma Level |
| `degree` | BS Degree Level |

### Evidence Upload (Optional)

| Type | Label |
|---|---|
| `none` | Verify via institutional email first |
| `student_enrolment_letter` | IITM BS Enrolment / Bonafide Letter |
| `iitm_portal_screenshot` | IITM Student Portal Dashboard Screenshot |
| `term_fee_receipt` | Current Term Fee Receipt |

**Security**: "Never upload Aadhaar, PAN, passport, or driver's licence documents."

### Upload Flow

1. `api.presignVerificationEvidence({ evidenceType, mimeType, fileSizeBytes })`
2. `api.uploadToPresignedUrl(uploadUrl, file)` — direct R2 upload
3. `api.verifyStudent({ programmeFamily, pathwayCode, evidenceObjectKey?, ... })`

## 7. Stage 04B — Verification Review (`StepVerificationReview`)

Displays current verification status for three lifecycle states:

| State | Badge | Heading | Actions |
|---|---|---|---|
| `VERIFICATION_PENDING` | Warning "Pending Review" | "Enrolment Under Review" | Refresh Status |
| `VERIFICATION_NEEDS_INFORMATION` | Warning "Needs Information" | "Additional Verification Details Required" | Refresh Status, Resubmit Details |
| `VERIFICATION_REJECTED` | Danger "Not Eligible" | "Verification Not Approved" | Refresh Status |

Shows age status and student enrolment status from `user.eligibility`. Displays verification case log with check type, provider code, status, and rejection reasons.

## 8. Stage 05 — Profile Setup (`StepProfileSetup`)

### Sub-tabs

1. **Basic Info**: Display name*, term/year, city, state
2. **Bio & Intent**: Short bio (20+ chars, max 500), dating intention selector
3. **Interests**: Toggle 2-5 interests from server catalog
4. **Prompts**: Select featured prompt, write answer (max 240 chars)
5. **Photos & Publish**: Upload (1-6 photos), checklist, consent gate, publish

### Publication Checklist

- ✓ Display name set (≥2 characters)
- ✓ Bio is 20+ characters
- ✓ At least 2 interests selected
- ✓ At least 1 photo uploaded

### Consent Gate

Must accept Guidelines, Terms, and Privacy Policy with checkbox. Confirms 18+ and current IITM BS enrolment.

### Photo Upload Flow

1. Client-side validation: supported MIME types, max 10 MB
2. `api.presignPhoto({ filename, mimeType, fileSizeBytes })`
3. `api.uploadToPresignedUrl(uploadUrl, file)` — direct R2 upload
4. `api.addPhoto({ s3Key, mimeType, isPrimary })`
5. `loadVerificationAndDraft()` refreshes photo list

### Draft Save

Profile drafts can be saved at any sub-tab without photos. `api.updateProfile()` persists all fields. Draft hydration occurs on stage entry via `loadVerificationAndDraft()`.

### Live Card Preview

Right sidebar (desktop) shows real-time preview of:
- Primary photo (or placeholder PixelSignalMark)
- Programme badge
- Display name
- Term/year
- Location
- Bio (3-line clamp)

### Publish Flow

1. `handleSaveProfileDraft()` — saves current draft silently
2. `api.publishProfile({ isPublished: true, acceptGuidelinesConsent: true })`
3. `refreshUser()` → lifecycle transitions to `ACTIVE_MEMBER`
4. Redirect to `/discover`

## 9. Progress Indicator (`OnboardingProgress`)

### Visual Design

- 5-segment horizontal bar using `grid grid-cols-5`
- Completed steps: green (`#77C5A1`) bar + checkmark icon
- Active step: blue (`#1677F2`) bar + cyan number + bold white label
- Upcoming steps: dark (`#1D2D4C`) bar + muted number + muted label

### Responsive

- Mobile: Short labels (`Account`, `Verify`, `18+`, `Track`, `Profile`)
- Desktop: Full labels (`Account`, `Email OTP`, `Age 18+`, `BS Track`, `Profile`)
- Zero wrapping verified at 360px minimum width

### Header

Shows "Step 01 of 05" counter + current step label.

## 10. Onboarding Helpers (`onboarding-helpers.ts`)

Extracted pure functions:

| Function | Purpose |
|---|---|
| `resolveOnboardingStepIndex(stage)` | Maps view stage to 0-4 step index |
| `maskEmailForDisplay(email)` | First 2 chars + `***@domain` |
| `validateRegisterInputs(email, pw, confirm)` | IITM domain + 8-char + match |
| `validateOtpInput(otp)` | 6-digit extraction + validation |
| `validateResetPasswordInputs(token, pw, confirm)` | Token presence + 10-char + match |
| `buildSafeOtpResumeHref(email, returnUrl)` | Safe `/onboarding?stage=otp&email=...` link |

## 11. Responsive Design

### Breakpoints

- **≥1024px (lg)**: Profile setup uses 12-col grid (7-col form + 5-col preview)
- **768-1023px**: Single column, stacked form + preview
- **<768px**: Full-width forms, stacked sub-tabs, touch-optimised

### Key Adaptations

- Programme family radio cards: 2-column grid on sm+, single column on mobile
- Academic level buttons: 3-column grid on sm+, single column on mobile
- Password fields: 2-column grid on sm+, stacked on mobile
- Profile sub-tabs: Horizontal scroll with `overflow-x-auto`
- Photo grid: 3 columns at all sizes

## 12. Error and Recovery

### Incomplete Onboarding Recovery

- URL parameter `?stage=otp&email=...` resumes OTP verification
- Login `EMAIL_NOT_VERIFIED` error provides direct OTP resume link
- `loadVerificationAndDraft()` hydrates saved profile state
- Draft save works at any profile sub-tab

### Error State Pattern

All subcomponents use `error: string | null` and `notice?: string | null`:
- Error → `OnboardingAlert variant="danger"`
- Notice → `OnboardingAlert variant="info"`
- Success → `OnboardingAlert variant="success"`

## 13. Security and Privacy Invariants

| Requirement | Implementation |
|---|---|
| 18+ only | Server-side `calculateAgeYears()` + `api.verifyAge()` |
| 4 programmes only | `PROGRAMME_OPTIONS` hardcoded from `ProgrammeFamily` enum |
| No gov-ID uploads | UI text warns against Aadhaar/PAN/passport |
| Email masked | `maskEmailForDisplay()` in OTP UI |
| No roll numbers in names | `isPrivateIdentifierLike()` check |
| Interest max 5 | `prev.length < 5` guard in `toggleInterest()` |
| Bio max 500 chars | `maxLength={500}` on textarea |
| Photo max 10 MB | Client + server validation |
| Consent required | `canPublish` requires `acceptGuidelinesConsent` |
| Draft save safe | No personal data in localStorage |
