import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadTsxModule<T = Record<string, unknown>>(relPathFromWeb: string): T {
  const fullPath = path.resolve(process.cwd(), relPathFromWeb);
  const loadedModules = new Map<string, Record<string, unknown>>();

  function compileAndLoad(filePath: string): Record<string, unknown> {
    if (loadedModules.has(filePath)) {
      return loadedModules.get(filePath)!;
    }

    const source = fs.readFileSync(filePath, 'utf8');
    const transpiled = ts.transpileModule(source, {
      fileName: filePath,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.React,
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2022,
      },
    });

    const mod = { exports: {} as Record<string, unknown> };
    loadedModules.set(filePath, mod.exports);

    const localRequire = (specifier: string) => {
      if (specifier.startsWith('.')) {
        const base = path.resolve(path.dirname(filePath), specifier);
        const candidates = [
          `${base}.ts`,
          `${base}.tsx`,
          path.join(base, 'index.ts'),
          path.join(base, 'index.tsx'),
          base,
        ];
        for (const candidate of candidates) {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            return compileAndLoad(candidate);
          }
        }
      }
      return require(specifier);
    };

    const fn = new Function('require', 'module', 'exports', transpiled.outputText);
    fn(localRequire, mod, mod.exports);
    loadedModules.set(filePath, mod.exports);
    return mod.exports;
  }

  return compileAndLoad(fullPath) as T;
}

const { PROGRAMME_LABELS, MAX_PROFILE_PHOTOS, MAX_PHOTO_BYTES, MAX_BIO_LENGTH } = loadTsxModule<{
  PROGRAMME_LABELS: Record<string, string>;
  MAX_PROFILE_PHOTOS: number;
  MAX_PHOTO_BYTES: number;
  MAX_BIO_LENGTH: number;
}>('components/profile/types.ts');

const { ProfileOverviewSection } = loadTsxModule<{
  ProfileOverviewSection: React.FC<Record<string, unknown>>;
}>('components/profile/ProfileOverviewSection.tsx');

const { ProfileEditorSection } = loadTsxModule<{
  ProfileEditorSection: React.FC<Record<string, unknown>>;
}>('components/profile/ProfileEditorSection.tsx');

const { PhotoManagerSection } = loadTsxModule<{
  PhotoManagerSection: React.FC<Record<string, unknown>>;
}>('components/profile/PhotoManagerSection.tsx');

const { PreferencesSection } = loadTsxModule<{
  PreferencesSection: React.FC<Record<string, unknown>>;
}>('components/profile/PreferencesSection.tsx');

const { VisibilitySection } = loadTsxModule<{
  VisibilitySection: React.FC<Record<string, unknown>>;
}>('components/profile/VisibilitySection.tsx');

const { AccountSecuritySection } = loadTsxModule<{
  AccountSecuritySection: React.FC<Record<string, unknown>>;
}>('components/profile/AccountSecuritySection.tsx');

const { LiveDiscoverPreviewCard, DeletePhotoDialog, DeleteAccountDialog } = loadTsxModule<{
  LiveDiscoverPreviewCard: React.FC<Record<string, unknown>>;
  DeletePhotoDialog: React.FC<Record<string, unknown>>;
  DeleteAccountDialog: React.FC<Record<string, unknown>>;
}>('components/profile/LivePreviewAndModals.tsx');

