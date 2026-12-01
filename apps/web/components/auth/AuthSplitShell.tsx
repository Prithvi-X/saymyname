import React from 'react';
import { PixelSignalField } from '../pixel-signal/PixelSignalField';
import { PixelSignalMark } from '../pixel-signal/PixelSignalMark';

export interface AuthSplitShellProps {
  /**
   * `split`: Two-column desktop hero/signal panel + compact mobile header + primary panel.
   * `quiet`: Calm centered layout for password recovery / single-focus security tasks.
   */
  variant?: 'split' | 'quiet';
  headline?: React.ReactNode;
  subheadline?: string;
  footerNote?: string;
  children: React.ReactNode;
}

/**
 * AuthSplitShell — Pixel Signal authentication & recovery surface architecture.
 * Deep navy canvas (#070B16), PixelSignalField backdrop, strict 12px outer surface framing,
 * and zero decorative arrows or third-party OAuth chrome.
 */
export const AuthSplitShell: React.FC<AuthSplitShellProps> = ({
  variant = 'split',
  headline = (
    <>
      Two identities.
      <br />
      One quiet interval.
    </>
  ),
  subheadline = 'Verified 18+ adults enrolled across the four official IIT Madras non-campus BS programme families. Independent and privacy-first.',
  footerNote = 'Independent community platform for verified IITM BS learners. Not owned, endorsed, or operated by IIT Madras.',
  children,
}) => {
  if (variant === 'quiet') {
    return (
      <div className="relative flex-1 min-h-full flex flex-col items-center justify-center px-4 py-10 sm:py-16 bg-[#070B16] overflow-x-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-75"
        >
          <PixelSignalField
            variant="ambient"
            intensity="low"
            pixelScale="medium"
            pinkAccent="none"
            motion="static"
          />
        </div>

        <div className="relative z-10 w-full max-w-[440px]">
          <div className="rounded-[12px] bg-[#0D172A]/95 border border-[#2B4266] p-6 sm:p-8 shadow-[0_20px_48px_rgba(3,7,18,0.65)]">
            {children}
          </div>
          {footerNote ? (
            <p className="mt-4 text-center text-[11px] leading-relaxed text-[#8797B0] px-2">
              {footerNote}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-h-full bg-[#070B16] overflow-x-clip">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
        {/* Compact Mobile Identity Strip (< lg): keeps Sign In controls cleanly above the fold */}
        <div className="lg:hidden mb-5 flex items-center gap-3 px-1">
          <div className="shrink-0 w-10 h-10 rounded-[10px] bg-[#0A1430] border border-[#2B4266] flex items-center justify-center">
            <PixelSignalMark variant="compact" size={24} centerTone="rose" decorative />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8CE7FF]">
              Member Access · 18+ IITM BS
            </p>
            <h1 className="text-[18px] font-display font-bold leading-tight text-[#F1F5FB] truncate">
              Two identities. One quiet interval.
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          {/* Desktop Pixel Signal Brand Canvas (>= lg) */}
          <aside className="hidden lg:flex lg:col-span-6 relative rounded-[12px] bg-[#0A1430] border border-[#2B4266] overflow-hidden p-10 flex-col justify-between lg:min-h-[440px]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <PixelSignalField
                variant="auth"
                intensity="medium"
                pixelScale="medium"
                pinkAccent="subtle"
                motion="static"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B16]/90 via-[#070B16]/25 to-transparent" />
            </div>

            <div className="relative z-10 flex items-center gap-3">
              <PixelSignalMark variant="color" size={44} centerTone="rose" decorative />
              <div>
                <span className="block text-[11px] font-mono uppercase tracking-[0.18em] text-[#8CE7FF]">
                  The Interval
                </span>
                <span className="block text-[13px] font-medium text-[#B6C3D6]">
                  Verified IITM BS Cohort
                </span>
              </div>
            </div>

            <div className="relative z-10 space-y-4 max-w-md">
              <h1 className="text-[36px] xl:text-[40px] font-display font-bold leading-[1.12] tracking-[-0.02em] text-[#F1F5FB]">
                {headline}
              </h1>
              <p className="text-[14px] leading-relaxed text-[#B6C3D6]">
                {subheadline}
              </p>
              <div className="pt-2 border-t border-[#2B4266]/80 grid grid-cols-2 gap-4 text-[12px] text-[#8797B0]">
                <div>
                  <span className="block text-[#F1F5FB] font-medium mb-0.5">Mutual Consent</span>
                  Messages open only after mutual match.
                </div>
                <div>
                  <span className="block text-[#F1F5FB] font-medium mb-0.5">Private Verification</span>
                  Student email &amp; 18+ check never shown publicly.
                </div>
              </div>
            </div>
          </aside>

          {/* Right Action Panel */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="rounded-[12px] bg-[#0D172A] border border-[#2B4266] p-6 sm:p-8 shadow-[0_20px_48px_rgba(3,7,18,0.65)]">
              {children}
            </div>
            {footerNote ? (
              <p className="mt-4 text-[11px] leading-relaxed text-[#8797B0] px-1">
                {footerNote}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
