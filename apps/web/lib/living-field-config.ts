import {
  classifyShellRoute,
  isDevPreviewRoute,
  isMemberWorkspaceRoute,
} from './shell-routes';

export type LivingFieldMode =
  | 'public-interactive'
  | 'auth-interactive'
  | 'member-quiet'
  | 'static';

export type LivingFieldIntensityLevel =
  | 'zero'
  | 'very-low'
  | 'low'
  | 'low-medium'
  | 'medium'
  | 'high';

export type LivingFieldPresetId =
  | 'home'
  | 'editorial'
  | 'support'
  | 'legal'
  | 'auth-login'
  | 'auth-flow'
  | 'member-quiet'
  | 'error-static';

export type LivingFieldUserPref = 'auto' | 'full' | 'quiet';

export const LIVING_FIELD_PREF_STORAGE_KEY = 'smn_living_field_pref';

export function parseLivingFieldUserPref(raw: string | null | undefined): LivingFieldUserPref {
  if (raw === 'full' || raw === 'quiet' || raw === 'auto') {
    return raw;
  }
  return 'auto';
}

export interface LivingFieldPreset {
  id: LivingFieldPresetId;
  mode: LivingFieldMode;
  intensity: LivingFieldIntensityLevel;
  pointerInteractive: boolean;
  /** Zero-motion optical light response (opacity/color glow only, no displacement/drift). */
  opticalHoverEnabled?: boolean;
  /** Enables the subtle hollow Pixel Signal cursor reticle on fine-pointer non-member routes. */
  reticleEnabled?: boolean;
  proximityRadius: number;
  maxIlluminationBoost: number;
  maxDisplacementPx: number;
  pinkResponseScale: number;
  trailEnabled: boolean;
  maxTrailPoints: number;
  trailDurationMs: number;
  rippleEnabled: boolean;
  rippleDurationMs: number;
  parallaxEnabled: boolean;
  parallaxLayers: readonly [number, number, number];
  ambientMotion: boolean;
  attenuateOnInteractiveHover: boolean;
  hoverAttenuationFactor: number;
}

export interface DeviceCapabilityState {
  finePointer: boolean;
  reducedMotion: boolean;
  lowPower?: boolean;
}

const KNOWN_PUBLIC_EDITORIAL = ['/eligibility', '/safety'] as const;
const KNOWN_PUBLIC_LEGAL = ['/privacy', '/terms'] as const;
const KNOWN_PUBLIC_SUPPORT = ['/support'] as const;
const KNOWN_AUTH_FLOW = ['/onboarding', '/forgot-password', '/reset-password', '/register'] as const;

function matchesPath(pathname: string, target: string): boolean {
  if (target === '/') return pathname === '/';
  return pathname === target || pathname.startsWith(`${target}/`);
}