test('Profile Overview and Editor preserve readiness calculations, validation errors, and entered fields', () => {
  const overviewHtml = renderToStaticMarkup(
    React.createElement(ProfileOverviewSection, {
      completionReport: {
        checks: [
          { key: 'name', label: 'Authentic display name', done: true },
          { key: 'photo', label: 'At least 1 portrait photograph', done: false },
        ],
        completedCount: 1,
        total: 2,
        percentage: 50,
      },
      isPublished: false,
      isPaused: false,
      programmeFamily: 'data_science_applications',
      onEditPublicCard: () => {},
    }),
  );
  assert.match(overviewHtml, /50% Complete/);
  assert.match(overviewHtml, /1 of 2 complete/);
  assert.match(overviewHtml, /Independent platform\. Not owned or endorsed by IIT Madras\./);

  const editorHtml = renderToStaticMarkup(
    React.createElement(ProfileEditorSection, {
      displayName: 'Meera Krishnan',
      programmeFamily: 'data_science_applications',
      currentTerm: 'BS Degree Level',
      locationCity: 'Chennai',
      locationState: 'Tamil Nadu',
      ageDisplayMode: 'show_calculated_age',
      intention: 'Long-term intentional relationship',
      bio: 'Draft bio preserved across errors',
      selectedInterests: ['Chess', 'Filter Coffee', 'Statistics'],
      catalogInterests: [
        { id: 'i1', name: 'Chess' },
        { id: 'i2', name: 'Filter Coffee' },
        { id: 'i3', name: 'Statistics' },
      ],
      promptAnswers: [],
      catalogPrompts: [{ id: 'p1', promptText: 'Weekend study ritual' }],
      isProfileDirty: true,
      isSaving: false,
      saveError: 'Display name validation check failed',
      saveFeedback: null,
      onChangeDisplayName: () => {},
      onChangeTerm: () => {},
      onChangeCity: () => {},
      onChangeState: () => {},
      onChangeAgeDisplayMode: () => {},
      onChangeIntention: () => {},
      onChangeBio: () => {},
      onToggleInterest: () => {},
      onAddPrompt: () => {},
      onChangePromptAnswer: () => {},
      onRemovePrompt: () => {},
      onSubmit: () => {},
      onOpenPreview: () => {},
    }),
  );
  assert.match(editorHtml, /Draft bio preserved across errors/);
  assert.match(editorHtml, /Display name validation check failed/);
  assert.match(editorHtml, /Save Profile Changes/);
  assert.equal(MAX_BIO_LENGTH, 500);
});

test('Photo Manager preserves 6-slot R2 limits, primary controls, retry state, and delete confirmation', () => {
  assert.equal(MAX_PROFILE_PHOTOS, 6);
  assert.equal(MAX_PHOTO_BYTES, 10 * 1024 * 1024);

  const photosHtml = renderToStaticMarkup(
    React.createElement(PhotoManagerSection, {
      photos: [
        { id: 'ph-1', photoUrl: 'data:image/png;base64,iVBOR', displayOrder: 0, isPrimary: true },
        { id: 'ph-2', photoUrl: null, displayOrder: 1, isPrimary: false },
      ],
      supportedImageMimes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
      isUploadingPhoto: false,
      uploadProgress: null,
      failedUploadFile: { file: { name: 'portrait.jpg' }, error: 'Storage timeout' },
      onUploadFileChange: () => {},
      onRetryFailedUpload: () => {},
      onDismissFailedUpload: () => {},
      onSetPrimaryPhoto: () => {},
      onMovePhoto: () => {},
      onRequestRemovePhoto: () => {},
    }),
  );
  assert.match(photosHtml, /Portrait Media \(2\/6\)/);
  assert.match(photosHtml, /Primary/);
  assert.match(photosHtml, /Make primary/);
  assert.match(photosHtml, /retry-photo-upload-btn/);
  assert.match(photosHtml, /move-photo-left-ph-2/);
  assert.equal(/[→←➜➝⟶]/.test(photosHtml), false);

  const deleteModalHtml = renderToStaticMarkup(
    React.createElement(DeletePhotoDialog, {
      photo: { id: 'ph-1', photoUrl: null, displayOrder: 0, isPrimary: true },
      totalPhotos: 1,
      isPublished: true,
      isDeleting: false,
      onCancel: () => {},
      onConfirm: () => {},
    }),
  );
  assert.match(deleteModalHtml, /Remove portrait photograph/);
  assert.match(deleteModalHtml, /At least 1 genuine portrait is required/);
});

