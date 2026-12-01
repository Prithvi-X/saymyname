import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import {
  APPROVED_MOCK_TRACKS,
  MOCK_CHAT_THREADS,
  MOCK_DISCOVER_CANDIDATES,
} from '../components/pixel-signal/prototypes/mock-data.ts';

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
      if (specifier === 'next/link') {
        return {
          __esModule: true,
          default: ({ href, children, ...rest }: Record<string, unknown>) =>
            React.createElement('a', { href, ...rest }, children as React.ReactNode),
        };
      }
      if (specifier === 'next/navigation') {
        return {
          usePathname: () => '/__dev/pixel-signal/prototypes/home',
          useSearchParams: () =>
            new URLSearchParams((globalThis as { __PS_TEST_QUERY__?: string }).__PS_TEST_QUERY__ ?? ''),
        };
      }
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
    loadedModules.set(filePath, mod.exports);
    return mod.exports;
  }

  return compileAndLoad(fullPath) as T;
}

const {
  PrototypeChromeProvider,
  PixelSignalPrototypeChrome,
  PrototypeGallery,
  PrototypeHome,
  PrototypeLogin,
  PrototypeOnboarding,
  PrototypeDiscover,
  PrototypeChats,
} = loadTsxModule<{
  PrototypeChromeProvider: React.FC<{ children: React.ReactNode }>;
  PixelSignalPrototypeChrome: React.FC<{ active: string; title: string }>;
  PrototypeGallery: React.FC;
  PrototypeHome: React.FC;
  PrototypeLogin: React.FC;
  PrototypeOnboarding: React.FC;
  PrototypeDiscover: React.FC;
  PrototypeChats: React.FC;
}>('components/pixel-signal/prototypes/index.ts');

test('All five Phase 3 prototypes and gallery render cleanly with real Pixel Signal components', () => {
  const galleryHtml = renderToStaticMarkup(React.createElement(PrototypeGallery));
  assert.match(galleryHtml, /Public Homepage/);
  assert.match(galleryHtml, /Member Sign In/);
  assert.match(galleryHtml, /Sign Up &amp; 5-Step Onboarding/);
  assert.match(galleryHtml, /Discover/);
  assert.match(galleryHtml, /Chats &amp; Conversation/);

  const homeHtml = renderToStaticMarkup(React.createElement(PrototypeHome));
  assert.match(homeHtml, /Two identities\./);
  assert.match(homeHtml, /One quiet interval\./);
  assert.match(homeHtml, /data-variant="public"/);

  const loginHtml = renderToStaticMarkup(React.createElement(PrototypeLogin));
  assert.match(loginHtml, /Member Sign In|Sign In/);
  assert.match(loginHtml, /data-variant="auth"/);
  assert.match(loginHtml, /data-design-placeholder="google-oauth-unimplemented"/);
  assert.match(loginHtml, /disabled=""/);
  assert.match(loginHtml, /Continue with Google/);

  const onboardingHtml = renderToStaticMarkup(React.createElement(PrototypeOnboarding));
  assert.match(onboardingHtml, /ps-onboarding-stepper/);
  assert.match(onboardingHtml, /Create your verified account/);
  assert.match(onboardingHtml, /data-variant="member"/);

  const discoverHtml = renderToStaticMarkup(React.createElement(PrototypeDiscover));
  assert.match(discoverHtml, /ps-discover-card/);
  assert.match(discoverHtml, /ps-member-header/);
  assert.match(discoverHtml, /Pass/);
  assert.match(discoverHtml, /Like/);

  const chatsHtml = renderToStaticMarkup(React.createElement(PrototypeChats));
  assert.match(chatsHtml, /ps-member-header/);
  assert.match(chatsHtml, /Conversation Threads/);
  assert.match(chatsHtml, /Active Conversation/);
  assert.equal(chatsHtml.includes('data-pixel-signal-field="true"'), false);
});