export const LIVING_FIELD_PRESETS: Record<LivingFieldPresetId, LivingFieldPreset> = {
  home: {
    id: 'home',
    mode: 'public-interactive',
    intensity: 'high',
    pointerInteractive: true,
    proximityRadius: 240,
    maxIlluminationBoost: 0.62,
    maxDisplacementPx: 4,
    pinkResponseScale: 0.5,
    trailEnabled: true,
    maxTrailPoints: 12,
    trailDurationMs: 480,
    rippleEnabled: true,
    rippleDurationMs: 780,
    parallaxEnabled: true,
    parallaxLayers: [3, 6, 9],
    ambientMotion: true,
    attenuateOnInteractiveHover: false,
    hoverAttenuationFactor: 0.65,
  },
  editorial: {
    id: 'editorial',
    mode: 'public-interactive',
    intensity: 'low',
    pointerInteractive: true,
    proximityRadius: 195,
    maxIlluminationBoost: 0.4,
    maxDisplacementPx: 2.5,
    pinkResponseScale: 0.35,
    trailEnabled: true,
    maxTrailPoints: 8,
    trailDurationMs: 380,
    rippleEnabled: true,
    rippleDurationMs: 700,
    parallaxEnabled: true,
    parallaxLayers: [1.5, 3, 4.5],
    ambientMotion: true,
    attenuateOnInteractiveHover: false,
    hoverAttenuationFactor: 0.65,
  },
  support: {
    id: 'support',
    mode: 'public-interactive',
    intensity: 'low-medium',
    pointerInteractive: true,
    proximityRadius: 205,
    maxIlluminationBoost: 0.45,
    maxDisplacementPx: 3,
    pinkResponseScale: 0.4,
    trailEnabled: true,
    maxTrailPoints: 9,
    trailDurationMs: 410,
    rippleEnabled: true,
    rippleDurationMs: 720,
    parallaxEnabled: true,
    parallaxLayers: [2, 3.5, 5],
    ambientMotion: true,
    attenuateOnInteractiveHover: false,
    hoverAttenuationFactor: 0.65,
  },
  legal: {
    id: 'legal',
    mode: 'public-interactive',
    intensity: 'very-low',
    pointerInteractive: true,
    proximityRadius: 165,
    maxIlluminationBoost: 0.14,
    maxDisplacementPx: 0,
    pinkResponseScale: 0,
    trailEnabled: false,
    maxTrailPoints: 0,
    trailDurationMs: 0,
    rippleEnabled: false,
    rippleDurationMs: 0,
    parallaxEnabled: false,
    parallaxLayers: [0, 0, 0],
    ambientMotion: false,
    attenuateOnInteractiveHover: true,
    hoverAttenuationFactor: 0.5,
  },
  'auth-login': {
    id: 'auth-login',
    mode: 'auth-interactive',
    intensity: 'medium',
    pointerInteractive: true,
    proximityRadius: 225,
    maxIlluminationBoost: 0.56,
    maxDisplacementPx: 3.5,
    pinkResponseScale: 0.48,
    trailEnabled: true,
    maxTrailPoints: 10,
    trailDurationMs: 440,
    rippleEnabled: true,
    rippleDurationMs: 750,
    parallaxEnabled: true,
    parallaxLayers: [2.5, 5, 7.5],
    ambientMotion: true,
    attenuateOnInteractiveHover: true,
    hoverAttenuationFactor: 0.3,
  },
  'auth-flow': {
    id: 'auth-flow',
    mode: 'auth-interactive',
    intensity: 'medium',
    pointerInteractive: true,
    proximityRadius: 205,
    maxIlluminationBoost: 0.45,
    maxDisplacementPx: 2.8,
    pinkResponseScale: 0.35,
    trailEnabled: true,
    maxTrailPoints: 8,
    trailDurationMs: 380,
    rippleEnabled: true,
    rippleDurationMs: 700,
    parallaxEnabled: true,
    parallaxLayers: [1.5, 3, 4.5],
    ambientMotion: true,
    attenuateOnInteractiveHover: true,
    hoverAttenuationFactor: 0.25,
  },
  'member-quiet': {
    id: 'member-quiet',
    mode: 'member-quiet',
    intensity: 'zero',
    pointerInteractive: false,
    proximityRadius: 0,
    maxIlluminationBoost: 0,
    maxDisplacementPx: 0,
    pinkResponseScale: 0,
    trailEnabled: false,
    maxTrailPoints: 0,
    trailDurationMs: 0,
    rippleEnabled: false,
    rippleDurationMs: 0,
    parallaxEnabled: false,
    parallaxLayers: [0, 0, 0],
    ambientMotion: false,
    attenuateOnInteractiveHover: false,
    hoverAttenuationFactor: 0,
  },
  'error-static': {
    id: 'error-static',
    mode: 'static',
    intensity: 'zero',
    pointerInteractive: false,
    proximityRadius: 0,
    maxIlluminationBoost: 0,
    maxDisplacementPx: 0,
    pinkResponseScale: 0,
    trailEnabled: false,
    maxTrailPoints: 0,
    trailDurationMs: 0,
    rippleEnabled: false,
    rippleDurationMs: 0,
    parallaxEnabled: false,
    parallaxLayers: [0, 0, 0],
    ambientMotion: false,
    attenuateOnInteractiveHover: false,
    hoverAttenuationFactor: 0,
  },
};

export interface ResolvePresetOptions {
  isErrorBoundary?: boolean;
  isActiveMemberSession?: boolean;
}

/**
 * Deterministically maps an application pathname + error/session flags into one of
 * four Pixel Signal Living Field modes (`public-interactive`, `auth-interactive`,
 * `member-quiet`, or `static`).
 */
