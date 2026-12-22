import { memberSurfaceTokens } from '@saymyname/design-tokens';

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

export const radius = {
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
