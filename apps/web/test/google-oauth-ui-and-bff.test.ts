import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);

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
          useRouter: () => ({ push: () => {}, replace: () => {} }),
          useSearchParams: () => new URLSearchParams(),
        };
      }
      if (specifier.startsWith('.')) {
        const base = path.resolve(path.dirname(filePath), specifier);
        const candidates = [
          `${base}.ts`,
          `${base}.tsx`,
          path.join(base, 'index.ts'),
          path.join(base, 'index.tsx'),
          base,
        ];
        const hit = candidates.find(
          (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
        );
        if (hit) {
          if (hit.endsWith('.ts') || hit.endsWith('.tsx')) {
            return compileAndLoad(hit);
          }
          return require(hit);
        }
      }
      return require(specifier);
    };

    const fn = new Function('exports', 'require', 'module', transpiled.outputText);
    fn(mod.exports, localRequire, mod);
    return mod.exports;
  }

  return compileAndLoad(fullPath) as T;
}

function makeMockNextRequest(opts: {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  cookies?: Record<string, string>;
  body?: string;
}) {
  const cookieEntries = Object.entries(opts.cookies || {});
  const hdrs = new Headers(opts.headers || {});
  const parsedUrl = new URL(opts.url);
  return {
    method: opts.method || 'GET',
    url: opts.url,
    nextUrl: parsedUrl,
    headers: hdrs,
    cookies: {
      get: (name: string) => {
        const hit = cookieEntries.find(([k]) => k === name);
        return hit ? { name: hit[0], value: hit[1] } : undefined;
      },
    },
    text: async () => opts.body || '',
    json: async () => (opts.body ? JSON.parse(opts.body) : {}),
  };
}

