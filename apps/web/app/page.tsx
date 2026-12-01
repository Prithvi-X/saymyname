import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { PixelSignalField } from '../components/pixel-signal/PixelSignalField';
import { PixelSignalMark } from '../components/pixel-signal/PixelSignalMark';
import { ConnectionSignalStudy } from '../components/pixel-signal/PixelSignalStudies';
import { PublicSection } from '../components/public';

export const metadata: Metadata = {
  title: {
    absolute: 'SayMyName.in — Intentional dating for verified IIT Madras non-campus BS adults',
  },
  description:
    'An independent dating-first community for verified adults (18+) currently enrolled in IIT Madras non-campus BS programmes. Mutual interest before conversation.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'SayMyName.in — Same world. Different cities. A chance to meet.',
    description:
      'An independent dating space for verified adults (18+) in IIT Madras non-campus BS programmes, built around mutual consent and unhurried conversation.',
    url: 'https://saymyname.in',
    type: 'website',
    images: [
      {
        url: '/images/landing/og/saymyname-og-direction-a.png',
        width: 1200,
        height: 630,
        alt: 'SayMyName.in — Same world. Different cities. A chance to meet.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SayMyName.in — Same world. Different cities. A chance to meet.',
    description:
      'Independent dating space for verified adults (18+) enrolled in IIT Madras non-campus BS programmes.',
    images: ['/images/landing/og/saymyname-og-direction-a.png'],
  },
};

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    accentClass: 'text-[#6BB5FF]',
    title: 'Discover verified peers',
    body: 'Browse adults aged 18+ who have completed institutional inbox confirmation and manual enrolment review.',
  },
  {
    number: '02',
    accentClass: 'text-[#6BB5FF]',
    title: 'Express interest privately',
    body: 'Pass or send a private Like at your own pace without public counters, social feeds, or unsolicited messages.',
  },
  {
    number: '03',
    accentClass: 'text-[#FF7CC9]',
    title: 'Connect after a mutual match',
    body: 'Direct chat unlocks only when both peers independently match. Calls and Together spaces require their own mutual consent.',
  },
] as const;

const APPROVED_PROGRAMME_FAMILIES = [
  {
    title: 'BS in Data Science and Applications',
    pathways: 'Foundation · Diploma · Degree',
  },
  {
    title: 'BS in Electronic Systems',
    pathways: 'Foundation · Diploma · Degree',
  },
  {
    title: 'BS in Aeronautics and Space Technology',
    pathways: 'Approved Phase 1 track',
  },
  {
    title: 'BS in Management and Data Science',
    pathways: 'Approved Phase 1 track',
  },
] as const;

const CONSENT_PRINCIPLES = [
  {
    title: 'No stranger DMs',
    body: 'A Like alone never opens messaging. Conversations begin strictly after two verified peers match mutually.',
  },
  {
    title: 'Private interest',
    body: 'Your browsing stays quiet. Passing never sends notifications, and pending likes can be withdrawn before a match.',
  },
  {
    title: 'Explicit invitations for Calls and Together',
    body: 'Live audio sessions, cohort mini-games, and virtual date invitations activate only after clear acceptance by both peers.',
  },
  {
    title: 'Independent controls anytime',
    body: 'Block, report, unmatch, pause Discover visibility, or exit Relationship Mode individually without partner approval.',
  },
] as const;

/**
 * Canonical Production Homepage — THE INTERVAL: PIXEL SIGNAL (Phase 5)
 *
 * Replaces dual LegacyHomePage / editorial feature-flag rendering drift with one unified
 * Pixel Signal composition while preserving archived alternatives in components/landing/.
 */
