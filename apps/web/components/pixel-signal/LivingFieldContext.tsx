'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  applyCapabilityOverrides,
  LIVING_FIELD_PREF_STORAGE_KEY,
  LIVING_FIELD_PRESETS,
  parseLivingFieldUserPref,
  resolveLivingFieldPreset,
  type DeviceCapabilityState,
  type LivingFieldPreset,
  type LivingFieldUserPref,
} from '../../lib/living-field-config';
import { PixelCursorReticle } from './PixelCursorReticle';
import {
  LivingFieldController,
  type LivingFieldHost,
  type LivingFieldMetrics,
  type PixelNodeRecord,
  type RippleGroupRecord,
  type TrailNodeRecord,
} from '../../lib/living-field-controller';
import { useAuth } from '../../lib/auth-context';

export interface LivingFieldContextValue {
  preset: LivingFieldPreset;
  capabilities: DeviceCapabilityState;
  userPref: LivingFieldUserPref;
  setUserPref: (pref: LivingFieldUserPref) => void;
  getMetrics: () => LivingFieldMetrics | null;
}

const LivingFieldContext = createContext<LivingFieldContextValue | null>(null);

export function useLivingField(): LivingFieldContextValue | null {
  return useContext(LivingFieldContext);
}

function detectCapabilities(): DeviceCapabilityState {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return { finePointer: false, reducedMotion: false, lowPower: false };
  }
  // Support Windows touchscreen laptops & hybrid devices where primary pointer may report coarse while a mouse/trackpad is present
  const finePointer =
    window.matchMedia('(any-pointer: fine)').matches ||
    window.matchMedia('(pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cores =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 4;
  const mem =
    typeof navigator !== 'undefined' &&
    typeof (navigator as { deviceMemory?: number }).deviceMemory === 'number'
      ? (navigator as { deviceMemory?: number }).deviceMemory!
      : 4;
  return {
    finePointer,
    reducedMotion,
    lowPower: cores <= 2 || mem <= 2,
  };
}

function collectHostFromContainer(
  id: string,
  containerEl: HTMLElement,
  mode: 'desktop' | 'mobile',
): LivingFieldHost | null {
  const svgSelector =
    mode === 'desktop' ? 'svg[data-ps-canvas="desktop"]' : 'svg[data-ps-canvas="mobile"]';
  const svgEl = containerEl.querySelector<SVGSVGElement>(svgSelector);
  if (!svgEl) return null;

  const bgGradientEl = containerEl.querySelector<HTMLElement>('[data-ps-bg-gradient="true"]');
  const cursorGlowEl = svgEl.querySelector<SVGCircleElement>('circle[data-ps-cursor-glow]');
  const mainLayerEl = svgEl.querySelector<SVGGElement>(
    mode === 'desktop' ? 'g[data-layer="desktop-pixel-lattice"]' : 'g[data-layer="mobile-pixel-lattice"]',
  );
  const foreLayerEl = svgEl.querySelector<SVGGElement>(
    mode === 'desktop'
      ? 'g[data-layer="desktop-foreground-lattice"]'
      : 'g[data-layer="mobile-foreground-lattice"]',
  );

  const pixels: PixelNodeRecord[] = [];
  svgEl.querySelectorAll<SVGRectElement>('rect[data-ps-cell]').forEach((el) => {
    const x = Number.parseFloat(el.getAttribute('x') || '0');
    const y = Number.parseFloat(el.getAttribute('y') || '0');
    const size = Number.parseFloat(el.getAttribute('width') || '20');
    const baseOpacity = Number.parseFloat(el.getAttribute('data-ps-base-op') || '0.4');
    const baseFill = el.getAttribute('data-ps-base-fill') || el.getAttribute('fill') || '#1677F2';
    const baseStrokeOpacity = Number.parseFloat(el.getAttribute('data-ps-base-stroke') || '0');
    const isPink = el.getAttribute('data-ps-pink') === '1';
    const isForeground = el.getAttribute('data-ps-fore') === '1';
    pixels.push({ el, x, y, size, baseOpacity, baseFill, baseStrokeOpacity, isPink, isForeground });
  });

  const trailPool: TrailNodeRecord[] = [];
  svgEl.querySelectorAll<SVGRectElement>('rect[data-ps-trail]').forEach((el, idx) => {
    const size = Number.parseFloat(el.getAttribute('width') || '10');
    trailPool.push({
      el,
      active: false,
      x: 0,
      y: 0,
      size,
      createdAt: 0,
      fill: idx % 3 === 0 ? '#35C8F4' : '#1677F2',
    });
  });

  const ripplePool: RippleGroupRecord[] = [];
  svgEl.querySelectorAll<SVGGElement>('g[data-ps-ripple-ring]').forEach((groupEl) => {
    const rects = Array.from(groupEl.querySelectorAll<SVGRectElement>('rect'));
    ripplePool.push({ groupEl, rects, active: false, x: 0, y: 0, startedAt: 0 });
  });

  return {
    id,
    containerEl,
    svgEl,
    viewBoxW: mode === 'desktop' ? 1600 : 430,
    viewBoxH: mode === 'desktop' ? 1000 : 880,
    bgGradientEl,
    cursorGlowEl,
    mainLayerEl,
    foreLayerEl,
    pixels,
    trailPool,
    ripplePool,
    cachedRect: svgEl.getBoundingClientRect(),
  };
}

