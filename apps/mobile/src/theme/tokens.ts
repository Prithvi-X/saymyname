import {
  memberSurfaceTokens,
  pixelSignalColors,
  pixelSignalMotion,
  pixelSignalPalette,
} from '@saymyname/design-tokens';

/**
 * Unified dark-mode tokens mirroring the approved web Member Workspace.
 * Source of truth lives in @saymyname/design-tokens (memberSurfaceTokens).
 */
export const colors = {
  canvas: memberSurfaceTokens.canvas,
  surface: memberSurfaceTokens.surface,
  surfaceElevated: memberSurfaceTokens.surfaceElevated,
  surfaceInput: memberSurfaceTokens.surfaceInput,
  borderSubtle: memberSurfaceTokens.borderSubtle,
  borderStrong: memberSurfaceTokens.borderStrong,
  textPrimary: memberSurfaceTokens.textPrimary,
  textSecondary: memberSurfaceTokens.textSecondary,
  textMuted: memberSurfaceTokens.textMuted,
  accentPrimary: memberSurfaceTokens.accentPrimary,
  accentPrimaryHover: memberSurfaceTokens.accentPrimaryHover,
  accentRose: memberSurfaceTokens.accentRose,
  success: memberSurfaceTokens.semanticSuccess,
  warning: memberSurfaceTokens.semanticWarning,
  danger: memberSurfaceTokens.semanticDanger,
  backdrop: 'rgba(0, 0, 0, 0.72)',
  overlayChip: 'rgba(11, 13, 16, 0.72)',
  white: '#FFFFFF',
} as const;

/**
 * Pixel Signal brand & surface tokens mapped from @saymyname/design-tokens.
 */
export const signalColors = {
  void: pixelSignalColors.bg.canvas,
  night: pixelSignalColors.bg.night,
  coal: pixelSignalColors.surface.base,
  iron: pixelSignalColors.surface.card,
  slate: pixelSignalColors.surface.hover,
  elevated: pixelSignalColors.surface.elevated,
  chalk: pixelSignalColors.text.primary,
  white: pixelSignalColors.text.strong,
  silver: pixelSignalColors.text.secondary,
  ash: pixelSignalColors.text.muted,
  ashElevated: pixelSignalColors.text.mutedElevated,
  edge: pixelSignalColors.border.subtle,
  edgeDefault: pixelSignalColors.border.default,
  edgeControl: pixelSignalColors.border.control,
  focusRing: pixelSignalColors.border.focus,
  signalBlue: pixelSignalColors.brand.blue,
  interactiveBlue: pixelSignalColors.interactive.primaryBg,
  interactiveBlueHover: pixelSignalColors.interactive.primaryHover,
  interactiveBlueActive: pixelSignalColors.interactive.primaryActive,
  accentBlueText: pixelSignalColors.text.accent,
  signalCyan: pixelSignalColors.brand.cyan,
  signalCyanSoft: pixelSignalColors.interactive.cyanHover,
  signalRose: pixelSignalColors.brand.rose,
  signalRoseText: pixelSignalColors.text.rose,
  signalRoseSurface: pixelSignalPalette.signalRoseSurface,
  bridgeOrchid: pixelSignalColors.brand.orchid,
  success: pixelSignalColors.status.success,
  successSubtle: pixelSignalColors.status.successSubtle,
  warning: pixelSignalColors.status.warning,
  warningSubtle: pixelSignalColors.status.warningSubtle,
  danger: pixelSignalColors.status.danger,
  dangerSubtle: pixelSignalColors.status.dangerSubtle,
} as const;

export const chatColors = {
  bubbleMineBg: '#16325C',
  bubbleMineBorder: '#2B4F8A',
  bubbleTheirsBg: memberSurfaceTokens.surfaceElevated,
  bubbleTheirsBorder: memberSurfaceTokens.borderSubtle,
} as const;

export const fonts = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semiBold: 'InstrumentSans_600SemiBold',
  bold: 'InstrumentSans_700Bold',
} as const;

export const fontStyle = {
  regular: { fontFamily: fonts.regular },
  medium: { fontFamily: fonts.medium },
  semiBold: { fontFamily: fonts.semiBold },
  bold: { fontFamily: fonts.bold },
} as const;

export const motion = {
  instant: pixelSignalMotion.durations.instant,
  micro: pixelSignalMotion.durations.micro,
  standard: pixelSignalMotion.durations.standard,
  context: pixelSignalMotion.durations.context,
  signature: pixelSignalMotion.durations.signature,
} as const;

export const radius = {
  tight: 4,
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
} as const;

export const typography = {
  sizeXs: 12,
  sizeSm: 14,
  sizeBase: 16,
  sizeLg: 18,
  sizeXl: 22,
  size2xl: 26,
  lineHeightSm: 20,
  lineHeightBase: 24,
  lineHeightXl: 28,
  lineHeight2xl: 34,
} as const;
