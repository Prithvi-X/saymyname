import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/design-tokens/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        void: '#0B0D10',
        stage: '#0B0D10',
        coal: '#12161B',
        iron: '#1A2027',
        slate: '#252D37',
        edge: '#343D48',
        chalk: '#F0F1EE',
        silver: '#B6BDC4',
        ash: '#8B949E',
        iris: {
          DEFAULT: '#8580C4',
          hover: '#9894D1',
          subtle: '#1C1C2E',
          tint: '#27263E',
        },
        ember: {
          DEFAULT: '#E18A62',
          subtle: '#2D1F18',
        },
        success: {
          DEFAULT: '#77C5A1',
          subtle: '#13281E',
        },
        warning: {
          DEFAULT: '#E6BC69',
          subtle: '#2E2412',
        },
        danger: {
          DEFAULT: '#F07878',
          subtle: '#301618',
        },
        // Additive Pixel Signal Foundation Namespace (Phase 1 — zero impact on Mineral Night)
        ps: {
          void: 'var(--smn-ps-void)',
          night: 'var(--smn-ps-night)',
          coal: 'var(--smn-ps-coal)',
          iron: 'var(--smn-ps-iron)',
          slate: 'var(--smn-ps-slate)',
          elevated: 'var(--smn-ps-elevated)',
          chalk: 'var(--smn-ps-text-primary)',
          silver: 'var(--smn-ps-text-secondary)',
          ash: 'var(--smn-ps-text-muted)',
          'ash-elevated': 'var(--smn-ps-text-muted-elevated)',
          edge: {
            DEFAULT: 'var(--smn-ps-edge-subtle)',
            default: 'var(--smn-ps-edge-default)',
            control: 'var(--smn-ps-edge-control)',
            focus: 'var(--smn-ps-focus-ring)',
          },
          blue: {
            brand: 'var(--smn-ps-blue-brand)',
            DEFAULT: 'var(--smn-ps-blue-interactive)',
            hover: 'var(--smn-ps-blue-interactive-hover)',
            active: 'var(--smn-ps-blue-interactive-active)',
            text: 'var(--smn-ps-text-accent)',
          },
          cyan: {
            DEFAULT: 'var(--smn-ps-cyan)',
            soft: 'var(--smn-ps-cyan-soft)',
          },
          rose: {
            DEFAULT: 'var(--smn-ps-rose-brand)',
            text: 'var(--smn-ps-text-rose)',
            surface: 'var(--smn-ps-rose-surface)',
          },
          orchid: {
            DEFAULT: 'var(--smn-ps-orchid)',
            text: 'var(--smn-ps-text-orchid)',
          },
          success: {
            DEFAULT: 'var(--smn-ps-success)',
            subtle: 'var(--smn-ps-success-subtle)',
          },
          warning: {
            DEFAULT: 'var(--smn-ps-warning)',
            subtle: 'var(--smn-ps-warning-subtle)',
          },
          danger: {
            DEFAULT: 'var(--smn-ps-danger)',
            subtle: 'var(--smn-ps-danger-subtle)',
          },
        },
      },
      fontFamily: {
        ui: ['var(--font-instrument-sans)', 'Instrument Sans', 'sans-serif'],
        display: ['var(--font-instrument-sans)', 'Instrument Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        xs: '0 1px 2px rgba(0, 0, 0, 0.4)',
        sm: '0 2px 4px rgba(0, 0, 0, 0.4)',
        md: '0 4px 12px rgba(0, 0, 0, 0.5)',
        lg: '0 12px 28px rgba(0, 0, 0, 0.6)',
        'ps-blue': 'var(--smn-ps-glow-blue)',
        'ps-blue-border': 'var(--smn-ps-glow-blue-border)',
        'ps-cyan': 'var(--smn-ps-glow-cyan)',
        'ps-rose': 'var(--smn-ps-glow-rose)',
        'ps-focus': 'var(--smn-ps-focus-halo)',
      },
      borderRadius: {
        control: '8px',
        panel: '12px',
        surface: '16px',
        'ps-pixel': 'var(--smn-ps-radius-pixel)',
        'ps-control': 'var(--smn-ps-radius-control)',
        'ps-panel': 'var(--smn-ps-radius-panel)',
        'ps-media': 'var(--smn-ps-radius-media)',
      },
    },
  },
  plugins: [],
};

export default config;
