import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { ProgrammeFamily } from '../../../packages/contracts/dist/enums/index.js';
import type { DiscoveryCandidate, ReceivedLikeItem, SentLikeItem } from '../lib/api.ts';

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

const { DiscoverCard } = loadTsxModule<{
  DiscoverCard: React.FC<Record<string, unknown>>;
}>('components/discover/DiscoverCard.tsx');

const { DiscoverFilterDrawer, DEFAULT_DISCOVER_PREFS } = loadTsxModule<{
  DiscoverFilterDrawer: React.FC<Record<string, unknown>>;
  DEFAULT_DISCOVER_PREFS: { minAge: number; maxAge: number; allowedProgrammes: string[] };
}>('components/discover/DiscoverFilterDrawer.tsx');

const { CandidateProfileModal } = loadTsxModule<{
  CandidateProfileModal: React.FC<Record<string, unknown>>;
}>('components/discover/CandidateProfileModal.tsx');

const { BlockCandidateDialog, ReportCandidateDialog } = loadTsxModule<{
  BlockCandidateDialog: React.FC<Record<string, unknown>>;
  ReportCandidateDialog: React.FC<Record<string, unknown>>;
}>('components/discover/SafetyDialogs.tsx');

const { ReceivedLikeRow } = loadTsxModule<{
  ReceivedLikeRow: React.FC<Record<string, unknown>>;
}>('components/likes/ReceivedLikeRow.tsx');

const { SentLikeRow } = loadTsxModule<{
  SentLikeRow: React.FC<Record<string, unknown>>;
}>('components/likes/SentLikeRow.tsx');

const SAMPLE_CANDIDATE: DiscoveryCandidate = {
  profileId: 'cand-101',
  displayName: 'Aarav',
  age: 22,
  ageVisible: true,
  programmeFamily: ProgrammeFamily.DATA_SCIENCE_APPLICATIONS,
  bio: 'Enjoying Statistical Modelling and quiet evening walks.',
  locationCity: 'Bengaluru',
  locationState: 'Karnataka',
  currentTerm: 'Diploma Level',
  intention: 'long_term',
  isVerified: true,
  sharedInterests: ['Statistical Learning'],
  photos: [
    { id: 'p-1', photoUrl: '/signed/media/p1.webp', isPrimary: true },
    { id: 'p-2', photoUrl: '/signed/media/p2.webp', isPrimary: false },
  ],
  interests: ['Statistical Learning', 'Filter Coffee', 'Indie Cinema'],
  promptAnswers: [
    {
      id: 'pa-1',
      promptId: 'pr-1',
      promptText: 'Best study-break ritual?',
      answerText: 'Filter coffee and no screens for twenty minutes.',
    },
  ],
};

test('DiscoverCard renders permitted public fields cleanly with Pass/Like controls and zero forbidden chrome', () => {
  const html = renderToStaticMarkup(
    React.createElement(DiscoverCard, {
      candidate: SAMPLE_CANDIDATE,
      photoIndex: 0,
      brokenPhotoIds: {},
      activeAction: null,
      actionError: null,
      onSelectPhoto: () => {},
      onPrevPhoto: () => {},
      onNextPhoto: () => {},
      onPhotoError: () => {},
      onPass: () => {},
      onLike: () => {},
      onRetryError: () => {},
      onOpenFullProfile: () => {},
      onOpenReport: () => {},
      onOpenBlock: () => {},
    }),
  );

  assert.match(html, /Aarav, 22/);
  assert.match(html, /Verified/);
  assert.match(html, /BS in Data Science and Applications/);
  assert.match(html, /Diploma Level/);
  assert.match(html, /Bengaluru, Karnataka/);
  assert.match(html, /Best study-break ritual\?/);
  assert.match(html, /Statistical Learning/);
  assert.match(html, /Pass/);
  assert.match(html, /Like/);
  assert.match(html, /1 \/ 2/);
  assert.equal(/[→←➜➝⟶]/.test(html), false);
});

test('DiscoverCard falls back safely when portrait URL is broken and respects hidden age', () => {
  const hiddenAgeCandidate: DiscoveryCandidate = {
    ...SAMPLE_CANDIDATE,
    age: null,
    ageVisible: false,
  };
  const html = renderToStaticMarkup(
    React.createElement(DiscoverCard, {
      candidate: hiddenAgeCandidate,
      photoIndex: 0,
      brokenPhotoIds: { 'p-1': true },
      activeAction: null,
      actionError: {
        kind: 'like',
        profileId: 'cand-101',
        message: 'Rate limit exceeded. Retry shortly.',
      },
      onSelectPhoto: () => {},
      onPrevPhoto: () => {},
      onNextPhoto: () => {},
      onPhotoError: () => {},
      onPass: () => {},
      onLike: () => {},
      onRetryError: () => {},
      onOpenFullProfile: () => {},
      onOpenReport: () => {},
      onOpenBlock: () => {},
    }),
  );

  assert.match(html, /Portrait unavailable/);
  assert.match(html, /Age private/);
  assert.match(html, /Rate limit exceeded\. Retry shortly\./);
  assert.equal(/null|undefined/.test(html), false);
});

test('DiscoverFilterDrawer strictly includes only supported age bounds and the 4 approved BS programmes', () => {
  assert.equal(DEFAULT_DISCOVER_PREFS.allowedProgrammes.length, 4);
  const html = renderToStaticMarkup(
    React.createElement(DiscoverFilterDrawer, {
      isOpen: true,
      appliedPrefs: DEFAULT_DISCOVER_PREFS,
      isSaving: false,
      error: null,
      onApply: () => {},
      onCancel: () => {},
    }),
  );

  assert.match(html, /Min Age \(18\+\)/);
  assert.match(html, /Max Age/);
  assert.match(html, /BS in Data Science and Applications/);
  assert.match(html, /BS in Electronic Systems/);
  assert.match(html, /BS in Aeronautics and Space Technology/);
  assert.match(html, /BS in Management and Data Science/);
  assert.match(html, /Apply Filters/);
  assert.match(html, /Cancel/);
});