export default function HomePage() {
  return (
    <div className="flex-1 bg-[#070B16] text-[#F1F5FB] font-ui overflow-x-clip">
      {/* Section A: Public Hero Stage */}
      <section className="relative border-b border-[#2B4266]/70 overflow-hidden">
        <PixelSignalField
          variant="public"
          intensity="medium"
          pixelScale="mixed"
          pinkAccent="subtle"
          className="absolute inset-0"
        />

        <div className="relative z-10 ps-container-wide py-10 sm:py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5 sm:gap-6 min-w-0">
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
              A private dating space for verified adults studying across IIT Madras&apos;s four
              approved non-campus BS programmes. Discover peers, express interest privately, and
              connect through mutual consent.
            </p>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 pt-1">
              <Link
                href="/onboarding"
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

          {/* Right Restrained Consent-First Signal Diagram */}
          <div className="lg:col-span-5 flex lg:justify-end">
            <div className="w-full max-w-[420px] rounded-[12px] border border-[#2B4266] bg-[#0D172A]/95 p-5 sm:p-7 flex flex-col gap-4 shadow-ps-blue-border">
              <p className="text-xs font-medium text-[#6BB5FF]">
                Consent-First Architecture
              </p>
              <div className="flex items-center justify-center py-4 rounded-[8px] bg-[#070B16] border border-[#2B4266]/70">
                <ConnectionSignalStudy state="aligned" />
              </div>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">
                Private messaging, voice notes, audio calls, and Together Spaces stay locked until
                two verified adults match mutually.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section B: Three-Step Editorial Product Sequence */}
      <PublicSection
        id="how-it-works"
        width="wide"
        eyebrow="How It Works"
        title="Three measured steps from verification to conversation."
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-10">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <div
              key={step.number}
              className="border-t border-[#2B4266] pt-5 flex flex-col gap-2.5"
            >
              <span className={`text-xs font-mono ${step.accentClass}`}>{step.number}</span>
              <h3 className="text-lg font-semibold text-[#F1F5FB]">{step.title}</h3>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </PublicSection>

      {/* Section C: Trust & Eligibility Boundary */}
      <PublicSection width="wide" surface="deep">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <p className="text-xs sm:text-[13px] font-medium text-[#6BB5FF]">
              Eligibility &amp; Independence
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#F1F5FB] tracking-[-0.02em] leading-[1.15]">
              Adults 18+ across four non-campus BS cohorts.
            </h2>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              Institutional email confirmation checks inbox ownership only; active student
              enrolment review is completed separately before Discover opens.
            </p>
            <p className="text-xs text-[#8797B0] leading-relaxed">
              Independent community platform. SayMyName.in is not owned, endorsed, operated by, or
              officially affiliated with IIT Madras.
            </p>
            <div className="pt-1">
              <Link
                href="/eligibility"
                className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-[8px] border border-[#48699B] bg-[#0D172A] hover:bg-[#14213A] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring"
              >
                View Eligibility
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 border-t border-[#2B4266] divide-y divide-[#2B4266]">
            {APPROVED_PROGRAMME_FAMILIES.map((track) => (
              <div
                key={track.title}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4"
              >
                <p className="text-sm sm:text-base font-medium text-[#F1F5FB]">{track.title}</p>
                <span className="text-xs text-[#8797B0] shrink-0">{track.pathways}</span>
              </div>
            ))}
          </div>
        </div>
      </PublicSection>

      {/* Section D: Privacy & Consent Principles */}
      <PublicSection
        width="wide"
        eyebrow="Privacy & Consent"
        title="Connection starts with mutual agreement."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
          {CONSENT_PRINCIPLES.map((item) => (
            <div key={item.title} className="border-t border-[#2B4266]/80 pt-4 flex flex-col gap-1.5">
              <h3 className="text-base font-semibold text-[#F1F5FB]">{item.title}</h3>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <Link
            href="/safety"
            className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-[8px] border border-[#48699B] bg-[#0D172A] hover:bg-[#14213A] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring"
          >
            Read Safety Guidelines
          </Link>
        </div>
      </PublicSection>

      {/* Section E: Single Quiet Closing Invitation */}
      <section className="py-12 sm:py-16 bg-[#070B16]">
        <div className="ps-container-wide">
          <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold text-[#F1F5FB]">
                Begin verification
              </h2>
              <p className="text-sm text-[#B6C3D6] mt-1">
                Confirm your approved IIT Madras BS study inbox and complete guided onboarding.
              </p>
            </div>
            <Link
              href="/onboarding"
              className="min-h-[48px] px-6 inline-flex items-center justify-center rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white font-semibold text-sm sm:text-base shrink-0 transition-colors ps-focus-ring"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
