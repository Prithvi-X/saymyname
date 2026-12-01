import React from 'react';

export interface PageHeaderProps {
  theme?: 'legacy' | 'pixel-signal';
  /** Calm sentence-case context label (minimum 12-13px, never micro-uppercase clutter). */
  contextLabel?: string;
  /** Semantic indicator dot color beside the context label. */
  accent?: 'iris' | 'ember' | 'neutral' | 'blue' | 'rose';
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Architectural Page Header
 * Provides a calm sentence-case context indicator, clear H1 hierarchy,
 * readable description, and balanced right-aligned utility actions.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  theme = 'legacy',
  contextLabel,
  accent,
  title,
  description,
  actions,
  className = '',
}) => {
  const isPixelSignal = theme === 'pixel-signal';
  const effectiveAccent = accent ?? (isPixelSignal ? 'blue' : 'iris');

  const dotClass =
    effectiveAccent === 'rose'
      ? 'bg-[#EB37A8]'
      : effectiveAccent === 'blue'
        ? 'bg-[#1677F2]'
        : effectiveAccent === 'ember'
          ? 'bg-ember'
          : effectiveAccent === 'neutral'
            ? isPixelSignal
              ? 'bg-[#48699B]'
              : 'bg-edge'
            : 'bg-iris';

  return (
    <header
      data-ui-theme={theme}
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b ${
        isPixelSignal ? 'border-[#2B4266]' : 'border-edge'
      } ${className}`}
    >
      <div className="min-w-0">
        {contextLabel && (
          <div
            className={`flex items-center gap-2 text-[13px] font-medium mb-1.5 ${
              isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver'
            }`}
          >
            <span className={`inline-block w-2 h-2 rounded-[2px] shrink-0 ${dotClass}`} aria-hidden="true" />
            <span>{contextLabel}</span>
          </div>
        )}
        <h1
          className={`text-[1.75rem] sm:text-[2rem] font-semibold tracking-[-0.02em] leading-[1.12] ${
            isPixelSignal ? 'text-[#F1F5FB]' : 'text-chalk'
          }`}
        >
          {title}
        </h1>
        {description && (
          <p
            className={`text-sm mt-1.5 max-w-2xl leading-relaxed ${
              isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver'
            }`}
          >
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </header>
  );
};