test('ReceivedLikeRow and SentLikeRow render cleanly across pending, withdrawn, and unavailable states', () => {
  const receivedItem: ReceivedLikeItem = {
    likeId: 'rec-1',
    profileId: 'cand-101',
    likedAt: '2026-12-01T06:00:00.000Z',
    profile: SAMPLE_CANDIDATE,
  };
  const receivedHtml = renderToStaticMarkup(
    React.createElement(ReceivedLikeRow, {
      item: receivedItem,
      brokenPhotoIds: {},
      onPhotoError: () => {},
      onInspect: () => {},
      onPass: () => {},
      onLikeBack: () => {},
      onReport: () => {},
      onBlock: () => {},
    }),
  );
  assert.match(receivedHtml, /Aarav, 22/);
  assert.match(receivedHtml, /Pass/);
  assert.match(receivedHtml, /Like Back/);
  assert.match(receivedHtml, /1 shared/);

  const sentWithdrawn: SentLikeItem = {
    likeId: 'sent-1',
    status: 'withdrawn',
    availability: 'withdrawn',
    statusLabel: 'Withdrawn',
    canWithdraw: false,
    sentAt: '2026-11-30T10:00:00.000Z',
    updatedAt: '2026-12-01T01:00:00.000Z',
    profile: {
      profileId: 'cand-101',
      displayName: 'Aarav',
      age: 22,
      ageVisible: true,
      programmeFamily: ProgrammeFamily.DATA_SCIENCE_APPLICATIONS,
      photos: [],
      interests: [],
      promptAnswers: [],
    },
  };
  const sentHtml = renderToStaticMarkup(
    React.createElement(SentLikeRow, {
      item: sentWithdrawn,
      brokenPhotoIds: {},
      onPhotoError: () => {},
      onInspect: () => {},
      onRequestWithdraw: () => {},
    }),
  );
  assert.match(sentHtml, /Withdrawn/);
  assert.equal(/Withdraw Like/.test(sentHtml), false);

  const unavailableSent: SentLikeItem = {
    ...sentWithdrawn,
    likeId: 'sent-2',
    availability: 'unavailable',
    status: 'active',
    statusLabel: 'Unavailable',
    canWithdraw: true,
    profile: {
      profileId: null,
      displayName: 'Member unavailable',
      age: null,
      ageVisible: false,
      programmeFamily: null,
      photos: [],
      interests: [],
      promptAnswers: [],
    },
  };
  const unavailableHtml = renderToStaticMarkup(
    React.createElement(SentLikeRow, {
      item: unavailableSent,
      brokenPhotoIds: {},
      onPhotoError: () => {},
      onInspect: () => {},
      onRequestWithdraw: () => {},
    }),
  );
  assert.match(unavailableHtml, /Member unavailable/);
  assert.match(unavailableHtml, /Profile unavailable/);
  assert.match(unavailableHtml, /Withdraw Like/);
  assert.equal(/View Profile/.test(unavailableHtml), false);

  const modalHtml = renderToStaticMarkup(
    React.createElement(CandidateProfileModal, {
      isOpen: true,
      candidate: SAMPLE_CANDIDATE,
      photoIndex: 0,
      brokenPhotoIds: {},
      onClose: () => {},
      onSelectPhoto: () => {},
      onPhotoError: () => {},
    }),
  );
  assert.match(modalHtml, /Aarav, 22/);
  assert.match(modalHtml, /Best study-break ritual\?/);

  const blockHtml = renderToStaticMarkup(
    React.createElement(BlockCandidateDialog, {
      isOpen: true,
      displayName: 'Aarav',
      blockReason: '',
      isSubmitting: false,
      onReasonChange: () => {},
      onClose: () => {},
      onConfirm: () => {},
    }),
  );
  assert.match(blockHtml, /Block Aarav\?/);

  const reportHtml = renderToStaticMarkup(
    React.createElement(ReportCandidateDialog, {
      isOpen: true,
      displayName: 'Aarav',
      category: 'harassment',
      description: '',
      alsoBlock: true,
      isSubmitting: false,
      error: null,
      onCategoryChange: () => {},
      onDescriptionChange: () => {},
      onAlsoBlockChange: () => {},
      onClose: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(reportHtml, /Report Aarav/);
});

test('Phase 7 Discover and Likes source files follow strict hygiene and preserve Phase 8+ routes unmigrated', () => {
  const phase7Files = [
    'app/(app)/discover/page.tsx',
    'app/(app)/likes/page.tsx',
    'components/discover/CandidateProfileModal.tsx',
    'components/discover/DiscoverCard.tsx',
    'components/discover/DiscoverFilterDrawer.tsx',
    'components/discover/SafetyDialogs.tsx',
    'components/likes/ReceivedLikeRow.tsx',
    'components/likes/SentLikeRow.tsx',
  ];

  for (const rel of phase7Files) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(src.includes('__dev'), false, `${rel} must not reference __dev routes`);
    assert.equal(/[→←➜➝⟶]/.test(src), false, `${rel} must not contain decorative arrows`);
    assert.equal(
      /\b(?:bg-iris|text-chalk|bg-ember|bg-coal)\b/.test(src),
      false,
      `${rel} should use Pixel Signal palette tokens instead of legacy Mineral Night utilities`,
    );
    assert.equal(
      /streak|leaderboard|popularity/i.test(src),
      false,
      `${rel} must not introduce manipulative gamification copy`,
    );
  }
});
