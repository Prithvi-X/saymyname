import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  mineralNightColors,
  pixelSignalColors,
  pixelSignalContrastPairs,
  pixelSignalGeometry,
  pixelSignalLayout,
  pixelSignalMotion,
  pixelSignalPalette,
  pixelSignalPixels,
  pixelSignalTypography,
} from '@saymyname/design-tokens';

function srgbChannelToLinear(channel255: number): number {
  const srgb = channel255 / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const normalized = hex.trim().replace(/^#/, '');
  assert.match(normalized, /^[0-9A-Fa-f]{6}$/, `Invalid 6-digit hex color: ${hex}`);
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('WCAG 2.2 AA contrast validation passes for every semantic Pixel Signal token pair', () => {
  assert.ok(pixelSignalContrastPairs.length >= 30, 'Expected exhaustive contrast matrix coverage');

  for (const pair of pixelSignalContrastPairs) {
    const actual = contrastRatio(pair.fg, pair.bg);
    const rounded = Number(actual.toFixed(2));
    assert.ok(
      actual >= pair.minRatio,
      `${pair.id} (${pair.description}): ${pair.fg} on ${pair.bg} measured ${rounded}:1, requires >= ${pair.minRatio}:1 (${pair.requirement})`,
    );
  }
});

test('Brand Signal Blue (#1677F2) is intentionally separated from accessible interactive CTA background', () => {
  const whiteOnBrandBlue = contrastRatio(pixelSignalPalette.white, pixelSignalPalette.signalBlue);
  assert.ok(
    whiteOnBrandBlue < 4.5,
    'Raw #1677F2 with white text is below 4.5:1 and must remain reserved for brand/decorative signals',
  );

  assert.notEqual(pixelSignalColors.interactive.primaryBg, pixelSignalPalette.signalBlue);
  assert.ok(
    contrastRatio(
      pixelSignalColors.interactive.primaryText,
      pixelSignalColors.interactive.primaryBg,
    ) >= 4.5,
  );
  assert.ok(
    contrastRatio(pixelSignalColors.interactive.cyanText, pixelSignalColors.interactive.cyanBg) >=
      7.0,
  );
});

test('Mineral Night legacy design tokens and CSS custom properties remain intact', () => {
  assert.equal(mineralNightColors.void, '#0B0D10');
  assert.equal(mineralNightColors.iris, '#8580C4');

  const tokensCssPath = path.resolve(
    process.cwd(),
    '../../packages/design-tokens/styles/tokens.css',
  );
  const css = fs.readFileSync(tokensCssPath, 'utf8');

  assert.match(css, /--smn-stage:\s*#0B0D10;/);
  assert.match(css, /--smn-accent-iris:\s*#8580C4;/);
  assert.match(css, /--smn-ps-void:\s*#070B16;/);
  assert.match(css, /--smn-ps-blue-brand:\s*#1677F2;/);
  assert.match(css, /--smn-ps-blue-interactive:\s*#1263CC;/);
  assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)/);
});

test('Pixel Signal typography, pixel grammar, layout, geometry and motion invariants hold', () => {
  assert.ok(pixelSignalTypography.scale.heroDisplay.desktopPx >= 60);
  assert.ok(pixelSignalTypography.scale.heroDisplay.desktopPx <= 72);
  assert.ok(pixelSignalTypography.scale.body.desktopPx >= 16);

  assert.equal(pixelSignalGeometry.radii.pixel, '0px');
  assert.equal(pixelSignalGeometry.radii.control, '8px');
  assert.equal(pixelSignalGeometry.radii.panel, '12px');

  assert.equal(pixelSignalLayout.breakpoints.mobile, 360);
  assert.equal(pixelSignalLayout.breakpoints.tablet, 768);
  assert.equal(pixelSignalLayout.breakpoints.desktop, 1280);
  assert.equal(pixelSignalLayout.breakpoints.wideDesktop, 1600);

  assert.deepEqual(pixelSignalPixels.modules.macroPx, [24, 32, 48]);
  assert.deepEqual(pixelSignalPixels.modules.mediumPx, [12, 16, 24]);
  assert.deepEqual(pixelSignalPixels.modules.microPx, [6, 8, 12]);
  assert.equal(pixelSignalPixels.colorBudget.roseMaxRatio, 0.015);

  assert.equal(pixelSignalMotion.reducedMotionFallback.allowAmbientPulse, false);
  assert.ok(pixelSignalMotion.durations.signature <= 380);
});

test('Zero undefined sage Tailwind class usages remain in apps/web source files', () => {
  const roots = [
    path.resolve(process.cwd(), 'app'),
    path.resolve(process.cwd(), 'components'),
  ];
  const sageClassPattern = /\b(?:bg|text|border|ring)-sage(?:\/[0-9]+)?\b/;

  function walk(dir: string): string[] {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...walk(fullPath));
      } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
        files.push(fullPath);
      }
    }
    return files;
  }

  for (const root of roots) {
    for (const file of walk(root)) {
      const content = fs.readFileSync(file, 'utf8');
      assert.equal(
        sageClassPattern.test(content),
        false,
        `Found undefined sage utility class in ${file}`,
      );
    }
  }
});