test('Mock data adheres strictly to Phase 1 IITM BS tracks and contains zero external image dependencies', () => {
  assert.equal(APPROVED_MOCK_TRACKS.length, 4);
  assert.deepEqual(
    APPROVED_MOCK_TRACKS.map((t) => t.id),
    ['BS-DSA', 'BS-ES', 'BS-AST', 'BS-MDS'],
  );
  assert.ok(MOCK_DISCOVER_CANDIDATES.length >= 3);
  assert.ok(MOCK_CHAT_THREADS.length >= 3);

  for (const proto of [PrototypeHome, PrototypeLogin, PrototypeOnboarding, PrototypeDiscover, PrototypeChats]) {
    const html = renderToStaticMarkup(React.createElement(proto));
    assert.equal(/src=["']https?:\/\//i.test(html), false, 'Prototypes must not load external images');
  }
});

test('Dev-only layout protects all Phase 3 routes in production while keeping prod pages unmigrated', () => {
  const layoutSource = fs.readFileSync(
    path.resolve(process.cwd(), 'app/%5F%5Fdev/pixel-signal/layout.tsx'),
    'utf8',
  );
  assert.match(layoutSource, /process\.env\.NODE_ENV === 'production'/);
  assert.match(layoutSource, /notFound\(\)/);
  assert.match(layoutSource, /index:\s*false/);
  assert.match(layoutSource, /follow:\s*false/);

  const routeFiles = [
    'app/%5F%5Fdev/pixel-signal/prototypes/page.tsx',
    'app/%5F%5Fdev/pixel-signal/prototypes/home/page.tsx',
    'app/%5F%5Fdev/pixel-signal/prototypes/login/page.tsx',
    'app/%5F%5Fdev/pixel-signal/prototypes/onboarding/page.tsx',
    'app/%5F%5Fdev/pixel-signal/prototypes/discover/page.tsx',
    'app/%5F%5Fdev/pixel-signal/prototypes/chats/page.tsx',
  ];
  for (const rel of routeFiles) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), rel)), `Missing prototype route ${rel}`);
  }

  const isolatedFiles = [
    'app/sitemap.ts',
  ];
  for (const rel of isolatedFiles) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(
      src.includes('__dev') || src.includes('pixel-signal'),
      false,
      `Production index file ${rel} must not reference dev-only prototypes`,
    );
  }

  for (const rel of [
    'app/page.tsx',
    'app/eligibility/page.tsx',
    'app/safety/page.tsx',
    'app/privacy/page.tsx',
    'app/terms/page.tsx',
    'app/support/page.tsx',
    'app/login/page.tsx',
    'app/onboarding/page.tsx',
    'app/forgot-password/page.tsx',
    'app/reset-password/page.tsx',
    'app/(app)/discover/page.tsx',
    'app/(app)/likes/page.tsx',
    'components/Navbar.tsx',
    'components/BottomNav.tsx',
    'components/PublicFooter.tsx',
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(
      src.includes('__dev') || src.includes('prototypes'),
      false,
      `Production file ${rel} must not reference dev-only prototype routes`,
    );
  }

  const guardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/SiteChromeGuard.tsx'),
    'utf8',
  );
  assert.match(guardSrc, /classifyShellRoute/);
  const shellRoutesSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'lib/shell-routes.ts'),
    'utf8',
  );
  assert.match(shellRoutesSrc, /'\/__dev'/);

  const reviewChromeHtml = renderToStaticMarkup(
    React.createElement(
      PrototypeChromeProvider,
      null,
      React.createElement(PixelSignalPrototypeChrome, {
        active: 'home',
        title: 'Test Home',
      }),
    ),
  );
  assert.match(reviewChromeHtml, /dev-prototype-chrome/);
  assert.match(reviewChromeHtml, /Presentation Mode/);
});

test('Phase 3.2 design hygiene: zero directional CTA arrows, raw UI glyphs, synthetic tags, or presentation-mode dev chrome', () => {
  const disallowedVisiblePattern = /[→←➜➝⟶⋯▶]|SYNTHETIC/i;
  for (const proto of [
    PrototypeGallery,
    PrototypeHome,
    PrototypeLogin,
    PrototypeOnboarding,
    PrototypeDiscover,
    PrototypeChats,
  ]) {
    const html = renderToStaticMarkup(React.createElement(proto));
    const visibleText = html.replace(/<[^>]+>/g, ' ');
    assert.equal(
      disallowedVisiblePattern.test(visibleText),
      false,
      `Prototype visible text must not contain directional CTA arrows, raw ⋯/▶ glyphs, or SYNTHETIC badges`,
    );
  }

  (globalThis as { __PS_TEST_QUERY__?: string }).__PS_TEST_QUERY__ = 'mode=presentation';
  try {
    for (const proto of [
      PrototypeHome,
      PrototypeLogin,
      PrototypeOnboarding,
      PrototypeDiscover,
      PrototypeChats,
    ]) {
      const presHtml = renderToStaticMarkup(
        React.createElement(
          PrototypeChromeProvider,
          null,
          React.createElement(PixelSignalPrototypeChrome, {
            active: 'home',
            title: 'Presentation Check',
          }),
          React.createElement(proto),
        ),
      );
      assert.equal(presHtml.includes('dev-prototype-chrome'), false);
      assert.equal(presHtml.includes('Dev note:'), false);
      assert.equal(presHtml.includes('Preview Empty'), false);
      assert.equal(presHtml.includes('Chat State'), false);
      assert.equal(presHtml.includes('Design Placeholder'), false);
    }
  } finally {
    delete (globalThis as { __PS_TEST_QUERY__?: string }).__PS_TEST_QUERY__;
  }

  const nextConfigSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'next.config.mjs'),
    'utf8',
  );
  assert.match(nextConfigSrc, /process\.env\.NODE_ENV\s*!==\s*'production'/);
  assert.match(nextConfigSrc, /devIndicators:\s*false/);
});
