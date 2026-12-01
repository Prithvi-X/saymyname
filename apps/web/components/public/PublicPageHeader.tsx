import React from 'react';
import {
  PixelSignalField,
  type PixelSignalIntensity,
  type PixelSignalVariant,
} from '../pixel-signal/PixelSignalField';

export interface PublicPageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  /** Optional subtle PixelSignalField backdrop (omitted on legal pages for high reading calm). */
  fieldVariant?: PixelSignalVariant;
  fieldIntensity?: PixelSignalIntensity;
  /** Optional compact right-side editorial motif or metadata block on lg+ screens. */
  aside?: React.ReactNode;
  width?: 'standard' | 'wide';
}

/**
 * Shared Pixel Signal Public Editorial Header
 * Pure Server Component giving Eligibility, Safety, and Support a coherent
 * header rhythm without reusing the Homepage hero layout.
 */
export const PublicPageHeader: React.FC<PublicPageHeaderProps> = ({
  eyebrow,
  title,
  description,
  fieldVariant,
  fieldIntensity = 'low',
  aside,
  width = 'standard',
}) => {
  const containerClass = width === 'wide' ? 'ps-container-wide' : 'ps-container-shell max-w-[1040px]';

  return (
    <section className="relative border-b border-[#2B4266]/70 bg-[#070B16] overflow-hidden">
      {fieldVariant && (
        <PixelSignalField
          variant={fieldVariant}
          intensity={fieldIntensity}
          pixelScale="medium"
          pinkAccent="none"
          className="absolute inset-0"
        />
      )}

      <div className={`relative z-10 ${containerClass} py-10 sm:py-14 lg:py-16`}>
        <div className={aside ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-center' : 'max-w-2xl'}>
          <div className={aside ? 'lg:col-span-8 flex flex-col gap-3' : 'flex flex-col gap-3'}>
            <p className="text-xs sm:text-[13px] font-medium text-[#6BB5FF]">{eyebrow}</p>
            <h1 className="text-[2rem] sm:text-[2.65rem] font-semibold text-[#F1F5FB] tracking-[-0.025em] leading-[1.08]">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-[#B6C3D6] leading-relaxed max-w-2xl">
              {description}
            </p>
          </div>

          {aside && <div className="lg:col-span-4 flex lg:justify-end">{aside}</div>}
        </div>
      </div>
    </section>
  );
};
