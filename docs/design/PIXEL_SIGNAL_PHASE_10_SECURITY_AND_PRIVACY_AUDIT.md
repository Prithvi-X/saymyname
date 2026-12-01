# THE INTERVAL: PIXEL SIGNAL — Phase 10 Security & Privacy Audit

**Methodology:** Code-level trace across [apps/web/app/(app)/layout.tsx](file:///i:/saymyname/apps/web/app/(app)/layout.tsx), BFF routes under `apps/web/app/api/**`, [apps/web/lib/api.ts](file:///i:/saymyname/apps/web/lib/api.ts), [services/api/src/modules/identity/identity.service.ts](file:///i:/saymyname/services/api/src/modules/identity/identity.service.ts), [services/api/src/modules/profiles/profiles.service.ts](file:///i:/saymyname/services/api/src/modules/profiles/profiles.service.ts), [services/api/src/modules/dating/discovery-eligibility.service.ts](file:///i:/saymyname/services/api/src/modules/dating/discovery-eligibility.service.ts), [services/api/src/modules/retention/retention-purge.service.ts](file:///i:/saymyname/services/api/src/modules/retention/retention-purge.service.ts), plus live production HTTP isolation testing (`next start`) and backend unit test execution (`112/112`).

---

## 1. Confidential Data Isolation (`Verified`)
- **Date of Birth, Student ID / Roll Number & Verification Evidence:**
  - Server `profiles.service.ts` (`getPublicProfile`, `getPreviewProfile`) computes integer `age` only when `ageDisplayMode !== 'hidden'` and omits `dateOfBirth`, `email`, verification documents, and roll numbers.
  - Display name sanitization (`isPrivateIdentifierLike`) is enforced both client-side ([profile/page.tsx](file:///i:/saymyname/apps/web/app/(app)/profile/page.tsx)) and server-side ([profiles.service.ts](file:///i:/saymyname/services/api/src/modules/profiles/profiles.service.ts)).
- **Institutional Email Segregation:** Rendered exclusively inside Confidential `Account` settings ([AccountSecuritySection.tsx](file:///i:/saymyname/apps/web/components/profile/AccountSecuritySection.tsx)) and `Private/Confidential` sticky context rail; never rendered in `LiveDiscoverPreviewCard`, `PeerPreviewDialog`, `DiscoverCard`, `ReceivedLikeRow`, `Matches`, or `Chats`.
- **Private Preferences (`minAge`, `maxAge`, `allowedProgrammes`):** Stored in `PreferenceSetting`, evaluated strictly server-side (`evaluateReciprocalCompatibility`), and omitted from public/peer endpoints.
- **Protected Media (Cloudflare R2 Portraits & Voice Notes):**
  - Portraits use signed short-lived URLs (`180s` TTL in `ProfilesService.signPhotoUrl`) with server-side EXIF sanitization (`verifyAndSanitizeR2Image`) and zero external fallback URLs (verified in `profiles.test.js`).
  - Voice notes stream through authenticated BFF/API proxy `/api/bff/v1/messaging/media/:id/stream` checking match authorization and never leaking R2 URLs (verified in `phase3-5-messaging.test.js`).

---

## 2. Consent, Safety & Eligibility Boundaries (`Verified`)
- **Adult 18+ & 4-Track IIT Madras BS Gate:** Server `DiscoveryEligibilityService` & `MemberAppLayout` enforce `AccountLifecycleState.ACTIVE_MEMBER`, `ageStatus === 'approved'`, `studentStatus === 'approved'`, `discoveryEligible === true`, and `>= 18` years before allowing `(app)/*` access. Unauthenticated HTTP probes to `/discover`, `/likes`, `/matches`, `/chats`, and `/profile` all return `307 -> /login`.
- **Mutual-Match Messaging Gate:** Zero stranger DMs or public feeds exist.
- **Audio Calls & Together Space Consent:** Calls are strictly audio-only (`No video · Zero default recording` in [AudioCallOverlay.tsx](file:///i:/saymyname/apps/web/components/AudioCallOverlay.tsx)); LiveKit tokens are pseudonymous & short-lived (verified in `calling-architecture.test.js`). Cooperative games, virtual dates, and Relationship Mode require explicit bilateral invitation & acceptance, with unilateral Relationship exit permitted (`together.test.js`).
- **Block, Report & Unmatch:** Present and accessible on `Discover`, `Likes`, `Matches`, and `Chats` header/menus without merging `Unmatch` into `Block`.

---

## 3. Account Deletion & Retention Wording (§7.2 Finding · `Fixed` + `Requires legal approval`)
- **Backend Behaviour (`Verified`):** `IdentityService.deleteAccount()` validates `confirmPhrase === 'DELETE MY ACCOUNT'` + current password (`passwordHash`), immediately revokes sessions/matches/calls/discovery visibility, sets `scheduledPurgeAt = now + 30 days` (`graceDays: 30`), and `RetentionPurgeService` executes purge after `accountDeletionGraceDays` while sparing `180-day` safety legal holds (`retention-deletion.test.js` PASS).
- **Frontend Adjustment (`Fixed`):** Replaced unapproved statutory badge `"30-Day DPDP Grace"` with neutral `"30-Day Purge Window"` in [AccountSecuritySection.tsx](file:///i:/saymyname/components/profile/AccountSecuritySection.tsx).
- **Open Legal Gate (`Requires external or legal approval`):** Publishing explicit numeric retention/purge schedules & DPDP compliance assertions on `/privacy` and member account flows still requires formal legal approval (consistent with [PIXEL_SIGNAL_PHASE_5_LEGAL_CONTENT_AUDIT.md](file:///i:/saymyname/docs/design/PIXEL_SIGNAL_PHASE_5_LEGAL_CONTENT_AUDIT.md)).

---

## 4. Production Isolation & Env Hygiene (`Verified` / `Open Item`)
- **`__dev/*` & `/design-system` Production Isolation (`Verified`):** All 8 dev/design routes return HTTP `404` under `next start`; `/sitemap.xml` returns `200` with zero `__dev` or `design-system` URLs.
- **Env Config Key Check (Without Secret Disclosure):** Checked `apps/web/.env.local` key names only (`API_BACKEND_URL`, `WEB_APP_URL`, `JWT_ACCESS_SECRET` non-empty; `SUPPORT_EMAIL` and `NEXT_PUBLIC_SUPPORT_EMAIL` both `'empty'`). Unset support mailbox remains an **Important Pre-Release Operational Item** (ui cleanly displays support route without fabricating an email).
- **Auth Providers (`Verified`):** Email + password & single-use email reset OTP only; zero unimplemented Google OAuth controls.
- **Live End-to-End Infrastructure (`Not verified`):** Real live PostgreSQL database, Cloudflare R2 bucket, Redis rate-limit/session revocation, and LiveKit SFU runtime connectivity were not exercised against running external containers in this audit.
