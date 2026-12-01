import React, { forwardRef } from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  theme?: 'legacy' | 'pixel-signal';
  variant?:
    | 'primary'
    | 'secondary'
    | 'quiet'
    | 'tertiary'
    | 'ghost'
    | 'destructive'
    | 'icon-only'
    | 'warm';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/**
 * SayMyName Shared Button Component
 * - Default `theme="legacy"` preserves existing Mineral Night page surfaces verbatim.
 * - `theme="pixel-signal"` applies validated Interactive Cobalt (#1263CC), deep navy surfaces
 *   (#14213A), accessible borders (#48699B), and high-visibility .ps-focus-ring states.
 * - Strictly 8px control radii (6px compact sm in legacy), zero decorative arrows or glows.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      theme = 'legacy',
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      className = '',
      disabled,
      ...props
    },
    ref,
  ) => {
    const isPixelSignal = theme === 'pixel-signal';

    const baseStyles = isPixelSignal
      ? 'inline-flex items-center justify-center font-medium font-ui transition-all duration-120 ease-out select-none ps-focus-ring disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]'
      : 'inline-flex items-center justify-center font-medium font-ui transition-all duration-120 ease-out select-none focus-visible:outline-2 focus-visible:outline-iris focus-visible:outline-offset-3 disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]';

    const legacySizeStyles: Record<'sm' | 'md' | 'lg', string> = {
      sm: 'min-h-[40px] px-3.5 text-[13px] gap-1.5 rounded-[6px]',
      md: 'min-h-[44px] h-11 sm:h-12 px-5 text-sm gap-2 rounded-[8px]',
      lg: 'min-h-[48px] h-12 px-6 text-base gap-2.5 rounded-[8px]',
    };

    const psSizeStyles: Record<'sm' | 'md' | 'lg', string> = {
      sm: 'min-h-[40px] h-10 px-3.5 text-[13px] gap-1.5 rounded-[8px]',
      md: 'min-h-[46px] h-[46px] sm:h-12 px-5 text-sm gap-2 rounded-[8px]',
      lg: 'min-h-[48px] h-12 px-6 text-base gap-2.5 rounded-[8px]',
    };

    const legacyVariantStyles: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-iris text-stage hover:bg-[#9692D6] active:bg-[#7772B5] shadow-sm font-semibold',
      secondary:
        'bg-iron text-chalk border border-edge hover:bg-slate hover:border-[#465261] active:bg-[#202730]',
      quiet:
        'bg-transparent text-silver hover:text-chalk hover:bg-slate/40 active:bg-slate/70',
      tertiary:
        'bg-transparent text-silver hover:text-chalk hover:bg-coal active:bg-iron',
      ghost:
        'bg-transparent text-silver hover:text-chalk hover:bg-slate/40 active:bg-slate/70',
      destructive:
        'bg-[#301618] text-danger border border-danger/40 hover:bg-[#421C20] hover:border-danger active:bg-[#241012]',
      'icon-only':
        'bg-iron text-silver border border-edge hover:text-chalk hover:bg-slate !min-w-[44px] !min-h-[44px] !p-0 aspect-square',
      warm:
        'bg-ember text-stage hover:bg-[#EAA07D] active:bg-[#CF7852] font-semibold',
    };

    const psVariantStyles: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white font-semibold border border-[#1263CC]',
      secondary:
        'bg-[#14213A] hover:bg-[#1B2C49] active:bg-[#223659] text-[#F1F5FB] border border-[#48699B] hover:border-[#6489C4]',
      quiet:
        'bg-transparent text-[#B6C3D6] hover:text-[#F1F5FB] hover:bg-[#14213A] active:bg-[#1B2C49]',
      tertiary:
        'bg-transparent text-[#B6C3D6] hover:text-[#F1F5FB] hover:bg-[#0D172A] active:bg-[#14213A]',
      ghost:
        'bg-transparent text-[#B6C3D6] hover:text-[#F1F5FB] hover:bg-[#14213A] active:bg-[#1B2C49]',
      destructive:
        'bg-[#34161D] hover:bg-[#491E28] active:bg-[#260F15] text-[#F07878] border border-[#F07878]/45 hover:border-[#F07878]',
      'icon-only':
        'bg-[#14213A] hover:bg-[#1B2C49] active:bg-[#223659] text-[#B6C3D6] hover:text-[#F1F5FB] border border-[#2B4266] hover:border-[#48699B] !min-w-[44px] !min-h-[44px] !w-11 !h-11 !p-0 aspect-square',
      warm:
        'bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white font-semibold border border-[#EB37A8]/70',
    };

    const sizeClass =
      variant === 'icon-only'
        ? 'rounded-[8px] text-sm'
        : (isPixelSignal ? psSizeStyles : legacySizeStyles)[size];
    const variantClass = (isPixelSignal ? psVariantStyles : legacyVariantStyles)[variant];

    return (
      <button
        ref={ref}
        data-ui-theme={theme}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={`${baseStyles} ${sizeClass} ${variantClass} ${className}`}
        {...props}
      >
        {isLoading ? (
          <span className="inline-flex items-center gap-2">
            <svg
              className="animate-spin motion-reduce:animate-none h-4 w-4 text-current"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            {variant !== 'icon-only' && <span>Processing...</span>}
          </span>
        ) : (
          <>
            {leftIcon && <span className="shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="shrink-0">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
