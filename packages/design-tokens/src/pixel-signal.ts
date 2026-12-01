/**
 * SayMyName — THE INTERVAL: PIXEL SIGNAL
 * Phase 1 Visual Foundations (Additive / Namespace: `--smn-ps-*`)
 *
 * Strictly preserves Mineral Night (`mineralNightColors`, `--smn-*`) while
 * establishing reusable tokens for future-phase Pixel Signal rollouts.
 */

export const pixelSignalPalette = {
  // Primary Canvas & Surfaces
  void: '#070B16',
  night: '#0A1430',
  coal: '#0D172A',
  iron: '#14213A',
  slate: '#1B2C49',
  elevated: '#223659',

  // Typography Neutrals
  chalk: '#F1F5FB',
  white: '#FFFFFF',
  silver: '#B6C3D6',
  ash: '#8797B0',
  ashElevated: '#98A7C0',

  // Hairline Borders & Accessible Control Boundaries
  edge: '#2B4266',
  edgeDefault: '#48699B',
  edgeControl: '#6489C4',
  focusRing: '#5CB8FF',

  // Signal Accents (Brand vs Accessible Interactive Separation)
  signalBlue: '#1677F2',
  interactiveBlue: '#1263CC',
  interactiveBlueHover: '#0F56B5',
  interactiveBlueActive: '#0D4A9E',
  accentBlueText: '#6BB5FF',
  signalCyan: '#35C8F4',
  signalCyanSoft: '#58D3F7',
  signalRose: '#EB37A8',
  signalRoseText: '#FF7CC9',
  signalRoseSurface: '#B81F80',
  bridgeOrchid: '#835BE7',
  bridgeOrchidText: '#B296FF',

  // Functional & Verification States
  success: '#77C5A1',
  successSubtle: '#132B24',
  warning: '#E6BC69',
  warningSubtle: '#2E2412',
  danger: '#F07878',
  dangerSubtle: '#34161D',
} as const;

export const pixelSignalColors = {
  bg: {
    canvas: pixelSignalPalette.void,
    night: pixelSignalPalette.night,
    scrim: 'rgba(7, 11, 22, 0.84)',
    navGlass: 'rgba(10, 20, 48, 0.88)',
  },
  surface: {
    base: pixelSignalPalette.coal,
    card: pixelSignalPalette.iron,
    hover: pixelSignalPalette.slate,
    elevated: pixelSignalPalette.elevated,
    input: pixelSignalPalette.coal,
    inputFocus: '#101C34',
    overlay: 'rgba(13, 23, 42, 0.94)',
  },
  text: {
    primary: pixelSignalPalette.chalk,
    strong: pixelSignalPalette.white,
    secondary: pixelSignalPalette.silver,
    muted: pixelSignalPalette.ash,
    mutedElevated: pixelSignalPalette.ashElevated,
    accent: pixelSignalPalette.accentBlueText,
    cyan: pixelSignalPalette.signalCyan,
    rose: pixelSignalPalette.signalRoseText,
    orchid: pixelSignalPalette.bridgeOrchidText,
    onPrimary: pixelSignalPalette.white,
    onCyan: pixelSignalPalette.void,
  },
  border: {
    subtle: pixelSignalPalette.edge,
    default: pixelSignalPalette.edgeDefault,
    control: pixelSignalPalette.edgeControl,
    focus: pixelSignalPalette.focusRing,
    activeBlue: pixelSignalPalette.signalBlue,
    activeCyan: pixelSignalPalette.signalCyan,
    activeRose: pixelSignalPalette.signalRose,
  },
  brand: {
    blue: pixelSignalPalette.signalBlue,
    cyan: pixelSignalPalette.signalCyan,
    rose: pixelSignalPalette.signalRose,
    orchid: pixelSignalPalette.bridgeOrchid,
  },
  interactive: {
    primaryBg: pixelSignalPalette.interactiveBlue,
    primaryHover: pixelSignalPalette.interactiveBlueHover,
    primaryActive: pixelSignalPalette.interactiveBlueActive,
    primaryText: pixelSignalPalette.white,
    secondaryBg: pixelSignalPalette.iron,
    secondaryHover: pixelSignalPalette.slate,
    secondaryText: pixelSignalPalette.chalk,
    cyanBg: pixelSignalPalette.signalCyan,
    cyanHover: pixelSignalPalette.signalCyanSoft,
    cyanText: pixelSignalPalette.void,
    link: pixelSignalPalette.accentBlueText,
  },
  status: {
    success: pixelSignalPalette.success,
    successSubtle: pixelSignalPalette.successSubtle,
    warning: pixelSignalPalette.warning,
    warningSubtle: pixelSignalPalette.warningSubtle,
    danger: pixelSignalPalette.danger,
    dangerSubtle: pixelSignalPalette.dangerSubtle,
    verifiedBg: pixelSignalPalette.successSubtle,
    verifiedText: pixelSignalPalette.success,
  },
  glow: {
    blueSoft: '0 0 24px rgba(22, 119, 242, 0.24)',
    blueBorder: '0 0 0 1px rgba(92, 184, 255, 0.35), 0 8px 28px rgba(22, 119, 242, 0.18)',
    cyanSoft: '0 0 20px rgba(53, 200, 244, 0.22)',
    roseSoft: '0 0 20px rgba(235, 55, 168, 0.22)',
    focusHalo: '0 0 0 3px rgba(92, 184, 255, 0.32)',
  },
} as const;

