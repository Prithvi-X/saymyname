import React from 'react';
import Link from 'next/link';
import {
  PixelSignalMark,
  type PixelSignalCenterTone,
  type PixelSignalMarkVariant,
} from '../pixel-signal/PixelSignalMark';
import { Symbol } from './Symbol';
import { Wordmark } from './Wordmark';

export interface LogoProps {
  href?: string;
  size?: 'sm' | 'md' | 'lg';
  showSymbol?: boolean;
  showWordmark?: boolean;
  symbolConcept?: 'A' | 'B' | 'C';
  brandSystem?: 'pixel-signal' | 'interval';
  markVariant?: PixelSignalMarkVariant;
  centerTone?: PixelSignalCenterTone;
  ariaLabel?: string;
  className?: string;
}

/**
 * SayMyName Brand Lockup (Document 10 + Pixel Signal Phase 4)
 * - Supports both the production PixelSignalMark lockup and legacy Interval studies.
 * - Preserves existing SayMyName wordmark typography with small-size crisp optical scaling.
 */
export const Logo: React.FC<LogoProps> = ({
  href = '/',
  size = 'md',
  showSymbol = true,
  showWordmark = true,
  symbolConcept,
  brandSystem,
  markVariant,
  centerTone = 'rose',
  ariaLabel = 'SayMyName home',
  className = '',
}) => {
  const resolvedBrandSystem =
    brandSystem ?? (symbolConcept ? 'interval' : 'pixel-signal');
  const markDim = size === 'sm' ? 24 : size === 'lg' ? 38 : 30;
  const resolvedVariant: PixelSignalMarkVariant =
    markVariant ?? (size === 'sm' ? 'compact' : 'color');

  const content = (
    <div className={`inline-flex items-center gap-2.5 group select-none ${className}`}>
      {showSymbol &&
        (resolvedBrandSystem === 'pixel-signal' ? (
          <PixelSignalMark
            variant={resolvedVariant}
            size={markDim}
            centerTone={centerTone}
            decorative={showWordmark}
            className="transition-transform duration-180 ease-out group-hover:scale-105"
          />
        ) : (
          <Symbol
            concept={symbolConcept || 'A'}
            size={markDim}
            className="transition-transform duration-180 ease-out group-hover:scale-105"
          />
        ))}
      {showWordmark && (
        <Wordmark
          size={size}
          dotColor={
            resolvedBrandSystem === 'pixel-signal'
              ? 'var(--smn-ps-blue-brand, #1677F2)'
              : 'var(--smn-accent-iris, #8580C4)'
          }
          className={
            resolvedBrandSystem === 'pixel-signal'
              ? 'text-[#F1F5FB] transition-opacity duration-180 group-hover:opacity-90'
              : 'text-chalk transition-opacity duration-180 group-hover:opacity-90'
          }
        />
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        className={`inline-flex items-center rounded-[6px] ${
          resolvedBrandSystem === 'pixel-signal'
            ? 'ps-focus-ring'
            : 'focus-visible:outline-2 focus-visible:outline-iris focus-visible:outline-offset-4 rounded-tight'
        }`}
      >
        {content}
      </Link>
    );
  }

  return content;
};

export * from './Wordmark';
export * from './Symbol';
