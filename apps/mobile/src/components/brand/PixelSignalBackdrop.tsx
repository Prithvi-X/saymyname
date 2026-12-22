import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { pixelSignalPalette } from '@saymyname/design-tokens';

export interface PixelSignalBackdropProps {
  variant?: 'auth' | 'onboarding';
  style?: StyleProp<ViewStyle>;
}

interface PixelRect {
  x: number;
  y: number;
  size: number;
  fill: string;
  opacity: number;
}

// 28 deterministic architectural edge pixels dissolving inward from top-left and bottom-left
const AUTH_PIXELS: readonly PixelRect[] = [
  // Top-left dense edge cluster
  { x: 0, y: 0, size: 28, fill: '#1249A8', opacity: 0.42 },
  { x: 32, y: 0, size: 28, fill: pixelSignalPalette.signalBlue, opacity: 0.3 },
  { x: 64, y: 0, size: 28, fill: pixelSignalPalette.signalCyan, opacity: 0.16 },
  { x: 96, y: 0, size: 20, fill: pixelSignalPalette.signalBlue, opacity: 0.11 },
  { x: 0, y: 32, size: 28, fill: pixelSignalPalette.signalBlue, opacity: 0.34 },
  { x: 32, y: 32, size: 20, fill: pixelSignalPalette.signalCyan, opacity: 0.2 },
  { x: 58, y: 36, size: 14, fill: pixelSignalPalette.signalBlue, opacity: 0.14 },
  { x: 0, y: 64, size: 20, fill: '#1249A8', opacity: 0.24 },
  { x: 26, y: 66, size: 14, fill: pixelSignalPalette.signalCyan, opacity: 0.16 },
  { x: 84, y: 34, size: 10, fill: pixelSignalPalette.signalRose, opacity: 0.22 },
  { x: 0, y: 92, size: 14, fill: pixelSignalPalette.signalBlue, opacity: 0.15 },
  { x: 124, y: 8, size: 10, fill: pixelSignalPalette.accentBlueText, opacity: 0.12 },
  { x: 146, y: 22, size: 6, fill: pixelSignalPalette.signalCyan, opacity: 0.12 },
  { x: 46, y: 88, size: 8, fill: pixelSignalPalette.signalBlue, opacity: 0.1 },

  // Quiet top-right hairline echoes
  { x: 358, y: 18, size: 16, fill: pixelSignalPalette.slate, opacity: 0.28 },
  { x: 334, y: 18, size: 10, fill: pixelSignalPalette.signalBlue, opacity: 0.1 },
  { x: 366, y: 42, size: 8, fill: pixelSignalPalette.signalCyan, opacity: 0.12 },

  // Bottom-left receding edge cluster
  { x: 0, y: 814, size: 30, fill: '#1249A8', opacity: 0.36 },
  { x: 34, y: 814, size: 28, fill: pixelSignalPalette.signalBlue, opacity: 0.24 },
  { x: 68, y: 818, size: 20, fill: pixelSignalPalette.signalCyan, opacity: 0.14 },
  { x: 96, y: 822, size: 14, fill: pixelSignalPalette.signalBlue, opacity: 0.1 },
  { x: 0, y: 780, size: 28, fill: pixelSignalPalette.signalBlue, opacity: 0.26 },
  { x: 34, y: 784, size: 18, fill: '#1249A8', opacity: 0.2 },
  { x: 60, y: 790, size: 12, fill: pixelSignalPalette.signalCyan, opacity: 0.13 },
  { x: 0, y: 748, size: 18, fill: '#1249A8', opacity: 0.18 },
  { x: 26, y: 754, size: 10, fill: pixelSignalPalette.accentBlueText, opacity: 0.12 },
  { x: 84, y: 796, size: 8, fill: pixelSignalPalette.signalBlue, opacity: 0.1 },
  { x: 0, y: 720, size: 10, fill: pixelSignalPalette.signalCyan, opacity: 0.11 },
];

