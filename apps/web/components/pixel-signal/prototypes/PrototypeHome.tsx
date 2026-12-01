'use client';

import React from 'react';
import Link from 'next/link';
import { PixelSignalField } from '../PixelSignalField';
import { PixelSignalMark } from '../PixelSignalMark';
import { ConnectionSignalStudy } from '../PixelSignalStudies';
import { usePrototypeChrome } from './PrototypeChromeContext';
import { PixelSignalPublicHeader } from './PixelSignalPublicHeader';
import { APPROVED_MOCK_TRACKS } from './mock-data';

function withMode(href: string, isPresentation: boolean): string {
  return isPresentation && href.startsWith('/__dev/') ? `${href}?mode=presentation` : href;
}

/**
 * Prototype 1: Public Homepage (Phase 3.2 Refined)
 * Concise copy, clean typography without decorative pill clutter or button arrow suffixes.
 */
export const PrototypeHome: React.FC = () => {
  const { isPresentation } = usePrototypeChrome();

  return (
    <div className="min-h-screen bg-[#070B16] text-[#F1F5FB] font-ui flex flex-col overflow-x-clip">
      <PixelSignalPublicHeader activePage="home" />

      {/* Hero Stage */}
      <section className="relative border-b border-[#2B4266]/70 overflow-hidden">
        <PixelSignalField
          variant="public"
          intensity="medium"
          pixelScale="mixed"
          pinkAccent="subtle"
          className="absolute inset-0"
        />

        <div className="relative z-10 ps-container-wide py-8 sm:py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-6 min-w-0">
            <div className="inline-flex items-center gap-2.5 self-start">
              <PixelSignalMark variant="color" size={28} centerTone="rose" decorative />
              <span className="text-xs sm:text-sm font-medium text-[#6BB5FF]">
                Verified IIT Madras BS · Adults 18+
              </span>
            </div>

            <h1 className="text-[2.25rem] sm:text-5xl lg:text-[4rem] font-bold tracking-[-0.03em] leading-[1.04] text-[#F1F5FB] max-w-2xl">
              Two identities.
              <br />
              One quiet interval.
            </h1>

            <p className="text-sm sm:text-lg text-[#B6C3D6] leading-relaxed max-w-xl">
              A private dating space for verified IIT Madras BS adults. Connection unlocks only through mutual consent — no public feeds, no stranger DMs.
            </p>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 pt-1">
              <Link
                href={withMode('/__dev/pixel-signal/prototypes/onboarding', isPresentation)}
                className="min-h-[48px] px-6 inline-flex items-center justify-center rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white font-semibold text-sm sm:text-base transition-colors ps-focus-ring"
              >
                Create Account
              </Link>
              <Link
                href="/eligibility"
                className="min-h-[48px] px-6 inline-flex items-center justify-center rounded-[8px] border border-[#6489C4] bg-[#0D172A]/90 hover:bg-[#14213A] text-[#F1F5FB] font-medium text-sm sm:text-base transition-colors ps-focus-ring"
              >
                Eligibility Guide
              </Link>
            </div>
          </div>

          {/* Right restrained Connection Signal centerpiece */}
          <div className="lg:col-span-5 flex lg:justify-end">
            <div className="w-full max-w-[420px] rounded-[12px] border border-[#2B4266] bg-[#0D172A]/95 p-5 sm:p-7 flex flex-col gap-4 shadow-ps-blue-border">
              <p className="text-xs font-medium text-[#6BB5FF]">
                Consent-First Architecture
              </p>
              <div className="flex items-center justify-center py-4 rounded-[8px] bg-[#070B16] border border-[#2B4266]/70">
                <ConnectionSignalStudy state="aligned" />
              </div>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">
                Private messaging, voice notes, audio calls, and Together Spaces remain locked until both students match.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Sequence */}
      <section className="border-b border-[#2B4266]/60 bg-[#070B16] py-12 sm:py-16">
        <div className="ps-container-wide flex flex-col gap-8">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#6BB5FF]">How It Works</p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#F1F5FB] tracking-[-0.02em] mt-1.5">
              Three measured steps from verification to conversation.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 flex flex-col gap-2.5">
              <span className="text-xs font-mono text-[#6BB5FF]">01</span>
              <h3 className="text-lg font-semibold text-[#F1F5FB]">Discover verified peers</h3>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">
                Browse adults (18+) who have completed study email and manual enrolment review.
              </p>
            </article>

            <article className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 flex flex-col gap-2.5">
              <span className="text-xs font-mono text-[#6BB5FF]">02</span>
              <h3 className="text-lg font-semibold text-[#F1F5FB]">Express interest quietly</h3>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">
                Pass or Like at your own pace without popularity counters or unsolicited messages.
              </p>
            </article>

            <article className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 flex flex-col gap-2.5">
              <span className="text-xs font-mono text-[#FF7CC9]">03</span>
              <h3 className="text-lg font-semibold text-[#F1F5FB]">Connect on mutual consent</h3>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">
                Private conversation, audio calls, and Relationship Mode activate only together.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Consolidated Cohort & Independence Boundary */}
      <section className="border-b border-[#2B4266]/60 bg-[#0A1430]/55 py-12 sm:py-16">
        <div className="ps-container-wide grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            <p className="text-xs font-medium text-[#6BB5FF]">Phase 1 Cohort</p>
            <h2 className="text-2xl font-semibold text-[#F1F5FB] tracking-[-0.02em]">
              Four approved non-campus BS tracks.
            </h2>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              Adults 18+ only with manual enrolment review. Independent platform — not owned, endorsed, or operated by IIT Madras.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {APPROVED_MOCK_TRACKS.map((track) => (
              <div
                key={track.id}
                className="rounded-[10px] border border-[#2B4266] bg-[#0D172A] px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <p className="text-sm font-medium text-[#F1F5FB]">{track.name}</p>
                <span className="text-xs text-[#8797B0] font-mono shrink-0">{track.shortCode}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing Invitation */}
      <section className="py-12 sm:py-16 bg-[#070B16]">
        <div className="ps-container-wide">
          <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold text-[#F1F5FB]">
                Begin verification
              </h2>
              <p className="text-sm text-[#B6C3D6] mt-1">
                Five structured steps with your IIT Madras BS study email.
              </p>
            </div>
            <Link
              href={withMode('/__dev/pixel-signal/prototypes/onboarding', isPresentation)}
              className="min-h-[48px] px-6 inline-flex items-center justify-center rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white font-semibold text-sm shrink-0 ps-focus-ring"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="mt-auto border-t border-[#2B4266] bg-[#070B16] py-6">
        <div className="ps-container-wide flex flex-wrap items-center justify-between gap-4 text-xs text-[#8797B0]">
          <span>SayMyName.in — Independent IITM Non-Campus BS Platform (18+)</span>
          <nav aria-label="Prototype Footer Links" className="flex flex-wrap items-center gap-5">
            <Link href="/eligibility" className="hover:text-[#F1F5FB] transition-colors">Eligibility</Link>
            <Link href="/safety" className="hover:text-[#F1F5FB] transition-colors">Safety</Link>
            <Link href="/privacy" className="hover:text-[#F1F5FB] transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-[#F1F5FB] transition-colors">Terms</Link>
            <Link href="/support" className="hover:text-[#F1F5FB] transition-colors">Support</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};
