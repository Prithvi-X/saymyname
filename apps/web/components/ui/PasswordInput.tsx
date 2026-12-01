'use client';

import React, { forwardRef, useState } from 'react';
import { Input, type InputProps } from './Input';

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'rightAction'> {
  defaultVisible?: boolean;
}

/**
 * SayMyName Accessible PasswordInput
 * Wraps shared Input with a WCAG 44x44px keyboard-accessible visibility toggle.
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ defaultVisible = false, theme = 'legacy', disabled, className = '', ...props }, ref) => {
    const [visible, setVisible] = useState(defaultVisible);
    const isPixelSignal = theme === 'pixel-signal';

    return (
      <Input
        ref={ref}
        theme={theme}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        className={className}
        rightAction={
          <button
            type="button"
            disabled={disabled}
            onClick={() => setVisible((prev) => !prev)}
            aria-pressed={visible}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[6px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              isPixelSignal
                ? 'text-[#B6C3D6] hover:text-[#F1F5FB] ps-focus-ring'
                : 'text-silver hover:text-chalk focus-visible:outline-2 focus-visible:outline-iris'
            }`}
          >
            {visible ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        }
        {...props}
      />
    );
  },
);

PasswordInput.displayName = 'PasswordInput';
