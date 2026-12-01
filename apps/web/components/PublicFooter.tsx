'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isMemberWorkspaceRoute } from '../lib/shell-routes';
import { Logo } from './brand/Logo';

export interface PublicFooterProps {
  supportEmail?: string | null;
  editorialEnabled?: boolean;
}

/**
 * SayMyName Production Public Footer — Pixel Signal Phase 4
 *
 * Rendered on public and authentication routes; omitted on authenticated member workspace
 * routes (/discover, /likes, /matches, /chats, /profile) so BottomNav & mobile composers stay clear.
 */
export default function PublicFooter({
  supportEmail = null,
  editorialEnabled = false,
}: PublicFooterProps) {
  const pathname = usePathname() || '/';

  if (isMemberWorkspaceRoute(pathname)) {
    return null;
  }

  const useEditorialFooter = editorialEnabled && pathname === '/';

  return (
    <footer
      data-testid="production-public-footer"
      className="bg-[#070B16] border-t border-[#2B4266] font-ui mt-16"
    >
      <div className="container-wide py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 flex flex-col gap-3">
          <Logo
            href="/"
            size="sm"
            brandSystem="pixel-signal"
            markVariant="compact"
            centerTone="rose"
            ariaLabel="SayMyName home"
          />
          <p className="text-xs text-[#B6C3D6] leading-relaxed max-w-sm">
            An independent dating-first space for verified adults (18+) currently enrolled in
            the four approved IIT Madras non-campus BS programme families.
          </p>
          <p className="text-xs text-[#8797B0] leading-relaxed max-w-sm">
            Independent platform. SayMyName.in is not owned, endorsed, operated by, or
            officially affiliated with IIT Madras.
          </p>
        </div>

        <div className="md:col-span-3 flex flex-col gap-2 text-xs">
          <p className="text-xs font-semibold text-[#F1F5FB] mb-0.5">
            Platform &amp; Access
          </p>
          {useEditorialFooter && (
            <a
              href="#how-it-works"
              className="min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
            >
              How It Works
            </a>
          )}
          <Link
            href="/eligibility"
            className="min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Eligibility
          </Link>
          <Link
            href="/safety"
            className="min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Safety
          </Link>
          <Link
            href="/login"
            className="min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Sign In
          </Link>
          <Link
            href="/onboarding"
            className="min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Sign Up
          </Link>
        </div>

        <div className="md:col-span-4 flex flex-col gap-2 text-xs">
          <p className="text-xs font-semibold text-[#F1F5FB] mb-0.5">
            Governance &amp; Support
          </p>
          <Link
            href="/privacy"
            className="min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Terms
          </Link>
          <Link
            href="/support"
            className="min-h-[32px] inline-flex items-center text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]"
          >
            Support
          </Link>
          {supportEmail ? (
            <a
              href={`mailto:${supportEmail}`}
              className="min-h-[32px] inline-flex items-center text-[#6BB5FF] hover:text-[#F1F5FB] transition-colors break-all ps-focus-ring rounded-[4px]"
            >
              {supportEmail}
            </a>
          ) : (
            <span className="text-[#8797B0] pt-1">
              Support details published on the Support page.
            </span>
          )}
        </div>
      </div>

      <div className="border-t border-[#2B4266]/80">
        <div className="container-wide py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#8797B0]">
          <span>&copy; {new Date().getFullYear()} SayMyName.in — Phase 1 Non-Campus BS Cohort</span>
          <span>18+ &amp; IITM BS verified community · Independent platform</span>
        </div>
      </div>
    </footer>
  );
}
