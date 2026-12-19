import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import type { LivingFieldHost, PixelNodeRecord, RippleGroupRecord, TrailNodeRecord } from '../lib/living-field-controller';

const require = createRequire(import.meta.url);

function loadWebModule<T = Record<string, unknown>>(relPathFromWeb: string): T {
  const fullPath = path.resolve(process.cwd(), relPathFromWeb);
  const loadedModules = new Map<string, Record<string, unknown>>();

  function compileAndLoad(filePath: string): Record<string, unknown> {
    if (loadedModules.has(filePath)) return loadedModules.get(filePath)!;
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
        for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')]) {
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

const {
  applyCapabilityOverrides,
  LIVING_FIELD_PRESETS,
  parseLivingFieldUserPref,
  resolveLivingFieldPreset,
} = loadWebModule<typeof import('../lib/living-field-config')>('lib/living-field-config.ts');

const {
  LivingFieldController,
} = loadWebModule<typeof import('../lib/living-field-controller')>('lib/living-field-controller.ts');

function createMockSvgEl(initialAttrs: Record<string, string | number> = {}) {
  const attrs = new Map<string, string>(
    Object.entries(initialAttrs).map(([k, v]) => [k, String(v)]),
  );
  return {
    style: { transform: '' },
    setAttribute(name: string, val: string) {
      attrs.set(name, String(val));
    },
    getAttribute(name: string) {
      return attrs.get(name) ?? null;
    },
    removeAttribute(name: string) {
      attrs.delete(name);
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 1600, height: 1000, right: 1600, bottom: 1000 };
    },
  };
}

function createFakeHost(): {
  host: LivingFieldHost;
  nearPx: PixelNodeRecord;
  farPx: PixelNodeRecord;
  trailPool: TrailNodeRecord[];
  ripplePool: RippleGroupRecord[];
} {
  const nearEl = createMockSvgEl({ x: 380, y: 180, width: 34, 'fill-opacity': 0.5, fill: '#1677F2' });
  const farEl = createMockSvgEl({ x: 1480, y: 880, width: 18, 'fill-opacity': 0.22, fill: '#1249A8' });

  const nearPx: PixelNodeRecord = {
    el: nearEl as unknown as SVGRectElement,
    x: 380,
    y: 180,
    size: 34,
    baseOpacity: 0.5,
    baseFill: '#1677F2',
    baseStrokeOpacity: 0,
    isPink: false,
    isForeground: false,
  };

  const farPx: PixelNodeRecord = {
    el: farEl as unknown as SVGRectElement,
    x: 1480,
    y: 880,
    size: 18,
    baseOpacity: 0.22,
    baseFill: '#1249A8',
    baseStrokeOpacity: 0,
    isPink: false,
    isForeground: true,
  };

  const trailPool: TrailNodeRecord[] = Array.from({ length: 12 }, () => ({
    el: createMockSvgEl({ 'fill-opacity': 0 }) as unknown as SVGRectElement,
    active: false,
    x: 0,
    y: 0,
    size: 16,
    createdAt: 0,
    fill: '#35C8F4',
  }));

  const ripplePool: RippleGroupRecord[] = Array.from({ length: 2 }, () => ({
    groupEl: createMockSvgEl() as unknown as SVGGElement,
    rects: Array.from({ length: 12 }, () => createMockSvgEl({ 'fill-opacity': 0 }) as unknown as SVGRectElement),
    active: false,
    x: 0,
    y: 0,
    startedAt: 0,
  }));

  const host: LivingFieldHost = {
    id: 'test-host',
    containerEl: { style: { transform: '' } } as unknown as HTMLElement,
    svgEl: createMockSvgEl() as unknown as SVGSVGElement,
    viewBoxW: 1600,
    viewBoxH: 1000,
    bgGradientEl: { style: { transform: '' } } as unknown as HTMLElement,
    mainLayerEl: { style: { transform: '' } } as unknown as SVGGElement,
    foreLayerEl: { style: { transform: '' } } as unknown as SVGGElement,
    pixels: [nearPx, farPx],
    trailPool,
    ripplePool,
    cachedRect: { left: 0, top: 0, width: 1600, height: 1000, right: 1600, bottom: 1000 } as DOMRect,
  };

  return { host, nearPx, farPx, trailPool, ripplePool };
}

test('Route preset resolver assigns exact Living Field modes and intensity levels', () => {
  const home = resolveLivingFieldPreset('/');
  assert.equal(home.mode, 'public-interactive');
  assert.equal(home.intensity, 'high');
  assert.equal(home.pointerInteractive, true);
  assert.equal(home.trailEnabled, true);
  assert.equal(home.rippleEnabled, true);
  assert.equal(home.parallaxEnabled, true);

  for (const r of ['/eligibility', '/safety']) {
    const p = resolveLivingFieldPreset(r);
    assert.equal(p.mode, 'public-interactive');
    assert.equal(p.intensity, 'low');
  }

  assert.equal(resolveLivingFieldPreset('/support').intensity, 'low-medium');

  for (const r of ['/privacy', '/terms']) {
    const p = resolveLivingFieldPreset(r);
    assert.equal(p.mode, 'public-interactive');
    assert.equal(p.intensity, 'very-low');
    assert.equal(p.maxDisplacementPx, 0);
    assert.equal(p.trailEnabled, false);
    assert.equal(p.rippleEnabled, false);
    assert.equal(p.ambientMotion, false);
  }

  for (const r of ['/login', '/onboarding', '/forgot-password', '/reset-password']) {
    const p = resolveLivingFieldPreset(r);
    assert.equal(p.mode, 'auth-interactive');
    assert.equal(p.intensity, 'medium');
    assert.equal(p.attenuateOnInteractiveHover, true);
  }

  for (const r of ['/discover', '/likes', '/matches', '/chats', '/profile']) {
    const p = resolveLivingFieldPreset(r);
    assert.equal(p.mode, 'member-quiet');
    assert.equal(p.intensity, 'zero');
    assert.equal(p.pointerInteractive, false);
    assert.equal(p.trailEnabled, false);
    assert.equal(p.rippleEnabled, false);
    assert.equal(p.parallaxEnabled, false);
    assert.equal(p.ambientMotion, false);
  }

  // Mode D: Error, 404, and Dev isolation
  assert.equal(resolveLivingFieldPreset('/non-existent-route').mode, 'static');
  assert.equal(resolveLivingFieldPreset('/__dev/pixel-signal').mode, 'static');
  assert.equal(resolveLivingFieldPreset('/', { isErrorBoundary: true }).mode, 'static');
});

test('Capability overrides honor prefers-reduced-motion optical tier, explicit Full/Quiet prefs, coarse touch pointers, and low-power mode', () => {
  assert.equal(parseLivingFieldUserPref('auto'), 'auto');
  assert.equal(parseLivingFieldUserPref('full'), 'full');
  assert.equal(parseLivingFieldUserPref('quiet'), 'quiet');
  assert.equal(parseLivingFieldUserPref('invalid'), 'auto');
  assert.equal(parseLivingFieldUserPref(null), 'auto');

  // Auto + reduced-motion: zero motion, calm optical hover stays ON
  const reduced = applyCapabilityOverrides(LIVING_FIELD_PRESETS.home, {
    finePointer: true,
    reducedMotion: true,
  });
  assert.equal(reduced.pointerInteractive, false);
  assert.equal(reduced.opticalHoverEnabled, true);
  assert.ok(reduced.maxIlluminationBoost > 0 && reduced.maxIlluminationBoost <= 0.28);
  assert.equal(reduced.trailEnabled, false);
  assert.equal(reduced.rippleEnabled, false);
  assert.equal(reduced.parallaxEnabled, false);
  assert.equal(reduced.ambientMotion, false);
  assert.equal(reduced.reticleEnabled, false);
  assert.equal(reduced.maxDisplacementPx, 0);

  // Explicit 'full' opt-in overrides OS reduced-motion on public-interactive routes
  const reducedOptIn = applyCapabilityOverrides(
    LIVING_FIELD_PRESETS.home,
    { finePointer: true, reducedMotion: true },
    'full',
  );
  assert.equal(reducedOptIn.pointerInteractive, true);
  assert.equal(reducedOptIn.opticalHoverEnabled, true);
  assert.equal(reducedOptIn.trailEnabled, true);
  assert.equal(reducedOptIn.rippleEnabled, true);
  assert.equal(reducedOptIn.parallaxEnabled, true);
  assert.equal(reducedOptIn.ambientMotion, true);
  assert.equal(reducedOptIn.reticleEnabled, true);

  // Member Quiet ALWAYS ignores 'full' opt-in
  const memberQuietOptIn = applyCapabilityOverrides(
    LIVING_FIELD_PRESETS['member-quiet'],
    { finePointer: true, reducedMotion: false },
    'full',
  );
  assert.equal(memberQuietOptIn.pointerInteractive, false);
  assert.equal(memberQuietOptIn.opticalHoverEnabled, false);
  assert.equal(memberQuietOptIn.reticleEnabled, false);
  assert.equal(memberQuietOptIn.ambientMotion, false);

  // Explicit 'quiet' turns off all effects including optical hover and reticle
  const quiet = applyCapabilityOverrides(
    LIVING_FIELD_PRESETS.home,
    { finePointer: true, reducedMotion: false },
    'quiet',
  );
  assert.equal(quiet.pointerInteractive, false);
  assert.equal(quiet.opticalHoverEnabled, false);
  assert.equal(quiet.trailEnabled, false);
  assert.equal(quiet.rippleEnabled, false);
  assert.equal(quiet.parallaxEnabled, false);
  assert.equal(quiet.ambientMotion, false);
  assert.equal(quiet.reticleEnabled, false);
  assert.equal(quiet.maxDisplacementPx, 0);

  const touch = applyCapabilityOverrides(LIVING_FIELD_PRESETS.home, {
    finePointer: false,
    reducedMotion: false,
  });
  assert.equal(touch.pointerInteractive, false);
  assert.equal(touch.opticalHoverEnabled, false);
  assert.equal(touch.trailEnabled, false);
  assert.equal(touch.parallaxEnabled, false);
  assert.equal(touch.reticleEnabled, false);
  assert.equal(touch.rippleEnabled, true);

  const lowPow = applyCapabilityOverrides(LIVING_FIELD_PRESETS.home, {
    finePointer: true,
    reducedMotion: false,
    lowPower: true,
  });
  assert.equal(lowPow.trailEnabled, false);
  assert.equal(lowPow.parallaxEnabled, false);
  assert.equal(lowPow.reticleEnabled, false);
  assert.ok(lowPow.maxDisplacementPx <= 2);
});

test('LivingFieldController attaches single listener set, coalesces rAF, illuminates only near pixels, and cleans up on Member Quiet transition', () => {
  const listeners: Record<string, Set<Function>> = {};
  const docListeners: Record<string, Set<Function>> = {};
  let nextRafId = 1;
  const queuedRafs = new Map<number, FrameRequestCallback>();

  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;

  (globalThis as Record<string, unknown>).window = {
    innerWidth: 1600,
    innerHeight: 1000,
    addEventListener(type: string, fn: Function) {
      listeners[type] = listeners[type] || new Set();
      listeners[type].add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      listeners[type]?.delete(fn);
    },
  };
  (globalThis as Record<string, unknown>).document = {
    visibilityState: 'visible',
    activeElement: null,
    addEventListener(type: string, fn: Function) {
      docListeners[type] = docListeners[type] || new Set();
      docListeners[type].add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      docListeners[type]?.delete(fn);
    },
  };
  (globalThis as Record<string, unknown>).requestAnimationFrame = (cb: FrameRequestCallback) => {
    const id = nextRafId++;
    queuedRafs.set(id, cb);
    return id;
  };
  (globalThis as Record<string, unknown>).cancelAnimationFrame = (id: number) => {
    queuedRafs.delete(id);
  };

  try {
    const ctrl = new LivingFieldController(LIVING_FIELD_PRESETS.home);
    const { host, nearPx, farPx, trailPool, ripplePool } = createFakeHost();
    const unregister = ctrl.registerHost(host);

    assert.equal(ctrl.getMetrics().listenersAttached, true);
    assert.equal(listeners.pointermove?.size, 1, 'Only one pointermove listener should attach');
    assert.equal(listeners.pointerdown?.size, 1, 'Only one pointerdown listener should attach');

    // Burst multiple pointermove events: must coalesce into AT MOST ONE queued rAF
    const moveFn = [...(listeners.pointermove || [])][0] as (e: Record<string, unknown>) => void;
    moveFn({ pointerType: 'mouse', clientX: 390, clientY: 190, target: { closest: () => null } });
    moveFn({ pointerType: 'mouse', clientX: 400, clientY: 198, target: { closest: () => null } });
    moveFn({ pointerType: 'mouse', clientX: 410, clientY: 205, target: { closest: () => null } });
    assert.equal(queuedRafs.size, 1, 'Pointer move bursts must coalesce to 1 rAF');

    // Execute one frame
    const [[rafId, rafCb]] = [...queuedRafs.entries()];
    queuedRafs.delete(rafId);
    rafCb(16);

    const nearOp = Number(nearPx.el.getAttribute('fill-opacity'));
    const farOp = Number(farPx.el.getAttribute('fill-opacity'));
    assert.ok(nearOp > nearPx.baseOpacity, 'Nearby pixel should brighten smoothly');
    assert.equal(farOp, farPx.baseOpacity, 'Distant pixel must stay unaffected');
    assert.ok(trailPool.filter((t) => t.active).length <= 12, 'Trail pool stays bounded');

    // Ripple check: interactive button target must NOT activate ripple
    const downFn = [...(listeners.pointerdown || [])][0] as (e: Record<string, unknown>) => void;
    downFn({ clientX: 500, clientY: 300, target: { closest: () => ({ tagName: 'BUTTON' }) } });
    assert.equal(ripplePool.some((r) => r.active), false, 'Button clicks must never trigger background ripple');

    // Safe background click MUST activate ripple
    downFn({ clientX: 500, clientY: 300, target: { closest: () => null } });
    assert.equal(ripplePool.some((r) => r.active), true, 'Empty background click must trigger ripple');

    // Transition to Member Quiet: cancels rAF, removes listeners, resets pixels & trails
    ctrl.setPreset(LIVING_FIELD_PRESETS['member-quiet']);
    assert.equal(ctrl.getMetrics().listenersAttached, false);
    assert.equal(listeners.pointermove?.size ?? 0, 0);
    assert.equal(queuedRafs.size, 0);
    assert.equal(Number(nearPx.el.getAttribute('fill-opacity')), nearPx.baseOpacity);
    assert.equal(nearPx.el.style.transform, '');
    assert.equal(ripplePool.some((r) => r.active), false);
    assert.equal(trailPool.some((t) => t.active), false);

    // Logout transition back to Public Interactive restores single listener set cleanly
    ctrl.setPreset(LIVING_FIELD_PRESETS.home);
    assert.equal(ctrl.getMetrics().listenersAttached, true);
    assert.equal(listeners.pointermove?.size, 1);

    unregister();
    assert.equal(ctrl.getMetrics().listenersAttached, false);
  } finally {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCancelRaf;
  }
});

test('App chrome mounts ONE LivingFieldProvider and preserves quiet member pages and legal calm', () => {
  const chromeSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/SiteChromeGuard.tsx'), 'utf8');
  assert.match(chromeSrc, /<LivingFieldProvider>/);

  const legalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/public/LegalDocumentLayout.tsx'),
    'utf8',
  );
  assert.match(legalSrc, /<PixelSignalField/);

  const discoverSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/(app)/discover/page.tsx'), 'utf8');
  const likesSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/(app)/likes/page.tsx'), 'utf8');
  assert.match(discoverSrc, /variant="member"[\s\S]*motion="static"/);
  assert.match(likesSrc, /variant="member"[\s\S]*motion="static"/);
});
