import React from 'react';

export interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: 'base' | 'elevated' | 'inset';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  bordered?: boolean;
}

const ELEVATION_MAP = {
  base: 'bg-[#12151B]',
  elevated: 'bg-[#181C24]',
  inset: 'bg-[#0E1116]',
};

const PADDING_MAP = {
  none: '',
  sm: 'p-3.5 sm:p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

/**
 * Soft tonal surface container with hairline border (member-ui-contract.md §1).
 * Avoids heavy blue box outlines and nested box-itis.
 */
export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  elevation = 'base',
  padding = 'md',
  bordered = true,
  className = '',
  children,
  ...rest
}) => {
  return (
    <div
      className={`rounded-[16px] ${ELEVATION_MAP[elevation]} ${PADDING_MAP[padding]} ${
        bordered ? 'border border-white/[0.07]' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export default SurfaceCard;