test('Preferences, Visibility, Account & Live Preview enforce strict public vs private vs confidential separation', () => {
  assert.deepEqual(Object.keys(PROGRAMME_LABELS), [
    'data_science_applications',
    'electronic_systems',
    'aeronautics_space',
    'management_data_science',
  ]);

  const prefsHtml = renderToStaticMarkup(
    React.createElement(PreferencesSection, {
      preferences: {
        minAge: 19,
        maxAge: 28,
        allowedProgrammes: ['data_science_applications'],
        maxDistanceKm: null,
        showInDiscovery: true,
      },
      isSaving: false,
      onChangeMinAge: () => {},
      onChangeMaxAge: () => {},
      onToggleProgramme: () => {},
      onToggleShowInDiscovery: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(prefsHtml, /Confidential discovery criteria/);
  assert.match(prefsHtml, /never appear on your public profile card/);
  assert.match(prefsHtml, /Save Private Preferences/);

  const visibilityHtml = renderToStaticMarkup(
    React.createElement(VisibilitySection, {
      isPublished: false,
      isPaused: true,
      photosCount: 0,
      isTogglingDiscovery: false,
      onTogglePublish: () => {},
      onOpenPreview: () => {},
    }),
  );
  assert.match(visibilityHtml, /Paused \(Hidden from new peers\)/);
  assert.match(visibilityHtml, /Existing matches, conversations, and safety records stay intact/);
  assert.match(visibilityHtml, /visibility-publish-btn/);

  const previewCardHtml = renderToStaticMarkup(
    React.createElement(LiveDiscoverPreviewCard, {
      displayName: 'Meera Krishnan',
      programmeFamily: 'data_science_applications',
      currentTerm: 'BS Degree Level',
      coarseLocationPreview: 'Chennai, Tamil Nadu',
      ageDisplayMode: 'hidden',
      bio: 'Sample public bio',
      selectedInterests: ['Chess'],
    }),
  );
  assert.match(previewCardHtml, /Age hidden/);
  assert.equal(previewCardHtml.includes('meera.krishnan@ds.study.iitm.ac.in'), false);
  assert.equal(previewCardHtml.includes('Minimum Age'), false);

  const accountHtml = renderToStaticMarkup(
    React.createElement(AccountSecuritySection, {
      accountEmail: 'meera.krishnan@ds.study.iitm.ac.in',
      programmeFamily: 'data_science_applications',
      isRevokingOthers: false,
      onRevokeOtherSessions: () => {},
      onSignOut: () => {},
      onOpenDeleteAccount: () => {},
    }),
  );
  assert.match(accountHtml, /meera\.krishnan@ds\.study\.iitm\.ac\.in/);
  assert.match(accountHtml, /Sign Out Other Active Devices/);
  assert.match(accountHtml, /Reset Password via Email/);
  assert.match(accountHtml, /Delete Account/);

  const deleteAccountHtml = renderToStaticMarkup(
    React.createElement(DeleteAccountDialog, {
      isOpen: true,
      hasPassword: true,
      deletePassword: '',
      deleteConfirmPhrase: '',
      deleteError: null,
      isDeletingAccount: false,
      onClose: () => {},
      onChangePassword: () => {},
      onChangePhrase: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(deleteAccountHtml, /Confirm Account Deletion/);
  assert.match(deleteAccountHtml, /DELETE MY ACCOUNT/);
});

test('Phase 9 migrated sources contain no __dev references, legacy Mineral Night classes, or directional arrows', () => {
  const phase9Files = [
    'app/(app)/profile/page.tsx',
    'components/profile/types.ts',
    'components/profile/ProfileOverviewSection.tsx',
    'components/profile/ProfileEditorSection.tsx',
    'components/profile/PhotoManagerSection.tsx',
    'components/profile/PreferencesSection.tsx',
    'components/profile/VisibilitySection.tsx',
    'components/profile/AccountSecuritySection.tsx',
    'components/profile/LivePreviewAndModals.tsx',
  ];

  for (const rel of phase9Files) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(src.includes('__dev'), false, `${rel} must not reference __dev routes`);
    assert.equal(/[→←➜➝⟶]/.test(src), false, `${rel} must not contain decorative arrows`);
    assert.equal(
      /\b(?:bg-iris|text-chalk|bg-ember|bg-coal|bg-stage|bg-iron|border-edge|smn-surface-elevated|SparklesIcon)\b/.test(src),
      false,
      `${rel} must use Pixel Signal surfaces cleanly`,
    );
    assert.equal(
      /Sign in with Apple|Continue with Apple|Facebook Login|Continue with Facebook|GitHub OAuth/i.test(src),
      false,
      `${rel} must not contain unsupported OAuth providers`,
    );
  }
});
