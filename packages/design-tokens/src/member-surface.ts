/**
 * SayMyName Member Workspace Semantic Tokens (Soft, Minimal, Quiet)
 * Used across all authenticated member routes (/discover, /likes, /matches, /chats, /profile).
 * Additive — preserves public/auth Pixel Signal tokens untouched.
 */
export const memberSurfaceTokens = {
  canvas: '#0B0D10',
  surface: '#12151B',
  surfaceElevated: '#181C24',
  surfaceInput: '#0E1116',
  borderSubtle: 'rgba(255, 255, 255, 0.07)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  textPrimary: '#F0F1EE',
  textSecondary: '#A6B0BC',
  textMuted: '#6F7A87',
  accentPrimary: '#2F7CF6',
  accentPrimaryHover: '#438AF8',
  accentRose: '#E87A9F',
  semanticSuccess: '#6DBE98',
  semanticWarning: '#DFB360',
  semanticDanger: '#E87171',
  radiusSm: '8px',
  radiusMd: '12px',
  radiusLg: '16px',
  easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const;