export interface PixelSignalTypeToken {
  desktopPx: number;
  mobilePx: number;
  clamp: string;
  lineHeight: number;
  fontWeight: number;
  letterSpacing: string;
  fontFamily: 'display' | 'ui' | 'mono';
}

export const pixelSignalTypography = {
  families: {
    display: ['var(--font-instrument-sans)', 'Instrument Sans', 'system-ui', 'sans-serif'],
    ui: ['var(--font-instrument-sans)', 'Instrument Sans', 'system-ui', 'sans-serif'],
    mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
  },
  scale: {
    heroDisplay: {
      desktopPx: 64,
      mobilePx: 38,
      clamp: 'clamp(2.375rem, 1.5rem + 3.2vw, 4.25rem)', // 38px -> 68px (spec 60-72px desktop)
      lineHeight: 1.04,
      fontWeight: 700,
      letterSpacing: '-0.03em',
      fontFamily: 'display',
    },
    pageTitle: {
      desktopPx: 44,
      mobilePx: 30,
      clamp: 'clamp(1.875rem, 1.45rem + 1.6vw, 2.75rem)', // 30px -> 44px (spec 40-48px desktop)
      lineHeight: 1.1,
      fontWeight: 700,
      letterSpacing: '-0.025em',
      fontFamily: 'display',
    },
    sectionHeading: {
      desktopPx: 28,
      mobilePx: 22,
      clamp: 'clamp(1.375rem, 1.2rem + 0.7vw, 1.875rem)', // 22px -> 30px (spec 26-32px desktop)
      lineHeight: 1.2,
      fontWeight: 600,
      letterSpacing: '-0.02em',
      fontFamily: 'display',
    },
    profileName: {
      desktopPx: 24,
      mobilePx: 21,
      clamp: 'clamp(1.3125rem, 1.2rem + 0.45vw, 1.625rem)', // 21px -> 26px (spec 22-28px)
      lineHeight: 1.22,
      fontWeight: 600,
      letterSpacing: '-0.015em',
      fontFamily: 'display',
    },
    cardTitle: {
      desktopPx: 20,
      mobilePx: 18,
      clamp: 'clamp(1.125rem, 1.05rem + 0.25vw, 1.25rem)',
      lineHeight: 1.3,
      fontWeight: 600,
      letterSpacing: '-0.01em',
      fontFamily: 'ui',
    },
    body: {
      desktopPx: 16,
      mobilePx: 16,
      clamp: '1rem',
      lineHeight: 1.6,
      fontWeight: 400,
      letterSpacing: '0em',
      fontFamily: 'ui',
    },
    bodyLarge: {
      desktopPx: 18,
      mobilePx: 16,
      clamp: 'clamp(1rem, 0.96rem + 0.2vw, 1.125rem)',
      lineHeight: 1.6,
      fontWeight: 400,
      letterSpacing: '0em',
      fontFamily: 'ui',
    },
    secondary: {
      desktopPx: 14,
      mobilePx: 14,
      clamp: '0.875rem',
      lineHeight: 1.5,
      fontWeight: 400,
      letterSpacing: '0em',
      fontFamily: 'ui',
    },
    metadata: {
      desktopPx: 13,
      mobilePx: 12,
      clamp: '0.8125rem',
      lineHeight: 1.4,
      fontWeight: 500,
      letterSpacing: '0.01em',
      fontFamily: 'ui',
    },
    eyebrow: {
      desktopPx: 12,
      mobilePx: 11,
      clamp: '0.75rem',
      lineHeight: 1.3,
      fontWeight: 600,
      letterSpacing: '0.1em',
      fontFamily: 'mono',
    },
    cta: {
      desktopPx: 15,
      mobilePx: 15,
      clamp: '0.9375rem',
      lineHeight: 1.2,
      fontWeight: 600,
      letterSpacing: '0.005em',
      fontFamily: 'ui',
    },
  } satisfies Record<string, PixelSignalTypeToken>,
} as const;

