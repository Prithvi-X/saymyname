'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PixelSignalLockup } from '../PixelSignalMark';
import { usePrototypeChrome } from './PrototypeChromeContext';

function withMode(href: string, isPresentation: boolean): string {
  return isPresentation ? `${href}?mode=presentation` : href;
}

export interface PixelSignalPublicHeaderProps {
  activePage?: 'home' | 'login' | 'signup' | 'eligibility' | 'safety';
  className?: string;
}

/**
 * Pixel Signal Public Header Prototype
 * - Minimal horizontal navigation (Logo + Eligibility + Safety + Sign In + Sign Up)
 * - Active page indicator line in Electric Blue / Accent Blue
 * - Responsive mobile menu toggle aligned strictly at `< md` (768px) — fixing old `sm` mismatch
 */
export const PixelSignalPublicHeader: React.FC<PixelSignalPublicHeaderProps> = ({
  activePage = 'home',
  className = '',
}) => {
  const { isPresentation } = usePrototypeChrome();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className={`border-b border-[#2B4266]/80 bg-[#0A1430]/90 font-ui relative z-20 ${className}`}
    >
      <div className="ps-container-wide h-[68px] flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href={withMode('/__dev/pixel-signal/prototypes/home', isPresentation)}
          className="inline-flex items-center shrink-0 rounded-[6px] ps-focus-ring"
          aria-label="SayMyName Pixel Signal Prototype Home"
        >
          <PixelSignalLockup markVariant="color" size="sm" centerTone="rose" />
        </Link>

        {/* Desktop Nav Links (md+) */}
        <nav
          aria-label="Prototype Public Navigation"
          className="hidden md:flex items-center gap-7 h-full"
        >
          <Link
            href="/eligibility"
            className={`relative h-full inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap ps-focus-ring ${
              activePage === 'eligibility'
                ? 'text-[#F1F5FB] font-semibold'
                : 'text-[#B6C3D6] hover:text-[#F1F5FB]'
            }`}
          >
            Eligibility
            {activePage === 'eligibility' && (
              <span aria-hidden="true" className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1677F2]" />
            )}
          </Link>
          <Link
            href="/safety"
            className={`relative h-full inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap ps-focus-ring ${
              activePage === 'safety'
                ? 'text-[#F1F5FB] font-semibold'
                : 'text-[#B6C3D6] hover:text-[#F1F5FB]'
            }`}
          >
            Safety
            {activePage === 'safety' && (
              <span aria-hidden="true" className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1677F2]" />
            )}
          </Link>
        </nav>

        {/* Desktop Actions (md+) */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <Link
            href={withMode('/__dev/pixel-signal/prototypes/login', isPresentation)}
            aria-current={activePage === 'login' ? 'page' : undefined}
            className={`min-h-[40px] px-4 inline-flex items-center justify-center rounded-[8px] text-sm font-medium transition-colors ps-focus-ring ${
              activePage === 'login'
                ? 'bg-[#14213A] text-[#F1F5FB] border border-[#6489C4]'
                : 'text-[#B6C3D6] border border-[#2B4266] hover:bg-[#14213A] hover:text-[#F1F5FB]'
            }`}
          >
            Sign In
          </Link>
          <Link
            href={withMode('/__dev/pixel-signal/prototypes/onboarding', isPresentation)}
            aria-current={activePage === 'signup' ? 'page' : undefined}
            className={`min-h-[40px] px-4 inline-flex items-center justify-center rounded-[8px] text-sm font-semibold transition-colors ps-focus-ring ${
              activePage === 'signup'
                ? 'bg-[#0F56B5] text-white ring-2 ring-[#5CB8FF]'
                : 'bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white'
            }`}
          >
            Sign Up
          </Link>
        </div>

        {/* Mobile Menu Trigger (< md) — never shares width with desktop action pair */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="ps-public-mobile-menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] border border-[#48699B] bg-[#0D172A] text-[#F1F5FB] ps-focus-ring"
        >
          {menuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Responsive Mobile Navigation Panel */}
      {menuOpen && (
        <div
          id="ps-public-mobile-menu"
          className="md:hidden border-t border-[#2B4266] bg-[#070B16] px-4 py-4 flex flex-col gap-2"
        >
          <Link
            href="/eligibility"
            onClick={() => setMenuOpen(false)}
            className="min-h-[44px] px-3 rounded-[8px] flex items-center text-sm font-medium text-[#B6C3D6] hover:bg-[#14213A] hover:text-[#F1F5FB]"
          >
            Eligibility Guide
          </Link>
          <Link
            href="/safety"
            onClick={() => setMenuOpen(false)}
            className="min-h-[44px] px-3 rounded-[8px] flex items-center text-sm font-medium text-[#B6C3D6] hover:bg-[#14213A] hover:text-[#F1F5FB]"
          >
            Safety &amp; Consent
          </Link>
          <div className="pt-2 border-t border-[#2B4266] grid grid-cols-2 gap-2.5">
            <Link
              href="/__dev/pixel-signal/prototypes/login"
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] rounded-[8px] border border-[#48699B] bg-[#0D172A] text-[#F1F5FB] text-sm font-medium flex items-center justify-center"
            >
              Sign In
            </Link>
            <Link
              href="/__dev/pixel-signal/prototypes/onboarding"
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] rounded-[8px] bg-[#1263CC] text-white text-sm font-semibold flex items-center justify-center"
            >
              Sign Up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
