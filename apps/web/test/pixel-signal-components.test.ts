import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import {
  DESKTOP_PIXEL_CELLS,
  MOBILE_PIXEL_CELLS,
  PIXEL_TONE_HEX,
  normalizeIntensity,
  normalizeMotion,
  normalizePinkAccent,
  normalizeScale,
  normalizeVariant,
} from '../components/pixel-signal/pixel-field-data.ts';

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

const { PixelSignalField } = loadTsxModule<{
  PixelSignalField: React.FC<Record<string, unknown>>;
}>('components/pixel-signal/PixelSignalField.tsx');

const { PixelSignalMark, PixelSignalLockup } = loadTsxModule<{
  PixelSignalMark: React.FC<Record<string, unknown>>;
  PixelSignalLockup: React.FC<Record<string, unknown>>;
}>('components/pixel-signal/PixelSignalMark.tsx');

const {
  ConnectionSignalStudy,
  PixelDissolutionStudy,
  PixelLoadingIdentity,
  PixelEmptyStateStudy,
  PixelConnectionIndicator,
} = loadTsxModule<{
  ConnectionSignalStudy: React.FC<Record<string, unknown>>;
  PixelDissolutionStudy: React.FC<Record<string, unknown>>;
  PixelLoadingIdentity: React.FC<Record<string, unknown>>;
  PixelEmptyStateStudy: React.FC<Record<string, unknown>>;
  PixelConnectionIndicator: React.FC<Record<string, unknown>>;
}>('components/pixel-signal/PixelSignalStudies.tsx');

test('PixelSignalField renders deterministic SVG layers cleanly with safe defaults and aria-hidden', () => {
  const htmlA = renderToStaticMarkup(React.createElement(PixelSignalField, {}));
  const htmlB = renderToStaticMarkup(React.createElement(PixelSignalField, {}));

  assert.equal(htmlA, htmlB, 'PixelSignalField output must be deterministic across renders');
  assert.match(htmlA, /aria-hidden="true"/);
  assert.match(htmlA, /pointer-events-none/);
  assert.match(htmlA, /data-variant="auth"/);
  assert.match(htmlA, /data-intensity="medium"/);
  assert.match(htmlA, /data-pixel-scale="mixed"/);
  assert.match(htmlA, /data-pink-accent="default"/);
  assert.match(htmlA, /data-motion="static"/);
  assert.match(htmlA, /viewBox="0 0 1600 1000"/);
  assert.match(htmlA, /viewBox="0 0 430 880"/);
  assert.equal(/<(?:button|a|input|select|textarea)\b/i.test(htmlA), false);
  assert.equal(/<img\b/i.test(htmlA), false);
});

test('PixelSignalField normalizes invalid props safely and supports all four variants', () => {
  assert.equal(normalizeVariant('bogus'), 'auth');
  assert.equal(normalizeIntensity('ultra'), 'medium');
  assert.equal(normalizeScale('giant'), 'mixed');
  assert.equal(normalizePinkAccent('neon'), 'default');
  assert.equal(normalizeMotion('spin'), 'static');

  const invalidHtml = renderToStaticMarkup(
    React.createElement(PixelSignalField, {
      variant: 'bogus',
      intensity: 'ultra',
      pixelScale: 'giant',
      pinkAccent: 'neon',
      motion: 'spin',
    }),
  );
  assert.match(invalidHtml, /data-variant="auth"/);
  assert.match(invalidHtml, /data-motion="static"/);

  for (const variant of ['auth', 'public', 'member', 'ambient']) {
    const html = renderToStaticMarkup(React.createElement(PixelSignalField, { variant }));
    assert.match(html, new RegExp(`data-variant="${variant}"`));
  }
});

test('PixelSignalField preserves quiet right-side negative space and obeys pinkAccent="none"', () => {
  const rightContentCells = DESKTOP_PIXEL_CELLS.filter(
    (c) => c.x >= 880 && c.x < 1460 && c.y >= 100 && c.y <= 860,
  );
  assert.equal(
    rightContentCells.length,
    0,
    'Right content column (x: 880..1460) must remain unobstructed negative space',
  );

  const bloomCellsOutsideLowerLeft = DESKTOP_PIXEL_CELLS.filter(
    (c) => c.group === 'bloom' && (c.y < 600 || c.x > 780),
  );
  assert.equal(bloomCellsOutsideLowerLeft.length, 0);

  const noPinkHtml = renderToStaticMarkup(
    React.createElement(PixelSignalField, { variant: 'auth', pinkAccent: 'none' }),
  );
  assert.equal(noPinkHtml.includes(PIXEL_TONE_HEX['rose-bloom']), false);
  assert.equal(noPinkHtml.includes(PIXEL_TONE_HEX['rose-warm']), false);
  assert.equal(noPinkHtml.includes('rgba(235, 55, 168'), false);

  assert.ok(DESKTOP_PIXEL_CELLS.length >= 60 && DESKTOP_PIXEL_CELLS.length <= 260);
  assert.ok(MOBILE_PIXEL_CELLS.length >= 25 && MOBILE_PIXEL_CELLS.length <= 150);
});

