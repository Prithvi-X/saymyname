import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import {
  classifyShellRoute,
  isAuthRoute,
  isDevPreviewRoute,
  isMemberWorkspaceRoute,
  isPublicRoute,
} from '../lib/shell-routes.ts';

const require = createRequire(import.meta.url);

interface MockAuthSnapshot {
  authState: 'LOADING' | 'UNAUTHENTICATED' | 'VERIFICATION_PENDING' | 'VERIFIED_MEMBER' | 'SUSPENDED';
  lifecycleState: string;
  user: {
    id: string;
    email: string;
    displayName: string | null;
    accountStatus: string;
    lifecycleState: string;
    eligibility?: {
      ageStatus: string;
      studentStatus: string;
      programmeFamily: string | null;
      discoveryEligible: boolean;
    };
  } | null;
}

const g = globalThis as {
  __PS4_TEST_PATHNAME__?: string;
  __PS4_TEST_AUTH__?: MockAuthSnapshot;
};

function loadWebModule<T = Record<string, unknown>>(relPathFromWeb: string): T {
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
          usePathname: () => g.__PS4_TEST_PATHNAME__ ?? '/',
          useSearchParams: () => new URLSearchParams(),
          useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
        };
      }
      if (specifier.endsWith('/lib/auth-context') || specifier === '../lib/auth-context') {
        return {
          AuthProvider: ({ children }: { children: React.ReactNode }) =>
            React.createElement('div', { 'data-mock-auth-provider': 'true' }, children),
          useAuth: () => ({
            ...(g.__PS4_TEST_AUTH__ ?? {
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
      if (specifier.endsWith('/lib/api') || specifier === '../lib/api' || specifier === '../../lib/api') {
        return {
          sanitizeDisplayName: (value: string | null | undefined) => (value ?? '').trim(),
        };
      }
      if (specifier.endsWith('/lib/discover-state') || specifier === '../../lib/discover-state') {
        return {
          formatProgrammeLabel: (p: string | null | undefined) => p || 'Data Science and Applications',
          getInitials: (name: string) =>
            name
              .split(' ')
              .map((w) => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase(),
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

const Navbar = loadWebModule<{ default: React.FC<{ editorialEnabled?: boolean }> }>(
  'components/Navbar.tsx',
).default;
const BottomNav = loadWebModule<{ default: React.FC }>('components/BottomNav.tsx').default;
const PublicFooter = loadWebModule<{
  default: React.FC<{ supportEmail?: string | null; editorialEnabled?: boolean }>;
}>('components/PublicFooter.tsx').default;
const { Logo } = loadWebModule<{ Logo: React.FC<Record<string, unknown>> }>('components/brand/Logo.tsx');
const ui = loadWebModule<{
  Button: React.FC<Record<string, unknown>>;
  Input: React.FC<Record<string, unknown>>;
  PasswordInput: React.FC<Record<string, unknown>>;
  Badge: React.FC<Record<string, unknown>>;
  Tabs: React.FC<Record<string, unknown>>;
  Dialog: React.FC<Record<string, unknown>>;
  EmptyState: React.FC<Record<string, unknown>>;
  IntervalEmptyComposition: React.FC<Record<string, unknown>>;
  PageHeader: React.FC<Record<string, unknown>>;
  Avatar: React.FC<Record<string, unknown>>;
  Skeleton: React.FC<Record<string, unknown>>;
  StructuredListRow: React.FC<Record<string, unknown>>;
  Divider: React.FC<Record<string, unknown>>;
  MutualMatchDialog: React.FC<Record<string, unknown>>;
}>('components/ui/index.ts');

test('shell-routes classifies all 17 production routes and dev preview routes explicitly', () => {
  for (const r of ['/', '/eligibility', '/safety', '/privacy', '/terms', '/support']) {
    assert.equal(classifyShellRoute(r), 'public');
    assert.equal(isPublicRoute(r), true);
  }
  for (const r of ['/login', '/register', '/onboarding', '/forgot-password', '/reset-password']) {
    assert.equal(classifyShellRoute(r), 'auth');
    assert.equal(isAuthRoute(r), true);
  }
  for (const r of ['/discover', '/likes', '/matches', '/chats', '/chats/123', '/profile']) {
    assert.equal(classifyShellRoute(r), 'member');
    assert.equal(isMemberWorkspaceRoute(r), true);
  }
  for (const r of ['/__dev/pixel-signal', '/__dev/pixel-signal/prototypes/home', '/__dev/pixel-signal/shell-audit']) {
    assert.equal(classifyShellRoute(r), 'dev');
    assert.equal(isDevPreviewRoute(r), true);
  }
  assert.equal(classifyShellRoute('/unknown-not-found'), 'public');
});

test('Brand integration renders PixelSignalMark by default while preserving legacy symbol concepts', () => {
  const psLogoHtml = renderToStaticMarkup(React.createElement(Logo, { size: 'sm' }));
  assert.match(psLogoHtml, /data-pixel-signal-mark="true"/);
  assert.match(psLogoHtml, /data-mark-variant="compact"/);
  assert.match(psLogoHtml, /aria-label="SayMyName"/);

  const legacyLogoHtml = renderToStaticMarkup(
    React.createElement(Logo, { size: 'lg', symbolConcept: 'A' }),
  );
  assert.match(legacyLogoHtml, /id="interval-concept-a"/);
  assert.equal(legacyLogoHtml.includes('data-pixel-signal-mark="true"'), false);
});

test('Navbar, BottomNav, and PublicFooter handle visitor, incomplete, and active verified member states strictly', () => {
  try {
    // 1. Visitor state on '/'
    g.__PS4_TEST_PATHNAME__ = '/';
    g.__PS4_TEST_AUTH__ = {
      authState: 'UNAUTHENTICATED',
      lifecycleState: 'UNAUTHENTICATED',
      user: null,
    };
    const visitorNav = renderToStaticMarkup(React.createElement(Navbar));
    const visitorBottom = renderToStaticMarkup(React.createElement(BottomNav));
    const visitorFooter = renderToStaticMarkup(React.createElement(PublicFooter));

    assert.match(visitorNav, /data-shell-mode="public"/);
    assert.match(visitorNav, /Eligibility/);
    assert.match(visitorNav, /Safety/);
    assert.match(visitorNav, /Sign In/);
    assert.match(visitorNav, /Sign Up/);
    // Strictly md breakpoint alignment: never hidden sm:flex paired with md:hidden toggle
    assert.equal(visitorNav.includes('hidden sm:flex'), false);
    assert.equal(visitorNav.includes('→'), false);
    assert.equal(visitorBottom, '');
    assert.match(visitorFooter, /production-public-footer/);
    assert.match(visitorFooter, /IIT Madras/);

    // 2. Incomplete account state on '/onboarding'
    g.__PS4_TEST_PATHNAME__ = '/onboarding';
    g.__PS4_TEST_AUTH__ = {
      authState: 'VERIFICATION_PENDING',
      lifecycleState: 'VERIFICATION_PENDING',
      user: {
        id: 'u-pending',
        email: 'synthetic.pending@study.iitm.ac.in',
        displayName: 'Pending Peer',
        accountStatus: 'ACTIVE',
        lifecycleState: 'VERIFICATION_PENDING',
      },
    };
    const pendingNav = renderToStaticMarkup(React.createElement(Navbar));
    const pendingBottom = renderToStaticMarkup(React.createElement(BottomNav));
    assert.match(pendingNav, /data-shell-mode="incomplete"/);
    assert.match(pendingNav, /Continue Setup/);
    assert.match(pendingNav, /Sign Out/);
    assert.equal(pendingNav.includes('→'), false);
    assert.equal(pendingBottom, '');

    // 3. Active Verified Member on '/discover'
    g.__PS4_TEST_PATHNAME__ = '/discover';
    g.__PS4_TEST_AUTH__ = {
      authState: 'VERIFIED_MEMBER',
      lifecycleState: 'ACTIVE_MEMBER',
      user: {
        id: 'u-active',
        email: 'synthetic.member@study.iitm.ac.in',
        displayName: 'Meera Krishnan',
        accountStatus: 'ACTIVE',
        lifecycleState: 'ACTIVE_MEMBER',
        eligibility: {
          ageStatus: 'VERIFIED',
          studentStatus: 'VERIFIED',
          programmeFamily: 'DATA_SCIENCE',
          discoveryEligible: true,
        },
      },
    };
    const memberNav = renderToStaticMarkup(React.createElement(Navbar));
    const memberBottom = renderToStaticMarkup(React.createElement(BottomNav));
    const memberFooter = renderToStaticMarkup(React.createElement(PublicFooter));

    assert.match(memberNav, /data-shell-mode="member"/);
    assert.match(memberNav, /Discover/);
    assert.match(memberNav, /Likes/);
    assert.match(memberNav, /Matches/);
    assert.match(memberNav, /Chats/);
    assert.match(memberNav, /Profile/);
    // Per member-ui-contract.md §3: top bar keeps minimal Avatar menu without persistent Verified pill
    assert.equal(/Verified/.test(memberNav), false);
    assert.match(memberNav, /aria-controls="member-account-menu"/);
    assert.match(memberNav, /aria-current="page"/);
    assert.match(memberBottom, /production-bottom-nav/);
    assert.match(memberBottom, /aria-current="page"/);
    assert.equal(memberFooter, '');
  } finally {
    delete g.__PS4_TEST_PATHNAME__;
    delete g.__PS4_TEST_AUTH__;
  }
});

test('Shared UI primitives preserve legacy defaults and support opt-in Pixel Signal variants', () => {
  // Legacy default preservation
  const legacyBtn = renderToStaticMarkup(React.createElement(ui.Button, null, 'Save'));
  assert.match(legacyBtn, /bg-iris/);
  assert.match(legacyBtn, /data-ui-theme="legacy"/);

  // Pixel Signal Button variants
  for (const variant of ['primary', 'secondary', 'quiet', 'destructive', 'icon-only']) {
    const html = renderToStaticMarkup(
      React.createElement(
        ui.Button,
        { theme: 'pixel-signal', variant, 'aria-label': variant === 'icon-only' ? 'Action' : undefined },
        variant === 'icon-only' ? 'X' : variant,
      ),
    );
    assert.match(html, /data-ui-theme="pixel-signal"/);
    assert.equal(html.includes('bg-iris'), false);
  }

  // Input + PasswordInput
  const psInput = renderToStaticMarkup(
    React.createElement(ui.Input, {
      theme: 'pixel-signal',
      label: 'Study Email',
      error: 'Valid email required',
      readOnly: true,
    }),
  );
  assert.match(psInput, /aria-invalid="true"/);
  assert.match(psInput, /role="alert"/);
  assert.match(psInput, /readOnly=""/);
  assert.match(psInput, /border-\[#F07878\]/);

  const psPassword = renderToStaticMarkup(
    React.createElement(ui.PasswordInput, {
      theme: 'pixel-signal',
      label: 'Password',
    }),
  );
  assert.match(psPassword, /aria-label="Show password"/);
  assert.match(psPassword, /aria-pressed="false"/);
  assert.match(psPassword, /min-w-\[44px\] min-h-\[44px\]/);

  // Badge semantic states
  const psBadge = renderToStaticMarkup(
    React.createElement(ui.Badge, { theme: 'pixel-signal', variant: 'verified' }, 'Verified'),
  );
  assert.match(psBadge, /#132B24/);
  assert.match(psBadge, /Verified/);

  // Tabs ARIA relationships
  const psTabs = renderToStaticMarkup(
    React.createElement(ui.Tabs, {
      theme: 'pixel-signal',
      idPrefix: 'audit',
      tabs: [
        { id: 'overview', label: 'Overview', panelId: 'panel-overview' },
        { id: 'security', label: 'Security', badge: '2', panelId: 'panel-security' },
      ],
      activeTab: 'overview',
      onChange: () => {},
    }),
  );
  assert.match(psTabs, /role="tablist"/);
  assert.match(psTabs, /aria-selected="true"/);
  assert.match(psTabs, /aria-controls="panel-overview"/);
  assert.match(psTabs, /bg-\[#1677F2\]/);

  // EmptyState, PageHeader, Avatar, Skeleton, StructuredListRow, Divider, MutualMatchDialog
  const pageHeader = renderToStaticMarkup(
    React.createElement(ui.PageHeader, {
      theme: 'pixel-signal',
      contextLabel: 'Member account',
      title: 'Preferences',
    }),
  );
  assert.match(pageHeader, /bg-\[#1677F2\]/);

  const row = renderToStaticMarkup(
    React.createElement(
      ui.StructuredListRow,
      {
        theme: 'pixel-signal',
        selected: true,
        media: React.createElement(ui.Avatar, { theme: 'pixel-signal', name: 'Aarav Mehta', verified: true }),
      },
      'Row body',
    ),
  );
  assert.match(row, /bg-\[#1B2C49\]/);
  assert.match(row, /AM/);

  const empty = renderToStaticMarkup(
    React.createElement(ui.IntervalEmptyComposition, {
      theme: 'pixel-signal',
      eyebrow: 'Discover',
      title: 'No profiles waiting',
      description: 'Check back soon.',
      variant: 'discover',
    }),
  );
  assert.match(empty, /Empty state composition: no-discover-profiles/);

  const matchHtml = renderToStaticMarkup(
    React.createElement(ui.MutualMatchDialog, {
      theme: 'pixel-signal',
      matchResult: {
        matched: true,
        matchedProfile: {
          id: 'p1',
          displayName: 'Meera Krishnan',
          programmeFamily: 'ELECTRONIC_SYSTEMS',
          primaryPhotoUrl: null,
        },
      },
      onClose: () => {},
      onOpenConversation: () => {},
    }),
  );
  assert.match(matchHtml, /It is a mutual match/);
  assert.match(matchHtml, /Connection signal study \(aligned\)/);
});

test('/design-system page uses server-side production notFound() isolation', () => {
  const dsPage = fs.readFileSync(
    path.resolve(process.cwd(), 'app/design-system/page.tsx'),
    'utf8',
  );
  assert.match(dsPage, /export const dynamic = 'force-dynamic'/);
  assert.match(dsPage, /notFound\(\)/);
  assert.equal(dsPage.includes("'use client'"), false);
});
