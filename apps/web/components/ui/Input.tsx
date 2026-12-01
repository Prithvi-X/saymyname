'use client';

import React, { forwardRef, useId } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  theme?: 'legacy' | 'pixel-signal';
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Interactive right control (such as a 44x44px password toggle). Reserves generous right padding. */
  rightAction?: React.ReactNode;
}

/**
 * SayMyName Shared Input Component
 * - Default `theme="legacy"` preserves Mineral Night forms verbatim.
 * - `theme="pixel-signal"` uses #070B16 void surface, #6489C4 accessible border, #5CB8FF focus,
 *   distinguishable placeholder (#8797B0), read-only styling (#0A1430), and #F07878 error states.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      theme = 'legacy',
      label,
      helperText,
      error,
      leftIcon,
      rightIcon,
      rightAction,
      id,
      className = '',
      disabled,
      readOnly,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;
    const isPixelSignal = theme === 'pixel-signal';

    const labelClass = isPixelSignal
      ? 'text-[13px] font-medium text-[#B6C3D6] select-none'
      : 'text-[13px] font-medium text-silver select-none';

    const iconClass = isPixelSignal ? 'text-[#8797B0]' : 'text-ash';

    const surfaceBorderClass = isPixelSignal
      ? error
        ? 'bg-[#070B16] text-[#F1F5FB] placeholder-[#8797B0] rounded-[8px] border-[#F07878] focus:border-[#F07878] focus:ring-1 focus:ring-[#F07878]'
        : 'bg-[#070B16] text-[#F1F5FB] placeholder-[#8797B0] rounded-[8px] border-[#6489C4] hover:border-[#85A6DA] focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF]'
      : error
        ? 'bg-coal text-chalk placeholder-ash/80 rounded-[6px] border-danger focus:border-danger focus:ring-1 focus:ring-danger'
        : 'bg-coal text-chalk placeholder-ash/80 rounded-[6px] border-edge hover:border-[#45505E] focus:border-iris focus:ring-1 focus:ring-iris';

    const disabledReadOnlyClass = isPixelSignal
      ? 'disabled:bg-[#0D172A] disabled:border-[#2B4266] disabled:text-[#8797B0] disabled:cursor-not-allowed read-only:bg-[#0A1430] read-only:border-[#2B4266] read-only:text-[#B6C3D6] read-only:cursor-default'
      : 'disabled:bg-iron/50 disabled:border-edge/50 disabled:text-ash disabled:cursor-not-allowed read-only:bg-iron/30 read-only:text-silver read-only:cursor-default';

    const rightPad = rightAction ? 'pr-12' : rightIcon ? 'pr-10' : 'pr-3.5';

    return (
      <div className="w-full flex flex-col gap-1.5 text-left" data-ui-theme={theme}>
        {label && (
          <label htmlFor={inputId} className={labelClass}>
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className={`absolute left-3.5 pointer-events-none shrink-0 ${iconClass}`}>
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={`w-full h-12 border transition-colors duration-120 font-ui text-sm focus-visible:outline-none ${
              leftIcon ? 'pl-10' : 'pl-3.5'
            } ${rightPad} ${surfaceBorderClass} ${disabledReadOnlyClass} ${className}`}
            {...props}
          />

          {rightAction ? (
            <div className="absolute right-1 shrink-0 flex items-center">{rightAction}</div>
          ) : rightIcon ? (
            <div className={`absolute right-3.5 shrink-0 flex items-center ${iconClass}`}>
              {rightIcon}
            </div>
          ) : null}
        </div>

        {error ? (
          <p
            id={errorId}
            className={`text-xs font-medium flex items-center gap-1 mt-0.5 ${
              isPixelSignal ? 'text-[#F07878]' : 'text-danger'
            }`}
            role="alert"
          >
            <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            {error}
          </p>
        ) : helperText ? (
          <p
            id={helperId}
            className={`text-xs mt-0.5 ${isPixelSignal ? 'text-[#8797B0]' : 'text-ash'}`}
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