export function resolveLivingFieldPreset(
  pathname: string | null | undefined,
  options: ResolvePresetOptions = {},
): LivingFieldPreset {
  if (options.isErrorBoundary || !pathname || isDevPreviewRoute(pathname)) {
    return LIVING_FIELD_PRESETS['error-static'];
  }

  if (matchesPath(pathname, '/design-system')) {
    return LIVING_FIELD_PRESETS['error-static'];
  }

  if (isMemberWorkspaceRoute(pathname)) {
    return LIVING_FIELD_PRESETS['member-quiet'];
  }

  // Fallback check guarantees unrecognised/404 paths remain calm and static (Mode D)
  const routeKind = classifyShellRoute(pathname);

  if (routeKind === 'auth') {
    if (matchesPath(pathname, '/login')) {
      return LIVING_FIELD_PRESETS['auth-login'];
    }
    if (KNOWN_AUTH_FLOW.some((r) => matchesPath(pathname, r))) {
      return LIVING_FIELD_PRESETS['auth-flow'];
    }
    return LIVING_FIELD_PRESETS['auth-flow'];
  }

  if (pathname === '/') {
    return LIVING_FIELD_PRESETS.home;
  }
  if (KNOWN_PUBLIC_EDITORIAL.some((r) => matchesPath(pathname, r))) {
    return LIVING_FIELD_PRESETS.editorial;
  }
  if (KNOWN_PUBLIC_SUPPORT.some((r) => matchesPath(pathname, r))) {
    return LIVING_FIELD_PRESETS.support;
  }
  if (KNOWN_PUBLIC_LEGAL.some((r) => matchesPath(pathname, r))) {
    return LIVING_FIELD_PRESETS.legal;
  }

  // Unmatched routes render Next.js NotFound (Mode D) — stay static without forcing interaction
  return LIVING_FIELD_PRESETS['error-static'];
}

/**
 * Applies device capability, reduced-motion, and explicit local user preference
 * overrides without mutating base preset records.
 *
 * - `member-quiet` and `static` routes ALWAYS remain fully silent regardless of preference.
 * - `userPref === 'quiet'` disables all optical, motion, trail, ripple, and reticle effects.
 * - `userPref === 'auto'` with OS `prefers-reduced-motion: reduce` disables ALL vestibular
 *   motion (drift, displacement, trails, ripples, parallax, reticle) while preserving calm
 *   zero-motion optical illumination (`opticalHoverEnabled: true`) for fine-pointer devices.
 * - `userPref === 'full'` explicitly opts into full Living Field effects on eligible routes.
 */
export function applyCapabilityOverrides(
  preset: LivingFieldPreset,
  capabilities: DeviceCapabilityState,
  userPref: LivingFieldUserPref = 'auto',
): LivingFieldPreset {
  if (preset.mode === 'member-quiet' || preset.mode === 'static' || userPref === 'quiet') {
    return {
      ...preset,
      pointerInteractive: false,
      opticalHoverEnabled: false,
      reticleEnabled: false,
      maxDisplacementPx: 0,
      maxIlluminationBoost: 0,
      trailEnabled: false,
      maxTrailPoints: 0,
      rippleEnabled: false,
      parallaxEnabled: false,
      parallaxLayers: [0, 0, 0],
      ambientMotion: false,
    };
  }

  if (userPref === 'full') {
    if (!capabilities.finePointer) {
      return {
        ...preset,
        pointerInteractive: false,
        opticalHoverEnabled: false,
        reticleEnabled: false,
        maxDisplacementPx: 0,
        maxIlluminationBoost: 0,
        trailEnabled: false,
        maxTrailPoints: 0,
        parallaxEnabled: false,
        parallaxLayers: [0, 0, 0],
      };
    }
    return {
      ...preset,
      opticalHoverEnabled: true,
      reticleEnabled: preset.id !== 'legal',
    };
  }

  if (capabilities.reducedMotion) {
    const allowOptical = capabilities.finePointer;
    return {
      ...preset,
      pointerInteractive: false,
      opticalHoverEnabled: allowOptical,
      reticleEnabled: false,
      maxDisplacementPx: 0,
      maxIlluminationBoost: allowOptical ? Math.min(0.28, preset.maxIlluminationBoost) : 0,
      trailEnabled: false,
      maxTrailPoints: 0,
      rippleEnabled: false,
      parallaxEnabled: false,
      parallaxLayers: [0, 0, 0],
      ambientMotion: false,
    };
  }

  if (!capabilities.finePointer) {
    // Touch/coarse-pointer devices: static pixel art, zero mouse trails/parallax/hover tracking;
    // optionally allow lightweight empty-area tap ripple where supported by the route preset.
    return {
      ...preset,
      pointerInteractive: false,
      opticalHoverEnabled: false,
      reticleEnabled: false,
      maxDisplacementPx: 0,
      maxIlluminationBoost: 0,
      trailEnabled: false,
      maxTrailPoints: 0,
      parallaxEnabled: false,
      parallaxLayers: [0, 0, 0],
    };
  }

  if (capabilities.lowPower) {
    return {
      ...preset,
      opticalHoverEnabled: true,
      reticleEnabled: false,
      trailEnabled: false,
      maxTrailPoints: 0,
      parallaxEnabled: false,
      parallaxLayers: [0, 0, 0],
      maxDisplacementPx: Math.min(2, preset.maxDisplacementPx),
    };
  }

  return {
    ...preset,
    opticalHoverEnabled: true,
    reticleEnabled: preset.id !== 'legal',
  };
}
