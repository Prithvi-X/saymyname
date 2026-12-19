# Google People API Birthday Integration

**Implementation:** [google-people.client.ts](file:///i:/saymyname/services/api/src/modules/identity/google-people.client.ts)

---

## 1. Scope & Minimal Data Policy
- **Requested optional scope:** `https://www.googleapis.com/auth/user.birthday.read`
- **API endpoint queried:** `GET https://people.googleapis.com/v1/people/me?personFields=birthdays`
- **Feature gate:** `GOOGLE_BIRTHDAY_SCOPE_ENABLED` (default `"true"`; set `"false"` if the Google Cloud project has not yet completed OAuth verification for `user.birthday.read`).
- No unrelated scopes (`contacts`, `drive`, `gmail`, `calendar`, `gender`, `phoneNumbers`, `addresses`) are requested.
- Access tokens are never stored in the database, Redis, or browser.

## 2. Source Metadata & Date Validation Rules
1. Prefer `PROFILE` / `READ_SOURCE_TYPE_PROFILE` entries; fall back to `ACCOUNT` / `READ_SOURCE_TYPE_ACCOUNT` only if `PROFILE` is absent. Ignore `CONTACT` or third-party sources (`permissionStatus: 'wrong_source'`).
2. Require complete structured numeric `{ year, month, day }` where `year >= 1900`, `1 <= month <= 12`, `1 <= day <= 31`. Ignore deprecated unstructured `text` fields.
3. Validate calendar existence (`isValidCalendarYmd(year, month, day)` — rejects invalid leap days like `2003-02-29`) and ensure date is not in the future relative to current IST (`Asia/Kolkata`) date.
4. Reject conflicting non-identical complete birthday records (`permissionStatus: 'conflicting'`).

## 3. Graceful Fallbacks & Retry
- If the user declines `user.birthday.read` (`denied`), Google only returns partial fields (`partial`), the source is unsuitable (`wrong_source`), or the People API times out/errors (`unavailable`):
  - **Login / institutional authentication succeeds normally.**
  - Account lands in `AGE_VERIFICATION` on `/onboarding` showing the short fallback message (`"We couldn't retrieve a complete birthday from your Google profile. Please enter your date of birth to continue."`), manual `StepAgeForm`, and (unless already denied) an optional `Retrieve Birthday from IITM Google` incremental retry button (`POST /api/auth/google/start` with `intent: 'birthday_retry'`).
