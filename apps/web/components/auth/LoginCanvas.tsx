import React from 'react';
import { PixelSignalField } from '../pixel-signal/PixelSignalField';
import { PixelSignalMark } from '../pixel-signal/PixelSignalMark';

export interface LoginCanvasProps {
  children: React.ReactNode;
}

/**
 * Pixel Signal Corner Staircase Accent (exclusive to primary /login sign-in frame).
 * Masks the underlying rounded border curve behind an opaque stroke and draws an
 * even 4px-grid cyan/cobalt pixel staircase at top-left and bottom-right corners.
 */
function SteppedPixelCorner({ position }: { position: 'top-left' | 'bottom-right' }) {
  const isTopLeft = position === 'top-left';
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      className={`pointer-events-none select-none absolute z-20 ${
        isTopLeft ? '-top-[2px] -left-[2px]' : '-bottom-[2px] -right-[2px] rotate-180'
      }`}
    >
      {/* Mask underlying 16px rounded border curve cleanly so no arc peeks outside steps */}
      <path
        d="M 2 28 V 18 A 16 16 0 0 1 18 2 H 28"
        stroke="#060A15"
        strokeWidth="6"
        strokeLinecap="square"
      />
      {/* Outer/inner clean corner fills preventing background bleed behind grid */}
      <path d="M 0 0 H 18 C 8 0 0 8 0 18 Z" fill="#060A15" />

      {/* Symmetrical 4px orthographic stepped pixel staircase */}
      <rect x="24" y="0" width="4" height="4" fill="#2C6EC4" />
      <rect x="20" y="0" width="4" height="4" fill="#1677F2" />
      <rect x="16" y="0" width="4" height="4" fill="#35C8F4" />

      <rect x="12" y="4" width="4" height="4" fill="#6BB5FF" />
      <rect x="16" y="4" width="4" height="4" fill="#1677F2" />

      <rect x="8" y="8" width="4" height="4" fill="#35C8F4" />
      <rect x="12" y="8" width="4" height="4" fill="#1249A8" />

      <rect x="4" y="12" width="4" height="4" fill="#35C8F4" />
      <rect x="8" y="12" width="4" height="4" fill="#1677F2" />

      <rect x="0" y="16" width="4" height="4" fill="#35C8F4" />
      <rect x="4" y="16" width="4" height="4" fill="#1249A8" />

      <rect x="0" y="20" width="4" height="4" fill="#1677F2" />
      <rect x="0" y="24" width="4" height="4" fill="#2C6EC4" />
    </svg>
  );
}

/**
 * LoginCanvas — Scoped full-bleed Pixel Signal composition exclusively for /login.
 *
 * Preserves the original art-directed layout without altering AuthSplitShell for
 * /forgot-password or /reset-password:
 * - Full-bleed dark canvas spanning seamlessly behind the top navigation bar.
 * - Unboxed left editorial composition: prominent PixelSignalMark + 2-line headline.
 * - Right atmospheric sign-in surface with fine cyan/cobalt rim and opposite stepped pixel corners.
 */
export const LoginCanvas: React.FC<LoginCanvasProps> = ({ children }) => {
  return (
    <div
      data-testid="login-fullbleed-canvas"
      className="relative flex-1 min-h-full -mt-[64px] md:-mt-[68px] pt-[64px] md:pt-[68px] bg-[#060A15] text-[#F1F5FB] overflow-x-clip flex flex-col justify-center"
    >
      {/* Unified Full-Page Pixel Light Field */}
      <PixelSignalField
        variant="auth"
        intensity="medium"
        pixelScale="mixed"
        pinkAccent="default"
        motion="static"
        className="absolute inset-0"
      />

      {/* Restrained Edge Depth Vignette Keeping Form, Top Nav & Headline High-Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,10,21,0.52)_0%,transparent_96px),radial-gradient(60%_75%_at_76%_52%,rgba(6,10,21,0.55),transparent_72%)]"
      />

      {/* Main Two-Column Composition */}
      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-12 xl:px-16 py-6 sm:py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-8 items-center">
        {/* Left Unboxed Visual Brand Composition */}
        <section
          aria-label="SayMyName brand introduction"
          data-testid="login-brand-region"
          className="lg:col-span-6 flex flex-col items-start gap-4 sm:gap-5 lg:gap-6 min-w-0 lg:pr-4"
        >
          <div className="lg:hidden">
            <PixelSignalMark
              variant="color"
              size={46}
              centerTone="rose"
              decorative
              className="drop-shadow-[0_0_14px_rgba(53,200,244,0.34)]"
            />
          </div>
          <div className="hidden lg:block">
            <PixelSignalMark
              variant="color"
              size={72}
              centerTone="rose"
              decorative
              className="drop-shadow-[0_0_20px_rgba(53,200,244,0.38)]"
            />
          </div>

          <h1 className="font-display font-bold text-[1.95rem] sm:text-[2.45rem] lg:text-[3.2rem] xl:text-[3.5rem] leading-[1.08] tracking-[-0.025em] text-[#F1F5FB]">
            Two identities.
            <br />
            One quiet interval.
          </h1>
        </section>

        {/* Right Atmospheric Sign-In Frame */}
        <div className="lg:col-span-6 w-full flex justify-center lg:justify-end">
          <div
            data-testid="login-form-panel"
            className="relative w-full max-w-[540px] lg:max-w-[580px] rounded-[16px] bg-[#070E20]/[0.92] border border-[#2C6EC4]/65 p-6 sm:p-10 lg:p-11 shadow-[0_0_48px_rgba(22,119,242,0.12),inset_0_1px_0_rgba(107,181,255,0.18)]"
          >
            <SteppedPixelCorner position="top-left" />
            <SteppedPixelCorner position="bottom-right" />
            <div className="relative z-10">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
