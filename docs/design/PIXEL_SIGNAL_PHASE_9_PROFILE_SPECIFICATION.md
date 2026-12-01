# THE INTERVAL: PIXEL SIGNAL — Phase 9 Profile & Photo Management Specification

**Route:** `/profile` (`apps/web/app/(app)/profile/page.tsx`)  
**Modular Components (`apps/web/components/profile/`):**
- `types.ts` (authoritative limits, labels, TypeScript types)
- `ProfileOverviewSection.tsx` (Discovery Readiness & Cohort Verification Status)
- `ProfileEditorSection.tsx` (Public Identity, Study Level, Coarse Location, Age Display, Intention, Bio, Interests, Prompts)
- `PhotoManagerSection.tsx` (Private R2 Portrait Media Vault & Upload/Retry/Reorder/Delete)
- `LivePreviewAndModals.tsx` (`LiveDiscoverPreviewCard`, `PeerPreviewDialog`, `DeletePhotoDialog`, `DeleteAccountDialog`)

---

## 1. Visual Architecture & Hierarchy
- **Color System:** Deep navy Void `#070B16` background, Coal `#0D172A` panel beds, Iron `#14213A` cards/buttons, `#2B4266` / `#48699B` / `#6489C4` borders, `#1263CC` Cobalt strictly for primary publish/save/upload actions, `#E6BC69` amber accent border for reversible caution (`Pause Discovery`), `#77C5A1` verified/success states, `#F07878`/`#34161D` danger states. Zero `smn-surface-elevated` glass classes and zero decorative Unicode arrows (`←`/`→`).
- **Tab Structure (`Tabs theme="pixel-signal"`):** `Overview`, `Edit Profile`, `Photos` (badge count), `Preferences`, `Visibility`, `Account`.
- **Single-Source Readiness & Context Separation:**
  - Removed legacy duplicate bottom `Readiness` rail card below `Live Discover Preview`.
  - Public tabs (`Overview`, `Edit Profile`, `Photos`, `Visibility`) pair the `8-col` editor with the `4-col` sticky `Live Discover Preview`.
  - Private/Confidential tabs (`Preferences`, `Account`) replace the public card rail with a focused `Private Matching Scope` / `Confidential Account Scope` card reinforcing public vs private separation.

## 2. Profile Editing & Completion Preserved Behavior
- **Authoritative Limits (`profile.dto.ts` / `profiles.service.ts`):** Display name `<= 50` chars & checked via `isPrivateIdentifierLike`, Course Track read-only (`Locked to verified institutional record`), coarse City/State required (`<= 60/80` chars), Bio `<= 500` chars (`20+` recommended), Interests `<= 10` (`3+` checked for readiness), Prompts `0..3` (`<= 250` chars per answer).
- **Failure & Dirty State:** Validation errors (`displayName`, `locationCity`/`locationState`, `bio`) and server errors display `[data-testid="edit-save-error"]` without discarding entered values; `isProfileDirty` warns of unsaved edits until server confirmation.
- **Readiness Calculation:** Preserves the exact 7-point checklist (`name`, `bio >= 20`, `location`, `photos >= 1`, `interests >= 3`, `prompts >= 1`, `ageStatus === 'approved' && studentStatus === 'approved'`) with `70%` header quick-publish gate and server-enforced `>= 1` portrait check.

## 3. Photo Management (`PhotoManagerSection`)
- **R2 Upload Flow:** Client validates `supportedImageMimes` (`image/jpeg`, `image/png`, `image/webp`, `image/heic`), `<= 10 MB` (`MAX_PHOTO_BYTES = 10 * 1024 * 1024`), and `<= 6` portraits (`MAX_PROFILE_PHOTOS = 6`), then calls `presignPhoto` -> optional R2 `PUT` (`uploadToPresignedUrl`) -> `addPhoto`.
- **Resilience & Touch Accessibility:** Failed uploads preserve `failedUploadFile` with inline `Retry Upload` (`retry-photo-upload-btn`); reordering uses accessible left/right SVG chevron buttons; deleting a portrait requires explicit confirmation inside `DeletePhotoDialog` (warning when removing the final portrait of a published profile).
