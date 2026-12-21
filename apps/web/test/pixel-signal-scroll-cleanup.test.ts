import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadWebComponent<T = Record<string, unknown>>(relPathFromWeb: string): T {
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
          base,
          `${base}.ts`,
          `${base}.tsx`,
          path.join(base, 'index.ts'),
          path.join(base, 'index.tsx'),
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
    return mod.exports;
  }

  return compileAndLoad(fullPath) as T;
}

function readWebSource(relPathFromWeb: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPathFromWeb), 'utf8');
}

test('Dialog owns a single modal scroll body without competing inner overflow containers', () => {
  const dialogSrc = readWebSource('components/ui/Dialog.tsx');
  assert.match(dialogSrc, /max-h-\[90dvh\][\s\S]*overflow-hidden/);
  assert.match(dialogSrc, /flex-1 min-h-0 overflow-y-auto/);

  const modalSrcs = [
    'components/discover/CandidateProfileModal.tsx',
    'components/discover/SafetyDialogs.tsx',
    'components/TogetherModals.tsx',
  ];

  for (const rel of modalSrcs) {
    const src = readWebSource(rel);
    assert.doesNotMatch(
      src,
      /max-h-\[[^\]]+\]\s+overflow-y-auto|overflow-y-auto\s+[^"']*max-h-\[/,
      `${rel} must not nest a fixed max-h overflow-y-auto inside Dialog`,
    );
  }

  const matchesSrc = readWebSource('app/(app)/matches/page.tsx');
  assert.doesNotMatch(
    matchesSrc,
    /max-h-\[70vh\]\s+overflow-y-auto|max-h-48\s+overflow-y-auto/,
    'matches/page.tsx modals must rely on Dialog single scroll container',
  );
  assert.match(
    matchesSrc,
    /<PortraitFrame/,
    'matches workbench must render portraits inside PortraitFrame without landscape cropping',
  );
});

test('Candidate photo controls and Tabs avoid accidental horizontal scrollbars', () => {
  const candidateModalSrc = readWebSource('components/discover/CandidateProfileModal.tsx');
  assert.doesNotMatch(candidateModalSrc, /overflow-x-auto/);
  assert.match(candidateModalSrc, /<PortraitFrame/);

  const matchesSrc = readWebSource('app/(app)/matches/page.tsx');
  assert.doesNotMatch(matchesSrc, /overflow-x-auto/);

  const tabsMod = loadWebComponent<{ Tabs: React.ComponentType<Record<string, unknown>> }>(
    'components/ui/Tabs.tsx',
  );
  const html = renderToStaticMarkup(
    React.createElement(tabsMod.Tabs, {
      theme: 'pixel-signal',
      activeTab: 'received',
      onChange: () => {},
      tabs: [
        { id: 'received', label: 'Received Likes', badge: 2 },
        { id: 'sent', label: 'Sent Likes' },
      ],
    }),
  );
  assert.match(html, /role="tablist"/);
  assert.match(html, /flex flex-wrap sm:inline-flex sm:flex-nowrap/);
  assert.doesNotMatch(html, /overflow-x-auto/);
});

test('Member workspace routes rely on flex-1 inside .app-main-content instead of min-h-[calc(100vh-68px)]', () => {
  for (const rel of [
    'app/(app)/discover/page.tsx',
    'app/(app)/likes/page.tsx',
    'app/(app)/matches/page.tsx',
  ]) {
    const src = readWebSource(rel);
    assert.doesNotMatch(
      src,
      /min-h-\[calc\(100vh-68px\)\]/,
      `${rel} must use flex-1 rather than min-h-[calc(100vh-68px)] to prevent 1px document overflow`,
    );
  }
});

test('Chats locked split-pane height accounts for exact 65px mobile and 69px desktop sticky navbar + border-b', () => {
  const chatsSrc = readWebSource('app/(app)/chats/page.tsx');
  assert.match(
    chatsSrc,
    /h-\[calc\(100dvh-65px\)\]\s+md:h-\[calc\(100dvh-69px\)\]/,
    'Chats locked wrapper must subtract exact rendered Navbar height (65px/69px)',
  );
  assert.match(
    chatsSrc,
    /data-testid="ps-chats-message-stream"/,
    'Chats must preserve dedicated message stream scroll region',
  );
  assert.doesNotMatch(chatsSrc, /min-h-\[580px\]/);

  const convListSrc = readWebSource('components/chats/ConversationListPane.tsx');
  assert.match(
    convListSrc,
    /flex-1 min-h-0 overflow-y-auto/,
    'ConversationListPane must preserve intentional vertical scroll in split pane',
  );

  const navbarSrc = readWebSource('components/Navbar.tsx');
  assert.match(navbarSrc, /max-h-\[calc\(100dvh-65px\)\]\s+overflow-y-auto/);
});

test('DiscoverCard and AuthSplitShell avoid excessive desktop empty height and keep hidden-bar global scroll intact', () => {
  const discoverCardSrc = readWebSource('components/discover/DiscoverCard.tsx');
  assert.match(discoverCardSrc, /aspect-\[4\/5\]/);
  assert.doesNotMatch(discoverCardSrc, /md:min-h-\[460px\]/);

  const authShellSrc = readWebSource('components/auth/AuthSplitShell.tsx');
  assert.match(authShellSrc, /lg:min-h-\[440px\]/);
  assert.doesNotMatch(authShellSrc, /min-h-\[520px\]/);

  const globalsSrc = readWebSource('app/globals.css');
  assert.match(globalsSrc, /scrollbar-width:\s*none/);
  assert.match(globalsSrc, /html::-webkit-scrollbar,\s*body::-webkit-scrollbar\s*\{[^}]*display:\s*none/);
  assert.match(globalsSrc, /\.app-main-content\s*\{[\s\S]*flex:\s*1 1 0%[\s\S]*flex-direction:\s*column/);
});
