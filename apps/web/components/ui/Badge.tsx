import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  theme?: 'legacy' | 'pixel-signal';
  variant?: 'verified' | 'success' | 'programme' | 'neutral' | 'accent' | 'warning' | 'danger';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
}

/**
 * SayMyName Shared Badge Component
 * Reserved strictly for meaningful states (verified, success, warning, danger, programme).
 */
export const Badge: React.FC<BadgeProps> = ({
  theme = 'legacy',
  variant = 'neutral',
  size = 'md',
  icon,
  children,
  className = '',
  ...props
}) => {
  const isPixelSignal = theme === 'pixel-signal';

  const sizeStyles = isPixelSignal
    ? {
        sm: 'text-xs px-2.5 py-0.5 gap-1.5 rounded-[6px]',
        md: 'text-[13px] px-3 py-1 gap-1.5 rounded-[6px]',
      }
    : {
        sm: 'text-xs px-2 py-0.5 gap-1.5 rounded-[4px]',
        md: 'text-[13px] px-2.5 py-1 gap-1.5 rounded-[4px]',
      };

  const legacyVariantStyles: Record<NonNullable<BadgeProps['variant']>, string> = {
    verified: 'bg-[#10241A] text-success border border-[#396A56] font-medium',
    success: 'bg-[#10241A] text-success border border-[#396A56] font-medium',
    programme: 'bg-iron text-silver border border-edge font-medium',
    neutral: 'bg-coal text-silver border border-edge/90',
    accent: 'bg-[#1C1C2E] text-iris border border-iris/35 font-medium',
    warning: 'bg-[#2B2211] text-warning border border-warning/35 font-medium',
    danger: 'bg-[#2E1417] text-danger border border-danger/35 font-medium',
  };

  const psVariantStyles: Record<NonNullable<BadgeProps['variant']>, string> = {
    verified: 'bg-[#132B24] text-[#77C5A1] border border-[#77C5A1]/35 font-medium',
    success: 'bg-[#132B24] text-[#77C5A1] border border-[#77C5A1]/35 font-medium',
    programme: 'bg-[#14213A] text-[#B6C3D6] border border-[#2B4266] font-medium',
    neutral: 'bg-[#0D172A] text-[#B6C3D6] border border-[#2B4266]',
    accent: 'bg-[#0A1430] text-[#6BB5FF] border border-[#48699B] font-medium',
    warning: 'bg-[#2E2412] text-[#E6BC69] border border-[#E6BC69]/35 font-medium',
    danger: 'bg-[#34161D] text-[#F07878] border border-[#F07878]/35 font-medium',
  };

  const defaultVerifiedIcon = (
    <svg
      width={12}
      height={12}
      style={{ width: '12px', height: '12px', flexShrink: 0 }}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );

  return (
    <span
      data-ui-theme={theme}
      className={`inline-flex items-center font-ui select-none ${sizeStyles[size]} ${
        (isPixelSignal ? psVariantStyles : legacyVariantStyles)[variant]
      } ${className}`}
      {...props}
    >
      {variant === 'verified' && (icon || defaultVerifiedIcon)}
      {variant !== 'verified' && icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
