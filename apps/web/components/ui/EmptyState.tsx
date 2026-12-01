import React from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  theme?: 'legacy' | 'pixel-signal';
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  /** Optional deterministic pixel-art study slot (e.g., PixelEmptyStateStudy). */
  pixelArtwork?: React.ReactNode;
  className?: string;
}

/**
 * SayMyName Quiet Empty State
 * Empty states are calm product states with concise copy and clear actions.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  theme = 'legacy',
  title,
  description,
  actionLabel,
  onAction,
  icon,
  pixelArtwork,
  className = '',
}) => {
  const isPixelSignal = theme === 'pixel-signal';

  return (
    <div
      data-ui-theme={theme}
      className={`flex flex-col items-center justify-center text-center p-8 sm:p-10 border rounded-[12px] max-w-lg mx-auto ${
        isPixelSignal
          ? 'border-[#2B4266] bg-[#0D172A]/85'
          : 'border-edge/60 bg-coal/50'
      } ${className}`}
    >
      {pixelArtwork ? (
        <div className="mb-4">{pixelArtwork}</div>
      ) : icon ? (
        <div
          className={`w-12 h-12 rounded-[8px] border flex items-center justify-center mb-4 ${
            isPixelSignal
              ? 'bg-[#14213A] border-[#48699B] text-[#6BB5FF]'
              : 'bg-iron border-edge text-silver'
          }`}
        >
          {icon}
        </div>
      ) : (
        <div
          className={`w-12 h-12 rounded-[8px] border flex items-center justify-center mb-4 ${
            isPixelSignal
              ? 'bg-[#14213A] border-[#2B4266] text-[#8797B0]'
              : 'bg-iron border-edge text-ash'
          }`}
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </div>
      )}

      <h3
        className={`text-base font-semibold tracking-tight mb-1.5 ${
          isPixelSignal ? 'text-[#F1F5FB]' : 'text-chalk'
        }`}
      >
        {title}
      </h3>
      <p
        className={`text-sm max-w-sm mb-5 leading-relaxed ${
          isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver'
        }`}
      >
        {description}
      </p>

      {actionLabel && onAction && (
        <Button theme={theme} variant="secondary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
