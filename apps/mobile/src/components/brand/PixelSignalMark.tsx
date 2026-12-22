import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { pixelSignalPalette } from '@saymyname/design-tokens';

export type PixelSignalMarkVariant =
  | 'color'
  | 'compact'
  | 'static'
  | 'mono-white'
  | 'mono-dark';

export type PixelSignalCenterTone = 'rose' | 'blue' | 'cyan';

export interface PixelSignalMarkProps {
  variant?: PixelSignalMarkVariant;
  size?: number | 'sm' | 'md' | 'lg' | 'xl';
  centerTone?: PixelSignalCenterTone;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
  sm: 24,
  md: 32,
  lg: 48,
  xl: 64,
};

const VALID_MARK_VARIANTS: readonly PixelSignalMarkVariant[] = [
  'color',
  'compact',
  'static',
  'mono-white',
  'mono-dark',
];

const CENTER_HEX: Record<PixelSignalCenterTone, string> = {
  rose: pixelSignalPalette.signalRose,
  blue: pixelSignalPalette.signalBlue,
  cyan: pixelSignalPalette.signalCyan,
};

// Static colon-free gradient IDs (React 19 useId() emits colons that break Android SVG url(#...))
const GRAD_LEFT_ID = 'smn_ps_l';
const GRAD_RIGHT_ID = 'smn_ps_r';

/**
 * PixelSignalMark — Evolved Pixel Signal Brand Emblem for React Native / Expo.
 * Exact geometry port of apps/web/components/pixel-signal/PixelSignalMark.tsx.
 */
export const PixelSignalMark = React.memo<PixelSignalMarkProps>(
  ({
    variant: rawVariant = 'color',
    size = 'md',
    centerTone = 'rose',
    style,
    accessibilityLabel,
  }) => {
    const variant: PixelSignalMarkVariant = VALID_MARK_VARIANTS.includes(rawVariant)
      ? rawVariant
      : 'color';

    const numericSize =
      typeof size === 'number' && Number.isFinite(size) && size > 0
        ? size
        : SIZE_MAP[typeof size === 'string' && size in SIZE_MAP ? size : 'md'];

    const useCompactGeometry = variant === 'compact';

    let leftFill: string = pixelSignalPalette.signalBlue;
    let rightFill: string = pixelSignalPalette.signalCyan;
    let dotFill: string = CENTER_HEX[centerTone] ?? CENTER_HEX.rose;
    let accentStepOpacity = 0.45;

    if (variant === 'color') {
      leftFill = `url(#${GRAD_LEFT_ID})`;
      rightFill = `url(#${GRAD_RIGHT_ID})`;
    } else if (variant === 'mono-white') {
      leftFill = pixelSignalPalette.chalk;
      rightFill = pixelSignalPalette.chalk;
      dotFill = pixelSignalPalette.chalk;
      accentStepOpacity = 0.25;
    } else if (variant === 'mono-dark') {
      leftFill = pixelSignalPalette.void;
      rightFill = pixelSignalPalette.void;
      dotFill = pixelSignalPalette.void;
      accentStepOpacity = 0.2;
    }

    const isAccessible = Boolean(accessibilityLabel);

    return (
      <Svg
        width={numericSize}
        height={numericSize}
        viewBox="0 0 48 48"
        fill="none"
        style={style}
        accessible={isAccessible}
        accessibilityRole={isAccessible ? 'image' : undefined}
        accessibilityLabel={accessibilityLabel}
        importantForAccessibility={isAccessible ? 'yes' : 'no-hide-descendants'}
      >
        {variant === 'color' && (
          <Defs>
            <LinearGradient
              id={GRAD_LEFT_ID}
              x1="6"
              y1="6"
              x2="22"
              y2="42"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#35C8F4" />
              <Stop offset="55%" stopColor="#1677F2" />
              <Stop offset="100%" stopColor="#1249A8" />
            </LinearGradient>
            <LinearGradient
              id={GRAD_RIGHT_ID}
              x1="42"
              y1="6"
              x2="26"
              y2="42"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#6BB5FF" />
              <Stop offset="50%" stopColor="#1677F2" />
              <Stop offset="100%" stopColor="#35C8F4" />
            </LinearGradient>
          </Defs>
        )}

        {useCompactGeometry ? (
          <G>
            <Path d="M6 6H20V13H13V35H20V42H6V6Z" fill={leftFill} />
            <Path d="M42 6H28V13H35V35H28V42H42V6Z" fill={rightFill} />
            <Rect x="20" y="20" width="8" height="8" fill={dotFill} />
          </G>
        ) : (
          <G>
            {/* Left Opening Bracket */}
            <Path d="M7 7H19V12.5H12.5V35.5H19V41H7V7Z" fill={leftFill} />
            {/* Right Closing Bracket */}
            <Path d="M41 7H29V12.5H35.5V35.5H29V41H41V7Z" fill={rightFill} />

            {/* Subtle inner architectural pixel anchors */}
            {variant !== 'static' && (
              <>
                <Rect
                  x="12.5"
                  y="21.5"
                  width="3"
                  height="5"
                  fill={leftFill}
                  fillOpacity={accentStepOpacity}
                />
                <Rect
                  x="32.5"
                  y="21.5"
                  width="3"
                  height="5"
                  fill={rightFill}
                  fillOpacity={accentStepOpacity}
                />
              </>
            )}

            {/* Central Square Signal Dot */}
            <Rect x="21" y="21" width="6" height="6" fill={dotFill} />
          </G>
        )}
      </Svg>
    );
  }
);

PixelSignalMark.displayName = 'PixelSignalMark';
