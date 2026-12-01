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

const { Tabs } = loadTsxModule<{ Tabs: React.FC<Record<string, unknown>> }>('components/ui/Tabs.tsx');
const { IntervalEmptyComposition } = loadTsxModule<{
  IntervalEmptyComposition: React.FC<Record<string, unknown>>;
}>('components/ui/IntervalEmptyComposition.tsx');
const { PhotoManagerSection } = loadTsxModule<{
  PhotoManagerSection: React.FC<Record<string, unknown>>;
}>('components/profile/PhotoManagerSection.tsx');
const { PreferencesSection } = loadTsxModule<{
  PreferencesSection: React.FC<Record<string, unknown>>;
}>('components/profile/PreferencesSection.tsx');
const { AccountSecuritySection } = loadTsxModule<{
  AccountSecuritySection: React.FC<Record<string, unknown>>;
}>('components/profile/AccountSecuritySection.tsx');

test('Phase 10 ARIA landmark invariant: App routes omit nested <main> tags inside SiteChromeGuard', () => {
  const routesUsingGlobalMain = [
    'app/(app)/discover/page.tsx',
    'app/(app)/likes/page.tsx',
    'app/(app)/matches/page.tsx',
    'app/(app)/profile/page.tsx',
    'app/(app)/chats/page.tsx',
    'app/onboarding/page.tsx',
    'app/login/page.tsx',
    'app/forgot-password/page.tsx',
    'app/reset-password/page.tsx',
    'app/page.tsx',
  ];

  for (const rel of routesUsingGlobalMain) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(
      /<main\b/.test(src),
      false,
      `${rel} must rely on SiteChromeGuard <main id="main-content"> instead of nesting <main>`,
    );
  }
});

test('Phase 10 Accessibility & Contrast fixes hold across onboarding, discovery, likes, and modals', () => {
  const stepProfileSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/onboarding/StepProfileSetup.tsx'),
    'utf8',
  );
  assert.equal(stepProfileSrc.includes('href="/guidelines"'), false, 'Broken /guidelines 404 link must not return');
  assert.match(stepProfileSrc, /href="\/safety"/);

  const resetSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/reset-password/page.tsx'), 'utf8');
  assert.equal(
    resetSrc.includes('hover:bg-[#1677F2]'),
    false,
    'Reset password CTA must not hover onto low-contrast #1677F2 white-text surface',
  );

  for (const rel of [
    'components/discover/DiscoverCard.tsx',
    'components/likes/ReceivedLikeRow.tsx',
    'app/(app)/discover/page.tsx',
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(
      src.includes('color="#EB37A8"'),
      false,
      `${rel} must use accessible light rose/white contrast on Cobalt warm CTA buttons`,
    );
  }

  const globalsSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/globals.css'), 'utf8');
  assert.match(globalsSrc, /\.animate-spin,\s*\.animate-pulse/);
});

test('Phase 10 Phase 9 consistency, keyboard file upload, mobileWrap Tabs & h1 empty states render cleanly', () => {
  const tabsHtml = renderToStaticMarkup(
    React.createElement(Tabs, {
      theme: 'pixel-signal',
      mobileWrap: true,
      activeTab: 'overview',
      onChange: () => {},
      tabs: [
        { id: 'overview', label: 'Overview' },
        { id: 'visibility', label: 'Visibility' },
        { id: 'account', label: 'Account' },
      ],
    }),
  );
  assert.match(tabsHtml, /flex-wrap sm:inline-flex sm:flex-nowrap/);

  const emptyH1Html = renderToStaticMarkup(
    React.createElement(IntervalEmptyComposition, {
      theme: 'pixel-signal',
      variant: 'chats',
      titleTag: 'h1',
      eyebrow: 'Bilateral Channels',
      title: 'No active conversations yet',
      description: 'Mutual match required.',
    }),
  );
  assert.match(emptyH1Html, /<h1[^>]*>No active conversations yet<\/h1>/);

  const photosHtml = renderToStaticMarkup(
    React.createElement(PhotoManagerSection, {
      photos: [],
      supportedImageMimes: ['image/jpeg', 'image/png'],
      isUploadingPhoto: false,
      uploadProgress: null,
      failedUploadFile: null,
      onUploadFileChange: () => {},
      onRetryFailedUpload: () => {},
      onDismissFailedUpload: () => {},
      onSetPrimaryPhoto: () => {},
      onMovePhoto: () => {},
      onRequestRemovePhoto: () => {},
    }),
  );
  assert.match(photosHtml, /class="sr-only peer"/);
  assert.equal(photosHtml.includes('class="hidden"'), false);

  const prefsHtml = renderToStaticMarkup(
    React.createElement(PreferencesSection, {
      preferences: {
        minAge: 18,
        maxAge: 30,
        allowedProgrammes: ['data_science_applications'],
        maxDistanceKm: null,
        showInDiscovery: true,
      },
      isSaving: false,
      onChangeMinAge: () => {},
      onChangeMaxAge: () => {},
      onToggleProgramme: () => {},
      onSubmit: () => {},
    }),
  );
  assert.equal(prefsHtml.includes('Include in Discovery Queue'), false);

  const acctHtml = renderToStaticMarkup(
    React.createElement(AccountSecuritySection, {
      accountEmail: 'member@ds.study.iitm.ac.in',
      programmeFamily: 'data_science_applications',
      isRevokingOthers: false,
      onRevokeOtherSessions: () => {},
      onSignOut: () => {},
      onOpenDeleteAccount: () => {},
    }),
  );
  assert.match(acctHtml, /30-Day Purge Window/);
  assert.equal(acctHtml.includes('30-Day DPDP Grace'), false);
});