test('PixelSignalMark renders all five variants cleanly across 16px..128px without external assets', () => {
  for (const variant of ['color', 'mono-white', 'mono-dark', 'compact', 'static']) {
    const html = renderToStaticMarkup(React.createElement(PixelSignalMark, { variant, size: 48 }));
    assert.match(html, /viewBox="0 0 48 48"/);
    assert.match(html, /width="48" height="48"/);
    assert.match(html, new RegExp(`data-mark-variant="${variant}"`));
    assert.match(html, /role="img"/);
    assert.match(html, /<title>/);
    assert.equal(/<image\b/i.test(html), false);
  }

  const staticHtml = renderToStaticMarkup(
    React.createElement(PixelSignalMark, { variant: 'static', size: 32 }),
  );
  assert.equal(staticHtml.includes('<linearGradient'), false);

  const decorativeHtml = renderToStaticMarkup(
    React.createElement(PixelSignalMark, { variant: 'color', decorative: true, size: 24 }),
  );
  assert.match(decorativeHtml, /aria-hidden="true"/);
  assert.equal(decorativeHtml.includes('role="img"'), false);

  for (const size of [16, 24, 32, 48, 64, 96, 128]) {
    const sizedHtml = renderToStaticMarkup(
      React.createElement(PixelSignalMark, { variant: 'compact', size }),
    );
    assert.match(sizedHtml, new RegExp(`width="${size}" height="${size}"`));
  }

  const lockupHtml = renderToStaticMarkup(
    React.createElement(PixelSignalLockup, { markVariant: 'color', size: 'md' }),
  );
  assert.match(lockupHtml, /SayMyName/);
});

test('PixelSignalStudies render all exploration states deterministically', () => {
  const connHtml = renderToStaticMarkup(
    React.createElement(ConnectionSignalStudy, { state: 'aligned' }),
  );
  assert.match(connHtml, /Connection signal study/);

  const dissHtml = renderToStaticMarkup(React.createElement(PixelDissolutionStudy, {}));
  assert.match(dissHtml, /Pixel dissolution study/);

  const loadStatic = renderToStaticMarkup(
    React.createElement(PixelLoadingIdentity, { motion: 'static' }),
  );
  assert.equal(loadStatic.includes('smn-ps-load-0'), false);

  const loadSubtle = renderToStaticMarkup(
    React.createElement(PixelLoadingIdentity, { motion: 'subtle' }),
  );
  assert.match(loadSubtle, /smn-ps-load-0/);

  for (const preset of [
    'no-incoming-likes',
    'no-sent-likes',
    'no-discover-profiles',
    'no-conversations',
    'no-matches',
  ]) {
    const emptyHtml = renderToStaticMarkup(React.createElement(PixelEmptyStateStudy, { preset }));
    assert.match(emptyHtml, new RegExp(preset));
  }

  for (const status of ['connecting', 'connected', 'reconnecting']) {
    const statusHtml = renderToStaticMarkup(
      React.createElement(PixelConnectionIndicator, { status }),
    );
    assert.match(statusHtml, /role="status"/);
  }
});

test('Pixel Signal engine components stay Server-Component compatible with zero Math.random() or hooks', () => {
  const engineFiles = [
    'components/pixel-signal/pixel-field-data.ts',
    'components/pixel-signal/PixelSignalField.tsx',
    'components/pixel-signal/PixelSignalMark.tsx',
    'components/pixel-signal/PixelSignalStudies.tsx',
  ];

  for (const rel of engineFiles) {
    const code = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    const codeWithoutComments = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.equal(code.includes("'use client'"), false, `${rel} must not require 'use client'`);
    assert.equal(codeWithoutComments.includes('Math.random('), false, `${rel} must not use Math.random()`);
    assert.equal(
      /\buse(?:State|Effect|Ref|LayoutEffect)\b/.test(codeWithoutComments),
      false,
      `${rel} must not use client hooks`,
    );
  }

  const globalsCss = fs.readFileSync(path.resolve(process.cwd(), 'app/globals.css'), 'utf8');
  assert.match(globalsCss, /\.smn-ps-field-drift-0/);
  assert.match(globalsCss, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*\.smn-ps-field-drift-0/);
});

test('Dev playground route is strictly development-only, noindex, excluded from sitemap, and absent from prod pages', () => {
  const devPage = fs.readFileSync(
    path.resolve(process.cwd(), 'app/%5F%5Fdev/pixel-signal/page.tsx'),
    'utf8',
  );
  assert.match(devPage, /process\.env\.NODE_ENV === 'production'/);
  assert.match(devPage, /notFound\(\)/);
  assert.match(devPage, /index:\s*false/);
  assert.match(devPage, /follow:\s*false/);

  const sitemap = fs.readFileSync(path.resolve(process.cwd(), 'app/sitemap.ts'), 'utf8');
  assert.equal(sitemap.includes('pixel-signal'), false);
  assert.equal(sitemap.includes('__dev'), false);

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
    'app/register/page.tsx',
    'app/(app)/discover/page.tsx',
    'app/(app)/likes/page.tsx',
    'components/Navbar.tsx',
    'components/BottomNav.tsx',
    'components/PublicFooter.tsx',
  ]) {
    const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(
      content.includes('__dev') || content.includes('prototypes'),
      false,
      `Production file ${rel} must not reference dev-only routes`,
    );
  }
});