export interface LivingFieldProviderProps {
  isErrorBoundary?: boolean;
  children: React.ReactNode;
}

/**
 * Global Pixel Signal: Living Field Provider
 *
 * Mounts once at the application shell level (`SiteChromeGuard`), maintains ONE singleton
 * `LivingFieldController`, discovers active interactive Server-Component `PixelSignalField`
 * canvases on public/auth routes without forcing `'use client'` onto PixelSignalField, and
 * enforces strict Member Quiet teardown across authenticated member workspaces.
 */
export const LivingFieldProvider: React.FC<LivingFieldProviderProps> = ({
  isErrorBoundary = false,
  children,
}) => {
  const pathname = usePathname() || '/';
  const { authState, lifecycleState } = useAuth();
  const isActiveMemberSession =
    lifecycleState === 'ACTIVE_MEMBER' || authState === 'VERIFIED_MEMBER';

  const [capabilities, setCapabilities] = useState<DeviceCapabilityState>({
    finePointer: false,
    reducedMotion: false,
    lowPower: false,
  });
  const [userPref, setUserPrefState] = useState<LivingFieldUserPref>('auto');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LIVING_FIELD_PREF_STORAGE_KEY);
      if (saved) {
        setUserPrefState(parseLivingFieldUserPref(saved));
      }
    } catch {
      // Ignore storage access errors in private/restricted browsers
    }
  }, []);

  const setUserPref = React.useCallback((nextPref: LivingFieldUserPref) => {
    setUserPrefState(nextPref);
    try {
      window.localStorage.setItem(LIVING_FIELD_PREF_STORAGE_KEY, nextPref);
    } catch {
      // Ignore storage access errors in private/restricted browsers
    }
  }, []);

  useEffect(() => {
    setCapabilities(detectCapabilities());
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const pointerMq = window.matchMedia('(pointer: fine)');
    const anyPointerMq = window.matchMedia('(any-pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setCapabilities(detectCapabilities());

    pointerMq.addEventListener('change', onChange);
    anyPointerMq.addEventListener('change', onChange);
    motionMq.addEventListener('change', onChange);
    return () => {
      pointerMq.removeEventListener('change', onChange);
      anyPointerMq.removeEventListener('change', onChange);
      motionMq.removeEventListener('change', onChange);
    };
  }, []);

  const effectivePreset = useMemo(() => {
    const base = resolveLivingFieldPreset(pathname, {
      isErrorBoundary,
      isActiveMemberSession,
    });
    return applyCapabilityOverrides(base, capabilities, userPref);
  }, [pathname, isErrorBoundary, isActiveMemberSession, capabilities, userPref]);

  const controllerRef = useRef<LivingFieldController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new LivingFieldController(
      LIVING_FIELD_PRESETS['error-static'],
      Boolean(capabilities.lowPower),
    );
  }

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.setPreset(effectivePreset, Boolean(capabilities.lowPower));
  }, [effectivePreset, capabilities.lowPower]);

  // Discover and bind eligible decorative PixelSignalField containers cleanly via MutationObserver
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl || typeof document === 'undefined') return;

    const shouldBind =
      effectivePreset.mode !== 'member-quiet' &&
      effectivePreset.mode !== 'static' &&
      (effectivePreset.pointerInteractive ||
        Boolean(effectivePreset.opticalHoverEnabled) ||
        effectivePreset.rippleEnabled);

    const activeUnregisters: Array<() => void> = [];
    const syncHosts = () => {
      while (activeUnregisters.length > 0) {
        activeUnregisters.pop()?.();
      }
      if (!shouldBind) return;
      // Never activate inside an error boundary or not-found DOM experience
      if (
        document.querySelector('[aria-labelledby="error-boundary-heading"]') ||
        document.querySelector('[aria-labelledby="not-found-heading"]')
      ) {
        ctrl.setPreset(LIVING_FIELD_PRESETS['error-static'], Boolean(capabilities.lowPower));
        return;
      }

      const mode: 'desktop' | 'mobile' =
        typeof window !== 'undefined' && window.innerWidth >= 768 ? 'desktop' : 'mobile';
      const nodes = document.querySelectorAll<HTMLElement>(
        '[data-pixel-signal-field="true"][data-ps-interactive="1"]',
      );
      nodes.forEach((el, idx) => {
        const host = collectHostFromContainer(`field-${idx}-${mode}`, el, mode);
        if (host) {
          activeUnregisters.push(ctrl.registerHost(host));
        }
      });
    };

    syncHosts();

    const mainRoot = document.getElementById('main-content') || document.body;
    const observer = new MutationObserver(() => {
      syncHosts();
    });
    observer.observe(mainRoot, { childList: true, subtree: true });

    window.addEventListener('resize', syncHosts, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncHosts);
      while (activeUnregisters.length > 0) {
        activeUnregisters.pop()?.();
      }
    };
  }, [effectivePreset, capabilities.lowPower, pathname]);

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (typeof window !== 'undefined' && ctrl) {
      (window as unknown as { __SMN_LIVING_FIELD_METRICS__?: () => LivingFieldMetrics }).__SMN_LIVING_FIELD_METRICS__ =
        () => ctrl.getMetrics();
    }
    return () => {
      ctrl?.teardown();
      if (typeof window !== 'undefined') {
        delete (window as unknown as { __SMN_LIVING_FIELD_METRICS__?: () => LivingFieldMetrics })
          .__SMN_LIVING_FIELD_METRICS__;
      }
    };
  }, []);

  const contextValue = useMemo<LivingFieldContextValue>(
    () => ({
      preset: effectivePreset,
      capabilities,
      userPref,
      setUserPref,
      getMetrics: () => controllerRef.current?.getMetrics() ?? null,
    }),
    [effectivePreset, capabilities, userPref, setUserPref],
  );

  const reticleActive =
    Boolean(effectivePreset.reticleEnabled) &&
    effectivePreset.mode !== 'member-quiet' &&
    effectivePreset.mode !== 'static';

  return (
    <LivingFieldContext.Provider value={contextValue}>
      <div
        data-living-mode={effectivePreset.mode}
        data-living-preset={effectivePreset.id}
        data-living-ambient={effectivePreset.ambientMotion ? '1' : '0'}
        data-living-pref={userPref}
        className="contents"
      >
        {children}
        <PixelCursorReticle enabled={reticleActive} />
      </div>
    </LivingFieldContext.Provider>
  );
};
