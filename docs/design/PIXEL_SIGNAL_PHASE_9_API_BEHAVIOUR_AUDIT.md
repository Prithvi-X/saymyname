# Phase 9 Profile, Preferences, Privacy & Account Backend Contract Audit

**Purpose:** Record verified frontend BFF endpoints, DTO constraints, and backend service contracts preserved verbatim during the Phase 9 Pixel Signal migration.

---

## 1. Profile & Catalog BFF Contracts (`services/api/src/modules/profiles/`)
- `GET /api/bff/v1/profiles/me` -> retrieves member profile (`id`, `accountId`, `displayName`, `programmeFamily`, `profileStatus`, `ageDisplayMode`, `bio`, `termOrYear`, `locationCity`, `locationState`, `intention`, `isPublished`, `isPaused`, `consentAcceptedAt`, `photos[]`, `interests[]`, `promptAnswers[]`, `preferences`). Warm-cached `120s` under `profile:me`.
- `GET /api/bff/v1/profiles/catalog` -> returns `interests[]`, `prompts[]`, `supportedImageMimes`, `heicSupported`. Cached `300s` under `profile:catalog`.
- `PUT /api/bff/v1/profiles/me` (`UpdateProfileDto`) -> enforces `displayName <= 50` (client also checks `isPrivateIdentifierLike`), `bio <= 500`, `termOrYear <= 60`, `locationCity <= 80`, `locationState <= 80`, `intention <= 80`, `ageDisplayMode in ['hidden', 'show_calculated_age']`, `interests: string[]`, `promptAnswers` (`answerText <= 250`). Invalidates `discover:` query cache and refreshes `AuthProvider` user state.
- `GET /api/bff/v1/profiles/me/preview` -> returns server-filtered public card view (`PublicPreviewData`), omitting email, exact DOB, roll numbers, verification documents, and private preferences.

## 2. Portrait Media Vault (`profiles.controller.ts`, `profiles.service.ts`, `image-security.ts`)
- **Authoritative Limits:** Max `6` active portraits (`activeCount >= 6`), max `10 MB` (`MAX_PHOTO_BYTES = 10 * 1024 * 1024`), MIME allowlist `['image/jpeg', 'image/png', 'image/webp', 'image/heic']`.
- **Upload Pipeline:**
  1. `POST /api/bff/v1/profiles/me/photos/presign` (`PresignPhotoDto`)
  2. `PUT <presigned.uploadUrl>` directly to Cloudflare R2 (when `uploadUrl` non-null)
  3. `POST /api/bff/v1/profiles/me/photos` (`AddPhotoDto` with `s3Key`, `mimeType`, `isPrimary`)
- **Management Endpoints:**
  - `PUT /api/bff/v1/profiles/me/photos/:id/primary`
  - `PUT /api/bff/v1/profiles/me/photos/reorder` (`photoIds: string[]`)
  - `DELETE /api/bff/v1/profiles/me/photos/:id` (now gated in UI behind `DeletePhotoDialog`)

## 3. Private Preferences & Visibility (`profiles.controller.ts`, `profiles.service.ts`)
- `GET /api/bff/v1/profiles/me/preferences` & `PUT /api/bff/v1/profiles/me/preferences` (`UpdatePreferencesDto`): `minAge >= 18`, `maxAge <= 65`, `minAge <= maxAge`, `allowedProgrammes` restricted to the 4 approved BS tracks, `showInDiscovery` boolean.
- `POST /api/bff/v1/profiles/me/publish` & `PUT /api/bff/v1/profiles/me/publish`: requires verified `ageStatus === 'approved' && studentStatus === 'approved' && discoveryEligible`, valid non-identifier `displayName`, `>= 1` approved R2 photo, and `consentAcceptedAt` / `acceptGuidelinesConsent`.

## 4. Account & Security (`identity.controller.ts`, BFF `/api/auth/*`)
- `GET /api/auth/me` -> authoritative session + eligibility hydration.
- `POST /api/auth/revoke-others` -> revokes other active device refresh sessions.
- `POST /api/auth/logout` -> revokes active session & clears cookies.
- `DELETE /api/bff/v1/identity/me` (`api.deleteAccount`) -> verifies optional/required password & `"DELETE MY ACCOUNT"` confirmation phrase, immediately deactivates account/matches/sessions, schedules 30-day purge.
- *Audit Note:* `identity.controller.ts` does not expose an authenticated `change-password` endpoint; password changes route cleanly to existing `/forgot-password` / `/reset-password` email OTP endpoints.