export const pixelSignalLayout = {
  breakpoints: {
    mobile: 360,
    tablet: 768,
    desktop: 1280,
    wideDesktop: 1600,
  },
  containers: {
    wideMax: '1400px',
    shellMax: '1280px',
    readingMax: '760px',
    formMax: '460px',
    discoverDeckMax: '540px',
  },
  gutters: {
    mobile: '16px',
    tablet: '24px',
    desktop: '32px',
    wideDesktop: '48px',
  },
  rhythm: {
    sectionDesktop: '88px',
    sectionMobile: '56px',
    panelPadDesktop: '32px',
    panelPadMobile: '20px',
    cardGap: '20px',
    controlHeight: '48px',
    minTouchTarget: '44px',
  },
  safeArea: {
    bottomNavClearance: 'calc(76px + env(safe-area-inset-bottom, 0px))',
    topBarHeightDesktop: '68px',
    topBarHeightMobile: '60px',
  },
} as const;

export const pixelSignalGeometry = {
  radii: {
    pixel: '0px',
    pixelCrisp: '1px',
    controlTight: '6px',
    control: '8px',
    panelMin: '10px',
    panel: '12px',
    panelMax: '14px',
    media: '14px',
    mediaLarge: '16px',
    pill: '9999px',
  },
  borders: {
    hairline: '1px',
    focusOutline: '2px',
  },
} as const;

export const pixelSignalPixels = {
  modules: {
    macroPx: [24, 32, 48],
    mediumPx: [12, 16, 24],
    microPx: [6, 8, 12],
  },
  colorBudget: {
    darkNeutralMinRatio: 0.78,
    darkNeutralMaxRatio: 0.88,
    textMinRatio: 0.1,
    textMaxRatio: 0.18,
    blueCyanMinRatio: 0.02,
    blueCyanMaxRatio: 0.05,
    roseMaxRatio: 0.015,
  },
  bracketProportions: {
    strokeToSizeRatio: 0.125, // e.g. 4px stroke at 32px mark
    signalGapRatio: 0.1875,
    signalDotRatio: 0.125,
    minClearSpaceMultiplier: 0.5, // >= 0.5x mark width around lockups
  },
} as const;

export const pixelSignalMotion = {
  durations: {
    instant: 80,
    micro: 120,
    standard: 180,
    context: 260,
    signature: 340,
  },
  easings: {
    enter: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
    exit: 'cubic-bezier(0.4, 0, 1, 1)',
    standard: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
  },
  reducedMotionFallback: {
    durationMs: 0.01,
    allowAmbientPulse: false,
    allowTransformSweep: false,
  },
} as const;

export interface ContrastCheckSpec {
  id: string;
  description: string;
  fg: string;
  bg: string;
  requirement: 'normal-text' | 'large-text' | 'ui-component';
  minRatio: number;
}

/**
 * Exhaustive semantic foreground/background combinations verified in Phase 1
 * automated WCAG 2.2 AA contrast validation tests.
 */
