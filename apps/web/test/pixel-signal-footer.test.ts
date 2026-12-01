import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import {
  AUTH_SHELL_ROUTES,
  MEMBER_SHELL_ROUTES,
  PUBLIC_SHELL_ROUTES,
  classifyShellRoute,
  shouldShowPublicFooter,
} from '../lib/shell-routes.ts';

const require = createRequire(import.meta.url);

const g = globalThis as {
  __FOOTER_TEST_PATHNAME__?: string;
  __FOOTER_TEST_AUTH__?: {
    authState: string;
    lifecycleState: string;
    user: Record<string, unknown> | null;
  };
};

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
      if (specifier === 'next/link') {
        return {
          __esModule: true,
          default: ({ href, children, ...rest }: Record<string, unknown>) =>
            React.createElement('a', { href, ...rest }, children as React.ReactNode),
        };
      }
      if (specifier === 'next/navigation') {
        return {
          usePathname: () => g.__FOOTER_TEST_PATHNAME__ ?? '/',
          useSearchParams: () => new URLSearchParams(),
          useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
        };
      }
      if (specifier.endsWith('/lib/auth-context') || specifier === '../lib/auth-context') {
        return {
          AuthProvider: ({ children }: { children: React.ReactNode }) =>
            React.createElement(React.Fragment, null, children),
          useAuth: () => ({
            ...(g.__FOOTER_TEST_AUTH__ ?? {
              authState: 'UNAUTHENTICATED',
              lifecycleState: 'UNAUTHENTICATED',
              user: null,
            }),
            isLoading: false,
            refreshUser: async () => null,
            hydrateSessionUser: (u: unknown) => u,
            logout: async () => {},
          }),
        };
      }
      if (specifier.endsWith('/lib/api') || specifier === '../lib/api') {
        return {
          sanitizeDisplayName: (value: string | null | undefined) => (value ?? '').trim(),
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

const { SiteChromeGuard } = loadWebComponent<{
  SiteChromeGuard: React.FC<{
    editorialEnabled: boolean;
    supportEmail: string | null;
    children?: React.ReactNode;
  }>;
}>('components/SiteChromeGuard.tsx');

const PublicFooter = loadWebComponent<{
  default: React.FC<{ supportEmail?: string | null; editorialEnabled?: boolean }>;
}>('components/PublicFooter.tsx').default;

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  return haystack.split(needle).length - 1;
}

test('shouldShowPublicFooter enables footer strictly on public website & public 404 routes', () => {
  for (const r of [...PUBLIC_SHELL_ROUTES, '/non-existent-directory-page']) {
    assert.equal(shouldShowPublicFooter(r), true, `${r} must display public footer`);
  }

  for (const r of [
    ...AUTH_SHELL_ROUTES,
    ...MEMBER_SHELL_ROUTES,
    '/chats/match-uuid-123',
    '/design-system',
    '/__dev/pixel-signal',
    '/__dev/pixel-signal/prototypes/home',
  ]) {
    assert.equal(shouldShowPublicFooter(r), false, `${r} must hide public footer`);
  }
});

test('SiteChromeGuard renders PublicFooter exactly once on public routes and zero times on auth/member/dev/system routes', () => {
  try {
    g.__FOOTER_TEST_AUTH__ = {
      authState: 'UNAUTHENTICATED',
      lifecycleState: 'UNAUTHENTICATED',
      user: null,
    };

    for (const r of [...PUBLIC_SHELL_ROUTES, '/non-existent-public-route']) {
      g.__FOOTER_TEST_PATHNAME__ = r;
      const html = renderToStaticMarkup(
        React.createElement(
          SiteChromeGuard,
          { editorialEnabled: false, supportEmail: null },
          React.createElement('div', { 'data-page-stub': r }, 'Content'),
        ),
      );
      assert.equal(
        countOccurrences(html, 'data-testid="production-public-footer"'),
        1,
        `${r} must render exactly 1 PublicFooter`,
      );
      assert.match(html, /class="min-h-\[100dvh\] flex flex-col bg-\[#070B16\] text-\[#F1F5FB\]"/);
      assert.match(html, /class="app-main-content focus:outline-none"/);
    }

    for (const r of [...AUTH_SHELL_ROUTES, '/design-system', '/__dev/pixel-signal']) {
      g.__FOOTER_TEST_PATHNAME__ = r;
      const html = renderToStaticMarkup(
        React.createElement(
          SiteChromeGuard,
          { editorialEnabled: false, supportEmail: null },
          React.createElement('div', { 'data-page-stub': r }, 'Auth/System'),
        ),
      );
      assert.equal(
        countOccurrences(html, 'data-testid="production-public-footer"'),
        0,
        `${r} must NOT render PublicFooter`,
      );
      assert.equal(classifyShellRoute(r) === 'member', false);
    }

    g.__FOOTER_TEST_AUTH__ = {
      authState: 'VERIFIED_MEMBER',
      lifecycleState: 'ACTIVE_MEMBER',
      user: {
        id: 'member-1',
        email: 'member@ds.study.iitm.ac.in',
        displayName: 'Meera Nair',
        accountStatus: 'active',
        lifecycleState: 'ACTIVE_MEMBER',
        eligibility: {
          ageStatus: 'approved',
          studentStatus: 'approved',
          programmeFamily: 'data_science_applications',
          discoveryEligible: true,
        },
      },
    };

    for (const r of MEMBER_SHELL_ROUTES) {
      g.__FOOTER_TEST_PATHNAME__ = r;
      const html = renderToStaticMarkup(
        React.createElement(
          SiteChromeGuard,
          { editorialEnabled: false, supportEmail: null },
          React.createElement('div', { 'data-page-stub': r }, 'Member workspace'),
        ),
      );
      assert.equal(
        countOccurrences(html, 'data-testid="production-public-footer"'),
        0,
        `${r} must NOT render PublicFooter`,
      );
      assert.equal(
        countOccurrences(html, 'data-testid="production-bottom-nav"'),
        1,
        `${r} must preserve BottomNav on member routes`,
      );
    }
  } finally {
    delete g.__FOOTER_TEST_PATHNAME__;
    delete g.__FOOTER_TEST_AUTH__;
  }
});

test('PublicFooter preserves existing copy, legal disclaimers, truthful fallback, and natural flex flow', () => {
  try {
    g.__FOOTER_TEST_PATHNAME__ = '/';
    const unconfiguredHtml = renderToStaticMarkup(
      React.createElement(PublicFooter, { supportEmail: null, editorialEnabled: false }),
    );
    assert.match(unconfiguredHtml, /Platform &amp; Access/);
    assert.match(unconfiguredHtml, /Governance &amp; Support/);
    assert.match(unconfiguredHtml, /href="\/eligibility"/);
    assert.match(unconfiguredHtml, /href="\/safety"/);
    assert.match(unconfiguredHtml, /href="\/login"/);
    assert.match(unconfiguredHtml, /href="\/onboarding"/);
    assert.match(unconfiguredHtml, /href="\/privacy"/);
    assert.match(unconfiguredHtml, /href="\/terms"/);
    assert.match(unconfiguredHtml, /href="\/support"/);
    assert.match(unconfiguredHtml, /Support details published on the Support page\./);
    assert.match(unconfiguredHtml, /not owned, endorsed, operated by, or officially affiliated with IIT Madras/);
    assert.match(unconfiguredHtml, /Phase 1 Non-Campus BS Cohort/);
    assert.equal(unconfiguredHtml.includes('mailto:'), false);

    // Must not use fixed, absolute, or floating top margin hacks
    assert.equal(/\bfixed\b|\babsolute\b|\bmt-16\b/.test(unconfiguredHtml), false);

    const configuredHtml = renderToStaticMarkup(
      React.createElement(PublicFooter, {
        supportEmail: 'support@saymyname.in',
        editorialEnabled: false,
      }),
    );
    assert.match(configuredHtml, /href="mailto:support@saymyname\.in"/);
  } finally {
    delete g.__FOOTER_TEST_PATHNAME__;
  }
});

test('globals.css and error boundaries uphold flex-column layout ownership without forced bottom voids', () => {
  const globalsCss = fs.readFileSync(path.resolve(process.cwd(), 'app/globals.css'), 'utf8');
  const mainRuleMatch = globalsCss.match(/\.app-main-content\s*\{[\s\S]*?\}/);
  assert.ok(mainRuleMatch, '.app-main-content rule must exist in globals.css');
  assert.match(mainRuleMatch[0], /flex:\s*1\s+1\s+0%/);
  assert.equal(mainRuleMatch[0].includes('padding-bottom: 76px'), false);
  assert.equal(mainRuleMatch[0].includes('calc(100vh - 66px)'), false);

  const errorSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/error.tsx'), 'utf8');
  const globalErrorSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/global-error.tsx'), 'utf8');
  assert.equal(errorSrc.includes('PublicFooter'), false);
  assert.equal(globalErrorSrc.includes('PublicFooter'), false);
});
