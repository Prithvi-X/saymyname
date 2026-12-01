import React from 'react';

export interface PublicSectionProps {
  id?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  children: React.ReactNode;
  surface?: 'void' | 'deep';
  borderBottom?: boolean;
  width?: 'standard' | 'wide';
  className?: string;
}

/**
 * Shared Public Editorial Section Container
 * Provides uniform vertical spacing, restrained borders, and readable typography hierarchy.
 */
export const PublicSection: React.FC<PublicSectionProps> = ({
  id,
  eyebrow,
  title,
  description,
  children,
  surface = 'void',
  borderBottom = true,
  width = 'standard',
  className = '',
}) => {
  const containerClass = width === 'wide' ? 'ps-container-wide' : 'ps-container-shell max-w-[1040px]';
  const bgClass = surface === 'deep' ? 'bg-[#0A1430]/55' : 'bg-[#070B16]';
  const borderClass = borderBottom ? 'border-b border-[#2B4266]/60' : '';

  return (
    <section id={id} className={`${bgClass} ${borderClass} py-10 sm:py-14 ${className}`}>
      <div className={containerClass}>
        {(eyebrow || title || description) && (
          <div className="max-w-2xl mb-7 sm:mb-9">
            {eyebrow && (
              <p className="text-xs sm:text-[13px] font-medium text-[#6BB5FF] mb-1.5">
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className="text-xl sm:text-2xl font-semibold text-[#F1F5FB] tracking-[-0.02em] leading-[1.16]">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm text-[#B6C3D6] mt-2 leading-relaxed">{description}</p>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  );
};
