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
 * SayMyName Production Public Footer — Pixel Signal Phase 4 / Global Footer Fix
 *
 * Rendered exclusively on eligible public website routes as a normal flex-column
 * document-flow block (`shrink-0`, never fixed/absolute, zero detached top margin).
 * Automatically omitted on authentication/onboarding, member workspace, and
 * development/archive routes via `shouldShowPublicFooter`.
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

  const useEditorialFooter = editorialEnabled && pathname === '/';

  return (
    <footer
      data-testid="production-public-footer"
      className="w-full shrink-0 bg-[#070B16] border-t border-[#2B4266] font-ui"
    >
      <div className="container-app py-8 sm:py-10 lg:py-12 grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-8 items-start">
        <div className="md:col-span-5 lg:col-span-6 flex flex-col gap-3">
          <Logo
            href="/"
            size="sm"
            brandSystem="pixel-signal"
            markVariant="compact"
            centerTone="rose"
            ariaLabel="SayMyName home"
          />
          <p className="text-xs text-[#B6C3D6] leading-relaxed max-w-md">
            An independent dating-first space for verified adults (18+) currently enrolled in
            the four approved IIT Madras non-campus BS programme families.
          </p>
          <p className="text-xs text-[#8797B0] leading-relaxed max-w-md">
            Independent platform. SayMyName.in is not owned, endorsed, operated by, or
            officially affiliated with IIT Madras.
          </p>
        </div>

        <nav
          aria-label="Platform and Access"
          className="md:col-span-3 flex flex-col gap-1.5 text-xs"
        >
          <p className="text-xs font-semibold text-[#F1F5FB] mb-1">
            Platform &amp; Access
          </p>
          {useEditorialFooter && (
            <a
              href="#how-it-works"
              className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
            >
              How It Works
            </a>
          )}
          <Link
            href="/eligibility"
            className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Eligibility
          </Link>
          <Link
            href="/safety"
            className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Safety
          </Link>
          <Link
            href="/login"
            className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Sign In
          </Link>
          <Link
            href="/onboarding"
            className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Sign Up
          </Link>
        </nav>

        <nav
          aria-label="Governance and Support"
          className="md:col-span-4 lg:col-span-3 flex flex-col gap-1.5 text-xs"
        >
          <p className="text-xs font-semibold text-[#F1F5FB] mb-1">
            Governance &amp; Support
          </p>
          <Link
            href="/privacy"
            className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Terms
          </Link>
          <Link
            href="/support"
            className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Support
          </Link>
          {supportEmail ? (
            <a
              href={`mailto:${supportEmail}`}
              className="min-h-[38px] md:min-h-[32px] inline-flex items-center text-[#6BB5FF] hover:text-[#F1F5FB] transition-colors break-all ps-focus-ring rounded-[4px]"
            >
              {supportEmail}
            </a>
          ) : (
            <span className="text-[#8797B0] pt-1 leading-relaxed">
              Support details published on the Support page.
            </span>
          )}
        </nav>
      </div>

      <div className="border-t border-[#2B4266]/80">
        <div className="container-app py-4 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 text-xs text-[#8797B0] leading-relaxed">
          <span>&copy; {new Date().getFullYear()} SayMyName.in — Phase 1 Non-Campus BS Cohort</span>
          <div className="flex flex-wrap items-center gap-3">
            <span>18+ &amp; IITM BS verified community · Independent platform</span>
            {livingField && (
              <div
                role="group"
                aria-label="Visual effects preference"
                data-testid="effects-pref-toggle"
                className="inline-flex items-center rounded-[6px] border border-[#2B4266] bg-[#0B1222] p-0.5 gap-0.5"
              >
                <span className="px-2 text-[12px] text-[#8797B0] select-none">Effects</span>
                {EFFECT_PREF_OPTIONS.map((opt) => {
                  const active = livingField.userPref === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => livingField.setUserPref(opt.id)}
                      className={`px-2 py-1 rounded-[4px] text-[12px] font-medium transition-colors ps-focus-ring ${
                        active
                          ? 'bg-[#1677F2]/25 text-[#F1F5FB] border border-[#35C8F4]/50'
                          : 'text-[#B6C3D6] hover:text-[#F1F5FB] border border-transparent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