export const pixelSignalContrastPairs: readonly ContrastCheckSpec[] = [
  // Primary text across all surface tiers
  {
    id: 'text-primary-on-void',
    description: 'Chalk primary text on Void canvas',
    fg: pixelSignalColors.text.primary,
    bg: pixelSignalPalette.void,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-primary-on-night',
    description: 'Chalk primary text on Night canvas',
    fg: pixelSignalColors.text.primary,
    bg: pixelSignalPalette.night,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-primary-on-coal',
    description: 'Chalk primary text on Coal surface',
    fg: pixelSignalColors.text.primary,
    bg: pixelSignalPalette.coal,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-primary-on-iron',
    description: 'Chalk primary text on Iron card surface',
    fg: pixelSignalColors.text.primary,
    bg: pixelSignalPalette.iron,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-primary-on-slate',
    description: 'Chalk primary text on Slate hover/active card surface',
    fg: pixelSignalColors.text.primary,
    bg: pixelSignalPalette.slate,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-primary-on-elevated',
    description: 'Chalk primary text on Elevated popover/modal surface',
    fg: pixelSignalColors.text.primary,
    bg: pixelSignalPalette.elevated,
    requirement: 'normal-text',
    minRatio: 4.5,
  },

  // Secondary text across all surface tiers
  {
    id: 'text-secondary-on-void',
    description: 'Silver secondary text on Void canvas',
    fg: pixelSignalColors.text.secondary,
    bg: pixelSignalPalette.void,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-secondary-on-coal',
    description: 'Silver secondary text on Coal surface',
    fg: pixelSignalColors.text.secondary,
    bg: pixelSignalPalette.coal,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-secondary-on-iron',
    description: 'Silver secondary text on Iron surface',
    fg: pixelSignalColors.text.secondary,
    bg: pixelSignalPalette.iron,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-secondary-on-slate',
    description: 'Silver secondary text on Slate surface',
    fg: pixelSignalColors.text.secondary,
    bg: pixelSignalPalette.slate,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-secondary-on-elevated',
    description: 'Silver secondary text on Elevated surface',
    fg: pixelSignalColors.text.secondary,
    bg: pixelSignalPalette.elevated,
    requirement: 'normal-text',
    minRatio: 4.5,
  },

  // Muted/metadata text across surface tiers
  {
    id: 'text-muted-on-void',
    description: 'Ash metadata text on Void canvas',
    fg: pixelSignalColors.text.muted,
    bg: pixelSignalPalette.void,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-muted-on-coal',
    description: 'Ash metadata text on Coal surface',
    fg: pixelSignalColors.text.muted,
    bg: pixelSignalPalette.coal,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-muted-on-iron',
    description: 'Ash metadata text on Iron surface',
    fg: pixelSignalColors.text.muted,
    bg: pixelSignalPalette.iron,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-muted-on-slate',
    description: 'Ash metadata text on Slate surface',
    fg: pixelSignalColors.text.muted,
    bg: pixelSignalPalette.slate,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'text-muted-elevated-on-elevated',
    description: 'Ash-Elevated metadata text on Elevated surface',
    fg: pixelSignalColors.text.mutedElevated,
    bg: pixelSignalPalette.elevated,
    requirement: 'normal-text',
    minRatio: 4.5,
  },

  // Primary CTA button pairs (accessible cobalt fill vs crisp white / chalk)
  {
    id: 'cta-primary-text-default',
    description: 'Primary CTA text on interactive cobalt fill',
    fg: pixelSignalColors.interactive.primaryText,
    bg: pixelSignalColors.interactive.primaryBg,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'cta-primary-text-hover',
    description: 'Primary CTA text on hover cobalt fill',
    fg: pixelSignalColors.interactive.primaryText,
    bg: pixelSignalColors.interactive.primaryHover,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'cta-primary-text-active',
    description: 'Primary CTA text on pressed cobalt fill',
    fg: pixelSignalColors.interactive.primaryText,
    bg: pixelSignalColors.interactive.primaryActive,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'cta-primary-chalk-safe',
    description: 'Chalk text fallback on interactive cobalt fill',
    fg: pixelSignalPalette.chalk,
    bg: pixelSignalColors.interactive.primaryBg,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'cta-cyan-text',
    description: 'Dark Void text on Ice Cyan CTA/highlight pill',
    fg: pixelSignalColors.interactive.cyanText,
    bg: pixelSignalColors.interactive.cyanBg,
    requirement: 'normal-text',
    minRatio: 4.5,
  },

  // Inline Accent & Link Text
  {
    id: 'link-accent-on-void',
    description: 'Accessible blue link text on Void',
    fg: pixelSignalColors.text.accent,
    bg: pixelSignalPalette.void,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'link-accent-on-coal',
    description: 'Accessible blue link text on Coal',
    fg: pixelSignalColors.text.accent,
    bg: pixelSignalPalette.coal,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'link-accent-on-iron',
    description: 'Accessible blue link text on Iron',
    fg: pixelSignalColors.text.accent,
    bg: pixelSignalPalette.iron,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'link-accent-on-slate',
    description: 'Accessible blue link text on Slate',
    fg: pixelSignalColors.text.accent,
    bg: pixelSignalPalette.slate,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'cyan-text-on-iron',
    description: 'Ice Cyan small label/eyebrow on Iron',
    fg: pixelSignalColors.text.cyan,
    bg: pixelSignalPalette.iron,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'rose-text-on-iron',
    description: 'Accessible Rose label text on Iron',
    fg: pixelSignalColors.text.rose,
    bg: pixelSignalPalette.iron,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'orchid-text-on-iron',
    description: 'Accessible Orchid label text on Iron',
    fg: pixelSignalColors.text.orchid,
    bg: pixelSignalPalette.iron,
    requirement: 'normal-text',
    minRatio: 4.5,
  },

  // Functional Status & Verification Pairs
  {
    id: 'status-success-on-subtle',
    description: 'Success text on Success subtle badge background',
    fg: pixelSignalColors.status.success,
    bg: pixelSignalColors.status.successSubtle,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'status-warning-on-subtle',
    description: 'Warning text on Warning subtle badge background',
    fg: pixelSignalColors.status.warning,
    bg: pixelSignalColors.status.warningSubtle,
    requirement: 'normal-text',
    minRatio: 4.5,
  },
  {
    id: 'status-danger-on-subtle',
    description: 'Danger text on Danger subtle badge background',
    fg: pixelSignalColors.status.danger,
    bg: pixelSignalColors.status.dangerSubtle,
    requirement: 'normal-text',
    minRatio: 4.5,
  },

  // WCAG 1.4.11 Non-text UI Boundaries & Focus Indicators (>= 3.0:1)
  {
    id: 'ui-control-border-on-coal',
    description: 'Form control boundary on Coal input surface',
    fg: pixelSignalColors.border.control,
    bg: pixelSignalPalette.coal,
    requirement: 'ui-component',
    minRatio: 3.0,
  },
  {
    id: 'ui-control-border-on-iron',
    description: 'Form control boundary on Iron card surface',
    fg: pixelSignalColors.border.control,
    bg: pixelSignalPalette.iron,
    requirement: 'ui-component',
    minRatio: 3.0,
  },
  {
    id: 'ui-control-border-on-slate',
    description: 'Form control boundary on Slate surface',
    fg: pixelSignalColors.border.control,
    bg: pixelSignalPalette.slate,
    requirement: 'ui-component',
    minRatio: 3.0,
  },
  {
    id: 'ui-focus-ring-on-coal',
    description: 'Keyboard focus ring on Coal surface',
    fg: pixelSignalColors.border.focus,
    bg: pixelSignalPalette.coal,
    requirement: 'ui-component',
    minRatio: 3.0,
  },
  {
    id: 'ui-focus-ring-on-slate',
    description: 'Keyboard focus ring on Slate surface',
    fg: pixelSignalColors.border.focus,
    bg: pixelSignalPalette.slate,
    requirement: 'ui-component',
    minRatio: 3.0,
  },
  {
    id: 'ui-brand-blue-pixel-on-slate',
    description: 'Brand Electric Blue pixel/icon on Slate surface (>=3:1 UI/large)',
    fg: pixelSignalColors.brand.blue,
    bg: pixelSignalPalette.slate,
    requirement: 'ui-component',
    minRatio: 3.0,
  },
  {
    id: 'ui-brand-rose-pixel-on-elevated',
    description: 'Brand Signal Rose pixel/badge icon on Elevated surface (>=3:1 UI)',
    fg: pixelSignalColors.brand.rose,
    bg: pixelSignalPalette.elevated,
    requirement: 'ui-component',
    minRatio: 3.0,
  },
] as const;
