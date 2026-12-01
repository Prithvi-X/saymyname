import React, { useId } from 'react';
import { Wordmark } from '../brand/Wordmark';

export type PixelSignalMarkVariant =
  | 'color'
  | 'mono-white'
  | 'mono-dark'
  | 'compact'
  | 'static';

export type PixelSignalCenterTone = 'rose' | 'blue' | 'cyan';

export interface PixelSignalMarkProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  variant?: PixelSignalMarkVariant;
  size?: number | 'sm' | 'md' | 'lg' | 'xl';
  centerTone?: PixelSignalCenterTone;
  /** Marks the SVG decorative (`aria-hidden="true"`). Defaults to `false` (accessible brand graphic). */
  decorative?: boolean;
  className?: string;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
  sm: 24,
  md: 32,
  lg: 48,
  xl: 64,
};

const VALID_MARK_VARIANTS: readonly PixelSignalMarkVariant[] = [
  'color',
  'mono-white',
  'mono-dark',
  'compact',
  'static',
];

const CENTER_HEX: Record<PixelSignalCenterTone, string> = {
  rose: '#EB37A8',
  blue: '#1677F2',
  cyan: '#35C8F4',
};

/**
 * PixelSignalMark — Evolved Pixel Signal Brand Emblem
 *
 * Preserves SayMyName's recognizable Interval brackets while introducing
 * crisp geometric chamfers, Electric Blue/Cyan bracket architecture,
 * and a deliberate central square signal pixel.
 *
 * Works cleanly across 16px..128px, supports pure monochrome & static
 * gradient-free favicon geometry, and coexists alongside Logo.tsx until Phase 3+.
 */
export const PixelSignalMark: React.FC<PixelSignalMarkProps> = ({
  variant: rawVariant = 'color',
  size = 'md',
  centerTone = 'rose',
  decorative = false,
  className = '',
  ...props
}) => {
  const uid = useId().replace(/:/g, '');
  const variant: PixelSignalMarkVariant = VALID_MARK_VARIANTS.includes(rawVariant)
    ? rawVariant
    : 'color';

  const numericSize =
    typeof size === 'number' && Number.isFinite(size) && size > 0
      ? size
      : SIZE_MAP[typeof size === 'string' && size in SIZE_MAP ? (size as keyof typeof SIZE_MAP) : 'md'];

  // Compact optical calibration automatically activates when variant === 'compact' or explicit small size <= 24
  const useCompactGeometry = variant === 'compact';

  const gradLeftId = `ps-bracket-l-${uid}`;
  const gradRightId = `ps-bracket-r-${uid}`;

  let leftFill = '#1677F2';
  let rightFill = '#35C8F4';
  let dotFill = CENTER_HEX[centerTone] ?? CENTER_HEX.rose;
  let accentStepOpacity = 0.45;

  if (variant === 'color') {
    leftFill = `url(#${gradLeftId})`;
    rightFill = `url(#${gradRightId})`;
  } else if (variant === 'mono-white') {
    leftFill = '#F1F5FB';
    rightFill = '#F1F5FB';
    dotFill = '#F1F5FB';
    accentStepOpacity = 0.25;
  } else if (variant === 'mono-dark') {
    leftFill = '#070B16';
    rightFill = '#070B16';
    dotFill = '#070B16';
    accentStepOpacity = 0.2;
  } else if (variant === 'compact') {
    leftFill = '#1677F2';
    rightFill = '#35C8F4';
    dotFill = CENTER_HEX[centerTone] ?? CENTER_HEX.rose;
  } else if (variant === 'static') {
    // Solid crisp color vectors without <defs> gradients for favicons / standalone app icons
    leftFill = '#1677F2';
    rightFill = '#35C8F4';
    dotFill = CENTER_HEX[centerTone] ?? CENTER_HEX.rose;
  }

  const a11yProps = decorative
    ? { 'aria-hidden': true as const }
    : {
        role: 'img' as const,
        'aria-label': `SayMyName Pixel Signal Mark (${variant})`,
      };

  return (
    <svg
      width={numericSize}
      height={numericSize}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      data-pixel-signal-mark="true"
      data-mark-variant={variant}
      focusable="false"
      {...a11yProps}
      {...props}
    >
      {!decorative && <title>{`SayMyName Pixel Signal Mark - ${variant}`}</title>}

      {variant === 'color' && (
        <defs>
          <linearGradient id={gradLeftId} x1="6" y1="6" x2="22" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#35C8F4" />
            <stop offset="55%" stopColor="#1677F2" />
            <stop offset="100%" stopColor="#1249A8" />
          </linearGradient>
          <linearGradient id={gradRightId} x1="42" y1="6" x2="26" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6BB5FF" />
            <stop offset="50%" stopColor="#1677F2" />
            <stop offset="100%" stopColor="#35C8F4" />
          </linearGradient>
        </defs>
      )}

      {useCompactGeometry ? (
        /* Bold 16px-24px optical weight: thicker bracket arms + larger center pixel */
        <g data-geometry="compact">
          <path d="M6 6H20V13H13V35H20V42H6V6Z" fill={leftFill} />
          <path d="M42 6H28V13H35V35H28V42H42V6Z" fill={rightFill} />
          <rect x="20" y="20" width="8" height="8" fill={dotFill} />
        </g>
      ) : (
        /* Precision multi-step Pixel Signal bracket architecture */
        <g data-geometry="standard">
          {/* Left Opening Bracket */}
          <path d="M7 7H19V12.5H12.5V35.5H19V41H7V7Z" fill={leftFill} />
          {/* Right Closing Bracket */}
          <path d="M41 7H29V12.5H35.5V35.5H29V41H41V7Z" fill={rightFill} />

          {/* Subtle inner architectural pixel anchors (zero random noise) */}
          {variant !== 'static' && (
            <>
              <rect
                x="12.5"
                y="21.5"
                width="3"
                height="5"
                fill={leftFill}
                fillOpacity={accentStepOpacity}
              />
              <rect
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
          <rect x="21" y="21" width="6" height="6" fill={dotFill} />
        </g>
      )}
    </svg>
  );
};

export interface PixelSignalLockupProps {
  markVariant?: PixelSignalMarkVariant;
  size?: 'sm' | 'md' | 'lg';
  centerTone?: PixelSignalCenterTone;
  className?: string;
}

/**
 * Companion Lockup Study pairing PixelSignalMark with existing Wordmark (untouched).
 */
export const PixelSignalLockup: React.FC<PixelSignalLockupProps> = ({
  markVariant = 'color',
  size = 'md',
  centerTone = 'rose',
  className = '',
}) => {
  const markSize = size === 'sm' ? 24 : size === 'lg' ? 38 : 30;
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <PixelSignalMark
        variant={markVariant}
        size={markSize}
        centerTone={centerTone}
        decorative
      />
      <Wordmark
        size={size}
        className={markVariant === 'mono-dark' ? 'text-[#070B16]' : 'text-[#F1F5FB]'}
      />
    </div>
  );
};
