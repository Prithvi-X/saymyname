import React from 'react';
import { ThresholdMark } from '../brand/ThresholdMark';
import {
  PixelEmptyStateStudy,
  type PixelEmptyStatePreset,
} from '../pixel-signal/PixelSignalStudies';
import { Button } from './Button';

export interface IntervalEmptyAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'warm';
  disabled?: boolean;
  isLoading?: boolean;
  testId?: string;
}

export interface IntervalEmptyFact {
  label: string;
  value: string;
}

export interface IntervalEmptyCompositionProps {
  theme?: 'legacy' | 'pixel-signal';
  eyebrow: string;
  title: string;
  description: string;
  variant: 'discover' | 'paused' | 'likes' | 'matches' | 'chats';
  studyPreset?: PixelEmptyStatePreset;
  primaryAction?: IntervalEmptyAction;
  secondaryAction?: IntervalEmptyAction;
  facts?: IntervalEmptyFact[];
  titleTag?: 'h1' | 'h2';
  testId?: string;
}

const PIXEL_STUDY_PRESET: Record<
  IntervalEmptyCompositionProps['variant'],
  PixelEmptyStatePreset
> = {
  discover: 'no-discover-profiles',
  paused: 'no-discover-profiles',
  likes: 'no-incoming-likes',
  matches: 'no-matches',
  chats: 'no-conversations',
};

/**
 * Calm Architectural Empty State Composition
 * Supports legacy Mineral Night `ThresholdMark` and opt-in `theme="pixel-signal"` pixel studies.
 */
export const IntervalEmptyComposition: React.FC<IntervalEmptyCompositionProps> = ({
  theme = 'legacy',
  eyebrow,
  title,
  description,
  variant,
  studyPreset,
  primaryAction,
  secondaryAction,
  facts = [],
  titleTag = 'h2',
  testId,
}) => {
  const HeadingTag = titleTag;
  const isPixelSignal = theme === 'pixel-signal';
  const accentColor = isPixelSignal
    ? variant === 'paused'
      ? '#E6BC69'
      : variant === 'likes' || variant === 'matches'
        ? '#EB37A8'
        : '#1677F2'
    : variant === 'paused'
      ? 'var(--smn-warning, #E6BC69)'
      : variant === 'likes' || variant === 'matches'
        ? 'var(--smn-accent-ember, #E18A62)'
        : 'var(--smn-accent-iris, #8580C4)';

  return (
    <section
      data-testid={testId}
      data-ui-theme={theme}
      className={`rounded-[12px] border overflow-hidden ${
        isPixelSignal ? 'border-[#2B4266] bg-[#0D172A]' : 'border-edge bg-coal'
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 p-6 sm:p-9 lg:p-12 items-center">
        <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
          <div
            className={`inline-flex items-center gap-2 self-start text-[13px] font-medium ${
              isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver'
            }`}
          >
            <span
              className="w-2 h-2 rounded-[2px] shrink-0"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            <span>{eyebrow}</span>
          </div>

          <HeadingTag
            className={`text-2xl sm:text-[1.85rem] font-semibold tracking-[-0.02em] leading-[1.15] ${
              isPixelSignal ? 'text-[#F1F5FB]' : 'text-chalk'
            }`}
          >
            {title}
          </HeadingTag>

          <p
            className={`text-sm sm:text-base leading-relaxed max-w-xl ${
              isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver'
            }`}
          >
            {description}
          </p>

          {(primaryAction || secondaryAction) && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {primaryAction && (
                <Button
                  theme={theme}
                  variant={primaryAction.variant || 'primary'}
                  size="md"
                  onClick={primaryAction.onClick}
                  disabled={primaryAction.disabled}
                  isLoading={primaryAction.isLoading}
                  data-testid={primaryAction.testId}
                >
                  {primaryAction.label}
                </Button>
              )}
              {secondaryAction && (
                <Button
                  theme={theme}
                  variant={secondaryAction.variant || 'secondary'}
                  size="md"
                  onClick={secondaryAction.onClick}
                  disabled={secondaryAction.disabled}
                  isLoading={secondaryAction.isLoading}
                  data-testid={secondaryAction.testId}
                >
                  {secondaryAction.label}
                </Button>
              )}
            </div>
          )}

          {facts.length > 0 && (
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 mt-2 border-t ${
                isPixelSignal ? 'border-[#2B4266]' : 'border-edge'
              }`}
            >
              {facts.map((fact) => (
                <div key={fact.label} className="flex flex-col gap-0.5">
                  <span
                    className={`text-xs font-medium ${
                      isPixelSignal ? 'text-[#8797B0]' : 'text-silver/80'
                    }`}
                  >
                    {fact.label}
                  </span>
                  <span className={`text-sm ${isPixelSignal ? 'text-[#F1F5FB]' : 'text-chalk'}`}>
                    {fact.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          aria-hidden="true"
          className={`lg:col-span-5 rounded-[10px] border px-6 py-10 sm:py-12 flex flex-col items-center justify-center gap-4 ${
            isPixelSignal ? 'border-[#2B4266] bg-[#070B16]' : 'border-edge bg-stage'
          }`}
        >
          {isPixelSignal ? (
            <PixelEmptyStateStudy preset={studyPreset ?? PIXEL_STUDY_PRESET[variant]} />
          ) : (
            <ThresholdMark variant="separated" size="lg" />
          )}
          <p
            className={`text-[13px] text-center max-w-[24ch] leading-snug ${
              isPixelSignal ? 'text-[#8797B0]' : 'text-silver/80'
            }`}
          >
            {variant === 'paused' && 'Your profile rests off the floor while discovery is paused.'}
            {variant === 'discover' && 'Quiet between batches while filters stay reciprocal.'}
            {variant === 'likes' && 'Incoming and sent interest wait here without pressure.'}
            {variant === 'matches' && 'Mutual matches unlock a private channel when interest aligns.'}
            {variant === 'chats' && 'Private messaging begins once both peers choose each other.'}
          </p>
        </div>
      </div>
    </section>
  );
};
