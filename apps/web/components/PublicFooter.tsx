'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { shouldShowPublicFooter } from '../lib/shell-routes';
import type { LivingFieldUserPref } from '../lib/living-field-config';
import { Logo } from './brand/Logo';
import { useLivingField } from './pixel-signal/LivingFieldContext';

const EFFECT_PREF_OPTIONS: ReadonlyArray<{ id: LivingFieldUserPref; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'full', label: 'Full' },
  { id: 'quiet', label: 'Quiet' },
];

export interface PublicFooterProps {
  supportEmail?: string | null;
  editorialEnabled?: boolean;
}

/**
 * SayMyName Production Public Footer — Pixel Signal Grounded Editorial Footer
 *
 * Rendered exclusively on eligible public website routes as a normal flex-column
 * document-flow block (`shrink-0`, never fixed/absolute, zero detached top margin).
 */
export default function PublicFooter({
  supportEmail = null,
  editorialEnabled = false,
}: PublicFooterProps) {
  const pathname = usePathname() || '/';
  const livingField = useLivingField();

  if (!shouldShowPublicFooter(pathname)) {
    return null;
  }

  const showHowItWorks = editorialEnabled || pathname === '/';

  return (
    <footer
      data-testid="production-public-footer"
      className="w-full shrink-0 bg-[#050812] bg-[radial-gradient(58%_90%_at_50%_0%,rgba(22,119,242,0.09),transparent_72%)] font-ui overflow-x-clip"
    >
      {/* Fine fading horizon hairline anchored by a centered Pixel Signal 3-pixel cluster */}
      <div aria-hidden="true" className="w-full flex items-center">
        <div className="flex-1 h-px bg-[linear-gradient(90deg,transparent_0%,rgba(44,110,196,0.55)_75%,rgba(53,200,244,0.85)_100%)]" />
        <div className="shrink-0 flex items-center gap-1.5 px-3">
          <span className="w-[5px] h-[5px] bg-[#35C8F4]/90" />
          <span className="w-[6px] h-[6px] bg-[#EB37A8]/95 shadow-[0_0_10px_rgba(235,55,168,0.65)]" />
          <span className="w-[5px] h-[5px] bg-[#35C8F4]/90" />
        </div>
        <div className="flex-1 h-px bg-[linear-gradient(90deg,rgba(53,200,244,0.85)_0%,rgba(44,110,196,0.55)_25%,transparent_100%)]" />
      </div>

      <div className="container-app pt-12 sm:pt-14 pb-8 grid grid-cols-1 md:grid-cols-12 gap-9 md:gap-8 items-start">
        <div className="md:col-span-6 flex flex-col gap-3.5 min-w-0">
          <Logo
            href="/"
            size="sm"
            brandSystem="pixel-signal"
            markVariant="compact"
            centerTone="rose"
            ariaLabel="SayMyName home"
          />
          <p className="text-[13px] text-[#B6C3D6] leading-relaxed max-w-sm">
            An independent dating-first space for verified adults (18+) currently enrolled in
            the four approved IIT Madras non-campus BS programme families.
          </p>
          <p className="text-[11.5px] text-[#647896] leading-relaxed max-w-md">
            Independent platform. SayMyName.in is not owned, endorsed, operated by, or
            officially affiliated with IIT Madras.
          </p>
        </div>

        <nav
          aria-label="Platform and Access"
          className="md:col-span-3 flex flex-col gap-1 text-[13px]"
        >
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#6BB5FF] mb-2">
            Platform &amp; Access
          </p>
          {showHowItWorks && (
            <a
              href={pathname === '/' ? '#how-it-works' : '/#how-it-works'}
              className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
            >
              How It Works
            </a>
          )}
          <Link
            href="/eligibility"
            className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Eligibility
          </Link>
          <Link
            href="/safety"
            className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Safety
          </Link>
          <Link
            href="/login"
            className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Sign In
          </Link>
          <Link
            href="/onboarding"
            className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Sign Up
          </Link>
        </nav>

        <nav
          aria-label="Governance and Support"
          className="md:col-span-3 flex flex-col gap-1 text-[13px]"
        >
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#6BB5FF] mb-2">
            Governance &amp; Support
          </p>
          <Link
            href="/privacy"
            className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Terms
          </Link>
          <Link
            href="/support"
            className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Support
          </Link>
          {supportEmail ? (
            <a
              href={`mailto:${supportEmail}`}
              className="min-h-[36px] md:min-h-[32px] inline-flex items-center text-[#8CE7FF] hover:text-[#F1F5FB] transition-colors break-all ps-focus-ring rounded-[4px]"
            >
              {supportEmail}
            </a>
          ) : (
            <span className="text-[11.5px] text-[#647896] pt-1.5 leading-relaxed">
              Support details published on the Support page.
            </span>
          )}
        </nav>
      </div>

      {/* Whisper-quiet editorial typographic signature flanked by subtle Pixel Signal clusters */}
      <div
        aria-hidden="true"
        className="container-app select-none pointer-events-none pt-2 pb-5 flex items-center justify-center gap-4 sm:gap-8 overflow-hidden"
      >
        <svg
          width="48"
          height="32"
          viewBox="0 0 48 32"
          fill="none"
          className="hidden sm:block shrink-0 opacity-65"
        >
          <rect x="0" y="22" width="6" height="6" fill="#1677F2" fillOpacity="0.45" />
          <rect x="10" y="14" width="6" height="6" fill="#35C8F4" fillOpacity="0.55" />
          <rect x="20" y="22" width="5" height="5" fill="#6BB5FF" fillOpacity="0.35" />
          <rect x="28" y="8" width="7" height="7" fill="#35C8F4" fillOpacity="0.6" />
          <rect x="38" y="18" width="5" height="5" fill="#1677F2" fillOpacity="0.45" />
        </svg>
        <p className="font-display font-bold tracking-[-0.045em] leading-[0.88] text-[clamp(3rem,10.5vw,8rem)] text-transparent bg-clip-text bg-[linear-gradient(180deg,rgba(241,245,251,0.075)_0%,rgba(53,200,244,0.018)_100%)] text-center whitespace-nowrap">
          SayMyName.
        </p>
        <svg
          width="48"
          height="32"
          viewBox="0 0 48 32"
          fill="none"
          className="hidden sm:block shrink-0 opacity-65"
        >
          <rect x="42" y="22" width="6" height="6" fill="#EB37A8" fillOpacity="0.42" />
          <rect x="32" y="14" width="6" height="6" fill="#FF7CC9" fillOpacity="0.5" />
          <rect x="22" y="22" width="5" height="5" fill="#EB37A8" fillOpacity="0.3" />
          <rect x="12" y="8" width="7" height="7" fill="#FF7CC9" fillOpacity="0.48" />
          <rect x="4" y="18" width="5" height="5" fill="#C9288F" fillOpacity="0.38" />
        </svg>
      </div>

      {/* Fine bottom bar */}
      <div className="w-full h-px bg-[linear-gradient(90deg,transparent_0%,rgba(43,66,102,0.5)_25%,rgba(43,66,102,0.5)_75%,transparent_100%)]" />
      <div className="container-app py-5 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 text-xs text-[#647896] leading-relaxed">
        <span>&copy; {new Date().getFullYear()} SayMyName.in — Phase 1 Non-Campus BS Cohort</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[#647896]">18+ &amp; IITM BS verified community</span>
          {livingField && (
            <div
              role="group"
              aria-label="Visual effects preference"
              data-testid="effects-pref-toggle"
              className="inline-flex items-center rounded-[7px] border border-[#6BB5FF]/25 bg-[#0E1830]/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(241,245,251,0.08)] p-0.5 gap-0.5"
            >
              <span className="pl-2.5 pr-1.5 text-[11px] font-mono uppercase tracking-[0.08em] text-[#647896] select-none">
                Effects
              </span>
              {EFFECT_PREF_OPTIONS.map((opt) => {
                const active = livingField.userPref === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => livingField.setUserPref(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-[11.5px] font-medium transition-colors ps-focus-ring ${
                      active
                        ? 'bg-[#1677F2]/25 text-[#F1F5FB] border border-[#35C8F4]/55'
                        : 'text-[#8797B0] hover:text-[#F1F5FB] border border-transparent'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="w-[4px] h-[4px] bg-[#35C8F4]"
                      />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
