'use client';

import React, { useState } from 'react';

export interface PortraitPhoto {
  id: string;
  photoUrl: string | null;
  isPrimary?: boolean;
}

export interface PortraitFrameProps {
  photos: PortraitPhoto[];
  altBase: string;
  activeIndex?: number;
  onChangeIndex?: (idx: number) => void;
  brokenPhotoIds?: Record<string, boolean>;
  onPhotoError?: (photoId: string) => void;
  fallbackInitials?: string;
  className?: string;
  overlayBottom?: React.ReactNode;
  showCounter?: boolean;
  priority?: boolean;
}

/**
 * Universal 4:5 Portrait Frame primitive (member-ui-contract.md §2).
 * - Strict aspect-[4/5] object-cover object-top (zero letterboxing, zero landscape stretching).
 * - Thin top progress segments + left/right tap zones + keyboard arrows.
 * - Zero "Photo 1" / "Photo 2" text buttons.
 */
export const PortraitFrame: React.FC<PortraitFrameProps> = ({
  photos,
  altBase,
  activeIndex,
  onChangeIndex,
  brokenPhotoIds = {},
  onPhotoError,
  fallbackInitials = 'SM',
  className = '',
  overlayBottom,
  showCounter = false,
}) => {
  const [internalIndex, setInternalIndex] = useState(0);
  const idx = activeIndex !== undefined ? activeIndex : internalIndex;
  const safeIdx = photos.length > 0 ? Math.max(0, Math.min(idx, photos.length - 1)) : 0;
  const current = photos[safeIdx] ?? null;

  const go = (next: number) => {
    if (photos.length <= 1) return;
    const wrapped = ((next % photos.length) + photos.length) % photos.length;
    if (onChangeIndex) onChangeIndex(wrapped);
    else setInternalIndex(wrapped);
  };

  return (
    <div
      className={`group relative aspect-[4/5] w-full overflow-hidden bg-[#12151B] select-none ${className}`}
      tabIndex={photos.length > 1 ? 0 : undefined}
      aria-label={photos.length > 1 ? `${altBase} photos, use left and right arrows to switch` : undefined}
      onKeyDown={(e) => {
        if (photos.length <= 1) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          go(safeIdx - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          go(safeIdx + 1);
        }
      }}
    >
      {photos.length > 1 && (
        <div
          className="absolute top-2.5 left-2.5 right-2.5 z-20 flex gap-1"
          role="tablist"
          aria-label="Photos"
        >
          {photos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={i === safeIdx}
              aria-label={`Photo ${i + 1} of ${photos.length}`}
              onClick={(e) => {
                e.stopPropagation();
                go(i);
              }}
              className={`h-[3px] flex-1 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2F7CF6] ${
                i === safeIdx ? 'bg-[#F0F1EE]' : 'bg-white/30 hover:bg-white/55'
              }`}
            />
          ))}
        </div>
      )}

      {current?.photoUrl && !brokenPhotoIds[current.id] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={current.photoUrl}
          alt={`${altBase} portrait ${safeIdx + 1}`}
          onError={() => onPhotoError?.(current.id)}
          className="w-full h-full object-cover object-top block"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#181C24] text-[#6F7A87] gap-2 p-4">
          <div className="w-16 h-16 rounded-full bg-[#12151B] border border-white/[0.07] flex items-center justify-center text-lg font-semibold text-[#F0F1EE] tracking-wide">
            {fallbackInitials}
          </div>
          <span className="text-xs">No photo available</span>
        </div>
      )}

      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(e) => {
              e.stopPropagation();
              go(safeIdx - 1);
            }}
            className="absolute inset-y-0 left-0 w-[35%] z-10 cursor-pointer focus:outline-none flex items-center justify-start pl-2.5"
          >
            <span className="hidden sm:flex w-8 h-8 rounded-full bg-black/45 text-[#F0F1EE] items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </span>
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={(e) => {
              e.stopPropagation();
              go(safeIdx + 1);
            }}
            className="absolute inset-y-0 right-0 w-[65%] z-10 cursor-pointer focus:outline-none flex items-center justify-end pr-2.5"
          >
            <span className="hidden sm:flex w-8 h-8 rounded-full bg-black/45 text-[#F0F1EE] items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </span>
          </button>
        </>
      )}

      {showCounter && photos.length > 1 && (
        <div className="pointer-events-none absolute bottom-2.5 right-2.5 z-20 px-2 py-0.5 rounded-[6px] bg-black/55 backdrop-blur-sm text-[11px] font-medium text-[#F0F1EE] tabular-nums">
          {safeIdx + 1} / {photos.length}
        </div>
      )}

      {overlayBottom && (
        <div className="absolute inset-x-0 bottom-0 z-20">{overlayBottom}</div>
      )}
    </div>
  );
};

export default PortraitFrame;
