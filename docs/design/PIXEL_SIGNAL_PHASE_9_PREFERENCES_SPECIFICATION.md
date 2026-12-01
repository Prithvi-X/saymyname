# THE INTERVAL: PIXEL SIGNAL — Phase 9 Dating Preferences Specification

**Component:** `apps/web/components/profile/PreferencesSection.tsx`  
**Route Host:** `/profile` (`Preferences` tab)  
**Backend APIs:** `GET /api/bff/v1/profiles/me/preferences`, `PUT /api/bff/v1/profiles/me/preferences`

---

## 1. Confidential Discovery Scope Separation
- **Strict Visual & Functional Separation:** Dating preferences (`Preferences` tab) are labeled `Confidential discovery criteria` (`LockIcon` + `#6BB5FF` cue) and paired with the desktop `Private Matching Scope` boundary card explicitly stating that filter criteria guide reciprocal matching server-side and never appear on public profile cards or `Peer Preview`.
- **Peer Preview Verification:** Neither `LiveDiscoverPreviewCard` nor `PeerPreviewDialog` (`/profiles/me/preview`) reads, displays, or hints at `minAge`, `maxAge`, `allowedProgrammes`, or `showInDiscovery`.

## 2. Preserved Preference Fields & Validation
- **Target Age Range:** Enforces minimum `18` (`18+ adult boundary`) and `minAge <= maxAge` (`maxAge <= 65`).
- **Approved IITM BS Programme Tracks:** Presents strictly the four approved Phase 1 non-campus BS families (`data_science_applications`, `electronic_systems`, `aeronautics_space`, `management_data_science`). No unapproved institutions, filters, or non-backend attributes were added.
- **Discovery Inclusion Toggle:** `Include in Discovery Queue` (`showInDiscovery` boolean).
- **Explicit Server-Confirmed Save:** Changes save explicitly via `Save Private Preferences` (`PUT /api/bff/v1/profiles/me/preferences`). Existing preference inputs are preserved on validation or API failure (`saveError`), and success feedback (`Private dating preferences saved cleanly.`) displays strictly after confirmed API completion.