// 26 quieter, lower-opacity corner pixels to keep onboarding forms calm
const ONBOARDING_PIXELS: readonly PixelRect[] = [
  // Top-left whisper cluster
  { x: 0, y: 0, size: 26, fill: '#1249A8', opacity: 0.2 },
  { x: 30, y: 0, size: 22, fill: pixelSignalPalette.signalBlue, opacity: 0.14 },
  { x: 58, y: 0, size: 16, fill: pixelSignalPalette.signalCyan, opacity: 0.08 },
  { x: 82, y: 4, size: 10, fill: pixelSignalPalette.signalBlue, opacity: 0.06 },
  { x: 0, y: 30, size: 22, fill: pixelSignalPalette.signalBlue, opacity: 0.15 },
  { x: 28, y: 30, size: 14, fill: pixelSignalPalette.signalCyan, opacity: 0.1 },
  { x: 48, y: 34, size: 8, fill: pixelSignalPalette.signalBlue, opacity: 0.07 },
  { x: 0, y: 58, size: 14, fill: '#1249A8', opacity: 0.11 },
  { x: 20, y: 60, size: 8, fill: pixelSignalPalette.signalCyan, opacity: 0.07 },
  { x: 0, y: 80, size: 8, fill: pixelSignalPalette.signalBlue, opacity: 0.06 },

  // Top-right corner echo
  { x: 366, y: 0, size: 24, fill: pixelSignalPalette.slate, opacity: 0.18 },
  { x: 344, y: 0, size: 14, fill: pixelSignalPalette.signalBlue, opacity: 0.08 },
  { x: 372, y: 30, size: 12, fill: pixelSignalPalette.signalCyan, opacity: 0.07 },
  { x: 356, y: 30, size: 8, fill: pixelSignalPalette.slate, opacity: 0.12 },

  // Bottom-left quiet anchor
  { x: 0, y: 818, size: 26, fill: '#1249A8', opacity: 0.18 },
  { x: 30, y: 820, size: 20, fill: pixelSignalPalette.signalBlue, opacity: 0.12 },
  { x: 56, y: 824, size: 14, fill: pixelSignalPalette.signalCyan, opacity: 0.08 },
  { x: 78, y: 826, size: 8, fill: pixelSignalPalette.signalBlue, opacity: 0.06 },
  { x: 0, y: 788, size: 20, fill: pixelSignalPalette.signalBlue, opacity: 0.12 },
  { x: 26, y: 794, size: 12, fill: '#1249A8', opacity: 0.09 },
  { x: 0, y: 764, size: 12, fill: pixelSignalPalette.signalCyan, opacity: 0.07 },
  { x: 0, y: 744, size: 6, fill: pixelSignalPalette.signalBlue, opacity: 0.06 },

  // Bottom-right micro echo
  { x: 368, y: 822, size: 20, fill: pixelSignalPalette.slate, opacity: 0.16 },
  { x: 348, y: 826, size: 12, fill: pixelSignalPalette.signalBlue, opacity: 0.07 },
  { x: 374, y: 798, size: 10, fill: pixelSignalPalette.slate, opacity: 0.11 },
  { x: 358, y: 804, size: 6, fill: pixelSignalPalette.signalCyan, opacity: 0.06 },
];

/**
 * PixelSignalBackdrop — Lightweight deterministic SVG background field for Auth & Onboarding.
 * Zero Math.random(), zero animations, zero touch handlers.
 */
export const PixelSignalBackdrop = React.memo<PixelSignalBackdropProps>(
  ({ variant = 'auth', style }) => {
    const pixels = variant === 'onboarding' ? ONBOARDING_PIXELS : AUTH_PIXELS;

    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, style]}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 390 844"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {pixels.map((p, i) => (
            <Rect
              key={i}
              x={p.x}
              y={p.y}
              width={p.size}
              height={p.size}
              fill={p.fill}
              fillOpacity={p.opacity}
            />
          ))}
        </Svg>
      </View>
    );
  }
);

PixelSignalBackdrop.displayName = 'PixelSignalBackdrop';
