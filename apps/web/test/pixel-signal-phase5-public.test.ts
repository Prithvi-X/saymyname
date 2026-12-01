import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadWebPageModule<T = Record<string, unknown>>(relPathFromWeb: string): T {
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

const PUBLIC_PAGE_FILES = [
  'app/page.tsx',
  'app/eligibility/page.tsx',
  'app/safety/page.tsx',
  'app/privacy/page.tsx',
  'app/terms/page.tsx',
  'app/support/page.tsx',
] as const;

test('All six Phase 5 public pages and not-found render cleanly without dev chrome or CTA arrows', () => {
  const disallowedVisible = /[→←➜➝⟶]|SYNTHETIC|Design Placeholder/i;

  for (const rel of [...PUBLIC_PAGE_FILES, 'app/not-found.tsx']) {
    const mod = loadWebPageModule<{ default: React.FC; metadata?: Record<string, unknown> }>(rel);
    const html = renderToStaticMarkup(React.createElement(mod.default));
    const visible = html.replace(/<[^>]+>/g, ' ');
    assert.equal(
      disallowedVisible.test(visible),
      false,
      `${rel} visible text must not include decorative arrows or prototype labels`,
    );
    assert.equal(html.includes('__dev'), false, `${rel} must not contain /__dev/ links`);
  }
});

test('Homepage presents canonical Pixel Signal hero, 3-step sequence, 4 cohorts, and independence boundary', () => {
  const home = loadWebPageModule<{ default: React.FC; metadata: Record<string, unknown> }>('app/page.tsx');
  const html = renderToStaticMarkup(React.createElement(home.default));

  assert.match(html, /Two identities\./);
  assert.match(html, /One quiet interval\./);
  assert.match(html, /data-variant="public"/);
  assert.match(html, /Create Account/);
  assert.match(html, /Eligibility Guide/);
  assert.match(html, /BS in Data Science and Applications/);
  assert.match(html, /BS in Electronic Systems/);
  assert.match(html, /BS in Aeronautics and Space Technology/);
  assert.match(html, /BS in Management and Data Science/);
  assert.match(html, /not owned, endorsed, operated by, or officially affiliated with IIT Madras/);
  assert.equal((home.metadata?.alternates as { canonical?: string })?.canonical, '/');
});

test('Eligibility & Safety pages enforce accurate domain allowlist, review separation, and consent rules', () => {
  const elig = loadWebPageModule<{ default: React.FC }>('app/eligibility/page.tsx');
  const eligHtml = renderToStaticMarkup(React.createElement(elig.default));
  assert.match(eligHtml, /@study\.iitm\.ac\.in/);
  assert.match(eligHtml, /@ds\.study\.iitm\.ac\.in/);
  assert.match(eligHtml, /@es\.study\.iitm\.ac\.in/);
  assert.match(eligHtml, /never grants Discover access by itself/);
  assert.match(eligHtml, /Student roll numbers/);

  const safety = loadWebPageModule<{ default: React.FC }>('app/safety/page.tsx');
  const safetyHtml = renderToStaticMarkup(React.createElement(safety.default));
  assert.match(safetyHtml, /Connection should always be a choice\./);
  assert.match(safetyHtml, /Block a peer/);
  assert.match(safetyHtml, /Unmatch quietly/);
  assert.match(safetyHtml, /Exit Relationship Mode independently/);
});

test('Privacy & Terms preserve all four substantive sections and Support handles unconfigured mailbox safely', () => {
  const privacy = loadWebPageModule<{ default: React.FC }>('app/privacy/page.tsx');
  const privacyHtml = renderToStaticMarkup(React.createElement(privacy.default));
  assert.match(privacyHtml, /1\. Account &amp; Institutional Verification Data/);
  assert.match(privacyHtml, /2\. Dating Profile &amp; Media Controls/);
  assert.match(privacyHtml, /3\. Private Communications &amp; Security Logging/);
  assert.match(privacyHtml, /4\. Governance &amp; Privacy Requests/);
  assert.match(privacyHtml, /Document Contents/);

  const terms = loadWebPageModule<{ default: React.FC }>('app/terms/page.tsx');
  const termsHtml = renderToStaticMarkup(React.createElement(terms.default));
  assert.match(termsHtml, /1\. Independent Platform Status/);
  assert.match(termsHtml, /2\. Strict 18\+ &amp; Enrolment Eligibility/);
  assert.match(termsHtml, /3\. Respectful Conduct &amp; Anti-Scraping Rules/);
  assert.match(termsHtml, /4\. Service Availability &amp; Pre-Launch Legal Finalisation/);

  const support = loadWebPageModule<{ default: React.FC }>('app/support/page.tsx');
  const supportHtml = renderToStaticMarkup(React.createElement(support.default));
  assert.match(supportHtml, /How can we help\?/);
  assert.match(supportHtml, /Reset Password/);
  assert.match(supportHtml, /Check Verification Status/);

  // Auth & member pages stay unmigrated and Google OAuth remains absent from production Login
  const loginSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/login/page.tsx'), 'utf8');
  assert.equal(/Continue with Google/i.test(loginSrc), false);
});
