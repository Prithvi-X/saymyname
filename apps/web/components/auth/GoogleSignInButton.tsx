'use client';

import React from 'react';

export interface GoogleSignInButtonProps {
  label?:
    | 'Sign in with Google'
    | 'Continue with Google'
    | 'Continue with IITM Google'
    | 'Connect Google Account';
  onClick?: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  testId?: string;
}

/**
 * Official Dark-Theme Google Identity Sign-In Button (#131314 surface, #8E918F border,
 * #E3E3E3 text, unmodified official 4-color Google "G" emblem) integrated to sit cleanly
 * below SayMyName's primary Cobalt Signal Blue CTA.
 */
export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  label = 'Sign in with Google',
  onClick,
  isLoading = false,
  disabled = false,
  type = 'button',
  testId = 'google-oauth-btn',
}) => {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      data-testid={testId}
      onClick={onClick}
      disabled={isDisabled}
      aria-busy={isLoading}
      className="group relative w-full h-[44px] inline-flex items-center justify-center gap-3 rounded-[10px] border border-[#8E918F] bg-[#131314] hover:bg-[#1E1F20] active:bg-[#28292A] px-4 text-[14px] font-medium tracking-[0.01em] text-[#E3E3E3] transition-colors disabled:opacity-60 disabled:cursor-not-allowed ps-focus-ring"
    >
      <span className="shrink-0 w-5 h-5 inline-flex items-center justify-center" aria-hidden="true">
        <svg
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          width="20"
          height="20"
          className="block"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
          <path fill="none" d="M0 0h48v48H0z" />
        </svg>
      </span>
      <span>{isLoading ? 'Redirecting to Google...' : label}</span>
    </button>
  );
};
