import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);

const g = globalThis as {
  __LOGIN_TEST_PATHNAME__?: string;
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
          usePathname: () => g.__LOGIN_TEST_PATHNAME__ ?? '/login',
          useSearchParams: () => new URLSearchParams(),
          useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
        };
      }
      if (specifier.endsWith('/lib/auth-context') || specifier === '../lib/auth-context') {
        return {
          useAuth: () => ({
            authState: 'UNAUTHENTICATED',
            lifecycleState: 'UNAUTHENTICATED',
            user: null,
            isLoading: false,
            refreshUser: async () => null,
            hydrateSessionUser: (u: unknown) => u,
            logout: async () => {},
          }),
        };
      }
      if (specifier.endsWith('/lib/api') || specifier === '../lib/api') {
        return {
          api: { login: async () => ({}) },
          sanitizeDisplayName: (v: string | null | undefined) => (v ?? '').trim(),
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
    return mod.exports;
  }

  return compileAndLoad(fullPath) as T;
}

test('Production /login renders full-bleed Pixel Signal visual restoration without Google OAuth or boxed left card', () => {
  const loginMod = loadWebModule<{ default: React.ComponentType }>('app/login/page.tsx');
  const html = renderToStaticMarkup(React.createElement(loginMod.default));

  // Unified full-bleed canvas & unboxed left hero
  assert.match(html, /data-testid="login-fullbleed-canvas"/);
  assert.match(html, /data-pixel-signal-field="true"/);
  assert.match(html, /data-pixel-signal-mark="true"/);
  assert.match(html, /Two identities\.(?:<!-- -->)?<br\s*\/?>One quiet interval\./);
  assert.equal(html.includes('Verified IITM BS Cohort'), false);
  assert.equal(html.includes('Mutual Consent'), false);
  assert.equal(html.includes('MEMBER SIGN IN'), false);

  // Restored Sign In panel & accessible form fields
  assert.match(html, /data-testid="login-form-panel"/);
  assert.match(html, />Sign In<\/h2>/);
  assert.match(html, /placeholder="IITM study email"/);
  assert.match(html, /placeholder="Password"/);
  assert.match(html, /aria-label="Show password"/);
  assert.match(html, /href="\/forgot-password"[^>]*>Forgot password\?</);
  assert.match(html, />Sign In<\/span><\/button>/);
  assert.match(html, /New to SayMyName\?/);
  assert.match(html, /Create an account/);

  // Feature-gated fail-closed invariant: Google OAuth button stays hidden on SSR until /api/auth/google/status confirms enabled
  assert.equal(/Sign in with Google/i.test(html), false);
  assert.equal(/[→←↗↘↑↓➜➔]/.test(html), false);

  // When rendered directly, official Google button preserves dark #131314 styling, 4-color SVG emblem, and zero arrows
  const googleBtnMod = loadWebModule<{
    GoogleSignInButton: React.FC<{ label?: string; testId?: string }>;
  }>('components/auth/GoogleSignInButton.tsx');
  const btnHtml = renderToStaticMarkup(
    React.createElement(googleBtnMod.GoogleSignInButton, { label: 'Sign in with Google' }),
  );
  assert.match(btnHtml, /Sign in with Google/);
  assert.match(btnHtml, /#131314/);
  assert.match(btnHtml, /#EA4335/);
  assert.match(btnHtml, /#4285F4/);
  assert.match(btnHtml, /#34A853/);
  assert.equal(/[→←↗↘↑↓➜➔]/.test(btnHtml), false);
});

test('Navbar renders seamless canvas integration only on /login and leaves other public routes untouched', () => {
  const navbarMod = loadWebModule<{ default: React.FC }>('components/Navbar.tsx');

  g.__LOGIN_TEST_PATHNAME__ = '/login';
  const loginNav = renderToStaticMarkup(React.createElement(navbarMod.default));
  assert.match(loginNav, /md:bg-transparent border-b border-transparent/);

  g.__LOGIN_TEST_PATHNAME__ = '/eligibility';
  const eligNav = renderToStaticMarkup(React.createElement(navbarMod.default));
  assert.match(eligNav, /bg-\[#0D172A\] border-b border-\[#2B4266\]/);
});

test('AuthSplitShell remains intact for /forgot-password and /reset-password', () => {
  const forgotSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/forgot-password/page.tsx'), 'utf8');
  const resetSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/reset-password/page.tsx'), 'utf8');
  assert.match(forgotSrc, /<AuthSplitShell/);
  assert.match(resetSrc, /<AuthSplitShell/);
});
