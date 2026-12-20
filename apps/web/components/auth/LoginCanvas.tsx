import React from 'react';
import { PixelSignalField } from '../pixel-signal/PixelSignalField';
import { PixelSignalMark } from '../pixel-signal/PixelSignalMark';

export interface LoginCanvasProps {
  children: React.ReactNode;
}

/**
 * Pixel Signal Corner Staircase Accent (exclusive to primary /login sign-in frame).
 * Renders an even 4px-grid cyan/cobalt pixel staircase at top-left and bottom-right
 * corners with a fully transparent backdrop so the ambient PixelSignalField shows
 * cleanly outside the stepped cutout.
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
        isTopLeft ? 'top-0 left-0' : 'bottom-0 right-0 rotate-180'
      }`}
    >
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

const LOGIN_PANEL_CLIP_PATH =
  'polygon(0 28px, 2px 24px, 2px 18px, 6px 14px, 10px 10px, 14px 6px, 18px 2px, 24px 2px, 28px 0, 100% 0, 100% calc(100% - 28px), calc(100% - 2px) calc(100% - 24px), calc(100% - 2px) calc(100% - 18px), calc(100% - 6px) calc(100% - 14px), calc(100% - 10px) calc(100% - 10px), calc(100% - 14px) calc(100% - 6px), calc(100% - 18px) calc(100% - 2px), calc(100% - 24px) calc(100% - 2px), calc(100% - 28px) 100%, 0 100%)';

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
        className="absolute inset-0"
      />

      {/* Restrained Edge Depth Vignette Keeping Form, Top Nav & Headline High-Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,10,21,0.52)_0%,transparent_96px),radial-gradient(60%_75%_at_76%_52%,rgba(6,10,21,0.55),transparent_72%)]"
      />

      {/* Main Two-Column Composition */}
      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-12 xl:px-16 py-4 sm:py-5 lg:py-2 xl:py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-8 items-center">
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
            className="relative w-full max-w-[540px] lg:max-w-[560px] p-5 sm:p-6 lg:p-6 xl:p-7 drop-shadow-[0_0_24px_rgba(22,119,242,0.12)]"
          >
            {/* Stepped-cutout translucent glassmorphic card background (zero opaque corner patches) */}
            <div
              aria-hidden="true"
              style={{
                clipPath: LOGIN_PANEL_CLIP_PATH,
                WebkitBackdropFilter: 'blur(20px) saturate(140%)',
                backdropFilter: 'blur(20px) saturate(140%)',
                boxShadow:
                  'inset 0 1px 0 rgba(241, 245, 251, 0.14), inset 0 -1px 0 rgba(53, 200, 244, 0.08)',
              }}
              className="pointer-events-none absolute inset-0 rounded-tr-[16px] rounded-bl-[16px] bg-[linear-gradient(145deg,rgba(14,24,48,0.68)_0%,rgba(6,12,26,0.58)_100%)]"
            />

            {/* Frame perimeter that stops flush at top-left & bottom-right pixel staircases */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <span className="absolute top-0 left-[28px] right-[16px] h-px bg-[#2C6EC4]/65" />
              <span className="absolute right-0 top-[16px] bottom-[28px] w-px bg-[#2C6EC4]/65" />
              <span className="absolute bottom-0 left-[16px] right-[28px] h-px bg-[#2C6EC4]/65" />
              <span className="absolute left-0 top-[28px] bottom-[16px] w-px bg-[#2C6EC4]/65" />
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="absolute top-0 right-0"
              >
                <path
                  d="M 0 0.5 A 15.5 15.5 0 0 1 15.5 16"
                  stroke="rgba(44, 110, 196, 0.65)"
                  strokeWidth="1"
                />
              </svg>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="absolute bottom-0 left-0"
              >
                <path
                  d="M 0.5 0 A 15.5 15.5 0 0 0 16 15.5"
                  stroke="rgba(44, 110, 196, 0.65)"
                  strokeWidth="1"
                />
              </svg>
            </div>

            <SteppedPixelCorner position="top-left" />
            <SteppedPixelCorner position="bottom-right" />
            <div className="relative z-10">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
