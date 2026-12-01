import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  theme?: 'legacy' | 'pixel-signal';
  width?: string | number;
  height?: string | number;
  rounded?: 'none' | 'tight' | 'control' | 'panel';
}

/**
 * SayMyName Shared Skeleton Loader
 * Restrained loading placeholder honoring prefers-reduced-motion cleanly.
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  theme = 'legacy',
  width,
  height,
  rounded = 'tight',
  className = '',
  style,
  ...props
}) => {
  const isPixelSignal = theme === 'pixel-signal';

  const roundMap = {
    none: 'rounded-none',
    tight: 'rounded-[4px]',
    control: 'rounded-[8px]',
    panel: 'rounded-[12px]',
  };

  return (
    <div
      data-ui-theme={theme}
      className={`animate-pulse motion-reduce:animate-none ${
        isPixelSignal ? 'bg-[#14213A]' : 'bg-iron/80'
      } ${roundMap[rounded]} ${className}`}
      style={{
        width: width !== undefined ? width : undefined,
        height: height !== undefined ? height : undefined,
        ...style,
      }}
      aria-hidden="true"
      {...props}
    />
  );
};