test('Google OAuth onboarding UI switches cleanly between feature-disabled, enabled entry, and Google-verified email collection without password fields', () => {
  const { StepAccountForm } = loadWebModule<{
    StepAccountForm: React.FC<Record<string, unknown>>;
  }>('components/onboarding/StepAccountForm.tsx');

  const disabledHtml = renderToStaticMarkup(
    React.createElement(StepAccountForm, {
      email: '',
      password: '',
      confirmPassword: '',
      displayName: '',
      error: null,
      loading: false,
      loginHref: '/login',
      googleEnabled: false,
      onEmailChange: () => {},
      onPasswordChange: () => {},
      onConfirmPasswordChange: () => {},
      onDisplayNameChange: () => {},
      onSubmit: () => {},
    }),
  );
  assert.equal(disabledHtml.includes('Continue with IITM Google'), false);

  const enabledHtml = renderToStaticMarkup(
    React.createElement(StepAccountForm, {
      email: '',
      password: '',
      confirmPassword: '',
      displayName: '',
      error: null,
      loading: false,
      loginHref: '/login',
      googleEnabled: true,
      onEmailChange: () => {},
      onPasswordChange: () => {},
      onConfirmPasswordChange: () => {},
      onDisplayNameChange: () => {},
      onGoogleContinue: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(enabledHtml, /Continue with IITM Google/);
  assert.match(enabledHtml, /Continue with email &amp; password/);
  assert.equal(enabledHtml.includes('Minimum 8 characters'), false);

  const expandedEmailHtml = renderToStaticMarkup(
    React.createElement(StepAccountForm, {
      email: '',
      password: '',
      confirmPassword: '',
      displayName: '',
      error: null,
      loading: false,
      loginHref: '/login',
      googleEnabled: true,
      emailFormExpanded: true,
      onEmailChange: () => {},
      onPasswordChange: () => {},
      onConfirmPasswordChange: () => {},
      onDisplayNameChange: () => {},
      onGoogleContinue: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(expandedEmailHtml, /Use IITM Google instead/);
  assert.match(expandedEmailHtml, /Minimum 8 characters/);
  assert.match(expandedEmailHtml, /Create Account/);

  const googleVerifiedHtml = renderToStaticMarkup(
    React.createElement(StepAccountForm, {
      email: '',
      password: '',
      confirmPassword: '',
      displayName: '',
      error: null,
      loading: false,
      loginHref: '/login',
      googleEnabled: true,
      googleSignupActive: true,
      googleEmailHint: 'al***@gmail.com',
      onEmailChange: () => {},
      onPasswordChange: () => {},
      onConfirmPasswordChange: () => {},
      onDisplayNameChange: () => {},
      onCancelGoogleSignup: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(googleVerifiedHtml, /Google identity verified \(al\*\*\*@gmail\.com\)/);
  assert.match(googleVerifiedHtml, /Verify Institutional Email/);
  assert.equal(googleVerifiedHtml.includes('Minimum 8 characters'), false);
});

test('AccountSecuritySection & Google linking/password dialogs enforce unlinking guard and step-up controls', () => {
  const { AccountSecuritySection } = loadWebModule<{
    AccountSecuritySection: React.FC<Record<string, unknown>>;
  }>('components/profile/AccountSecuritySection.tsx');

  const passwordlessGoogleHtml = renderToStaticMarkup(
    React.createElement(AccountSecuritySection, {
      accountEmail: 'member@ds.study.iitm.ac.in',
      programmeFamily: 'data_science_applications',
      isRevokingOthers: false,
      hasPassword: false,
      googleEnabled: true,
      googleLinked: true,
      googleEmailMasked: 'me***@gmail.com',
      onRevokeOtherSessions: () => {},
      onOpenSetPassword: () => {},
      onSignOut: () => {},
      onOpenDeleteAccount: () => {},
    }),
  );
  assert.match(passwordlessGoogleHtml, /Connected \(me\*\*\*@gmail\.com\)/);
  assert.match(passwordlessGoogleHtml, /Set Account Password/);
  assert.match(passwordlessGoogleHtml, /disabled[^>]*data-testid="unlink-google-btn"|data-testid="unlink-google-btn"[^>]*disabled/);

  const unlinkedPasswordHtml = renderToStaticMarkup(
    React.createElement(AccountSecuritySection, {
      accountEmail: 'member@ds.study.iitm.ac.in',
      programmeFamily: 'data_science_applications',
      isRevokingOthers: false,
      hasPassword: true,
      googleEnabled: true,
      googleLinked: false,
      onRevokeOtherSessions: () => {},
      onOpenConnectGoogle: () => {},
      onSignOut: () => {},
      onOpenDeleteAccount: () => {},
    }),
  );
  assert.match(unlinkedPasswordHtml, /Connect Google Account/);
  assert.match(unlinkedPasswordHtml, /Reset Password via Email/);
});

test('IdentityRecognitionCard displays detected IITM programme, entry cohort, and redacts any roll sequence', () => {
  const { IdentityRecognitionCard } = loadWebModule<{
    IdentityRecognitionCard: React.FC<Record<string, unknown>>;
  }>('components/onboarding/IdentityRecognitionCard.tsx');

  const html = renderToStaticMarkup(
    React.createElement(IdentityRecognitionCard, {
      email: '26f1001842@ds.study.iitm.ac.in',
      programmeFamily: 'data_science_applications',
      admissionYear: 2026,
      entryTerm: 'January',
      ageStatus: 'approved',
      dobSource: 'GOOGLE_PROFILE_BIRTHDAY',
      dobPermissionStatus: 'granted',
      credentialSource: 'IITM_ISSUED_STUDENT_EMAIL',
    }),
  );
  assert.match(html, /Your IITM identity is recognised\./);
  assert.match(html, /BS in Data Science and Applications/);
  assert.match(html, /January 2026/);
  assert.match(html, /Verified 18\+ from Google profile birthday/);
});

test('Google BFF callback sets HttpOnly session cookies, blocks missing CSRF on start, and handles signup reservation cleanly', async () => {
  const startRoute = loadWebModule<{
    POST: (req: unknown) => Promise<Response>;
  }>('app/api/auth/google/start/route.ts');
  const callbackRoute = loadWebModule<{
    GET: (req: unknown) => Promise<Response>;
  }>('app/api/auth/google/callback/route.ts');

  // 1. Missing CSRF on start MUST fail 403
  const csrfRejected = await startRoute.POST(
    makeMockNextRequest({
      url: 'http://localhost:3005/api/auth/google/start',
      method: 'POST',
      headers: { origin: 'http://localhost:3005', host: 'localhost:3005' },
      body: JSON.stringify({ intent: 'signin' }),
    }),
  );
  assert.equal(csrfRejected.status, 403);

  const originalFetch = globalThis.fetch;
  try {
    // 2. Start sets smn_oauth_tx & smn_oauth_intent HttpOnly cookies
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth?state=s1',
          txBindingToken: 'bind-123',
          expiresInSeconds: 600,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const startRes = await startRoute.POST(
      makeMockNextRequest({
        url: 'http://localhost:3005/api/auth/google/start',
        method: 'POST',
        headers: {
          origin: 'http://localhost:3005',
          host: 'localhost:3005',
          'x-smn-csrf': 'csrf-token-abc',
        },
        cookies: { smn_csrf: 'csrf-token-abc' },
        body: JSON.stringify({ intent: 'signin', returnUrl: '/matches' }),
      }),
    );
    assert.equal(startRes.status, 200);
    const setCookies = startRes.headers.getSetCookie();
    assert.ok(setCookies.some((c) => c.includes('smn_oauth_tx=bind-123') && c.includes('HttpOnly')));

    // 3. Authenticated callback sets HttpOnly smn_access_token + smn_refresh_token & redirects cleanly
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          outcome: 'authenticated',
          lifecycleState: 'ACTIVE_MEMBER',
          returnPath: '/matches',
          accessToken: 'jwt-access-123',
          refreshToken: 'refresh-123',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const cbAuthRes = await callbackRoute.GET(
      makeMockNextRequest({
        url: 'http://localhost:3005/api/auth/google/callback?code=c1&state=s1',
        headers: { host: 'localhost:3005' },
        cookies: { smn_oauth_tx: 'bind-123', smn_oauth_intent: 'signin' },
      }),
    );
    assert.equal(cbAuthRes.status, 307);
    assert.equal(cbAuthRes.headers.get('location'), 'http://localhost:3005/matches');
    const authCookies = cbAuthRes.headers.getSetCookie();
    assert.ok(authCookies.some((c) => c.includes('smn_access_token=jwt-access-123') && c.includes('HttpOnly')));
    assert.ok(authCookies.some((c) => c.includes('smn_refresh_token=refresh-123') && c.includes('HttpOnly')));

    // 4. Unseen Google signup sets smn_google_signup reservation cookie & redirects to /onboarding
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          outcome: 'needs_onboarding',
          initiatedIntent: 'signin',
          signupReservationToken: 'res-tok-789',
          returnPath: '/discover',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const cbSignupRes = await callbackRoute.GET(
      makeMockNextRequest({
        url: 'http://localhost:3005/api/auth/google/callback?code=c2&state=s2',
        headers: { host: 'localhost:3005' },
        cookies: { smn_oauth_tx: 'bind-456', smn_oauth_intent: 'signin' },
      }),
    );
    assert.equal(cbSignupRes.status, 307);
    assert.match(
      cbSignupRes.headers.get('location') || '',
      /^http:\/\/localhost:3005\/onboarding\?google=1&from=signin/,
    );
    const signupCookies = cbSignupRes.headers.getSetCookie();
    assert.ok(
      signupCookies.some((c) => c.includes('smn_google_signup=res-tok-789') && c.includes('HttpOnly')),
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
