import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { PixelSignalField } from '../components/pixel-signal/PixelSignalField';
import { PixelSignalMark } from '../components/pixel-signal/PixelSignalMark';
import {
  CONSENT_PRINCIPLES,
  FinaleConvergeMark,
  HOW_IT_WORKS_STEPS,
  HeroOrbitalDiagram,
  HomeStoryShell,
  HomeStoryTracks,
  HowItWorksSignalPath,
  PrivacyBoundaryRing,
  StoryStarField,
} from '../components/landing/story';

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

function StepNodeGlyph({ accent }: { accent: 'cyan' | 'blue' | 'rose' }) {
  if (accent === 'rose') {
    return (
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] bg-[#070B16]/90 shadow-[0_0_24px_rgba(255,124,201,0.28)]"
      >
        <PixelSignalMark variant="color" size={30} centerTone="rose" decorative />
      </span>
    );
  }
  if (accent === 'blue') {
    return (
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#35C8F4]/50 bg-[#070B16]/90 shadow-[0_0_20px_rgba(53,200,244,0.18)]"
      >
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[#6BB5FF]" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center w-10 h-10 rounded-[6px] bg-[#070B16]/90 shadow-[0_0_20px_rgba(53,200,244,0.3)]"
    >
      <span className="grid grid-cols-2 gap-1">
        <span className="w-2 h-2 bg-[#35C8F4]" />
        <span className="w-2 h-2 bg-[#1677F2]/70" />
        <span className="w-2 h-2 bg-[#6BB5FF]/55" />
        <span className="w-2 h-2 bg-[#35C8F4]/85" />
      </span>
    </span>
  );
}

/**
 * Canonical Production Homepage — THE INTERVAL: PIXEL SIGNAL
 * Connected 5-chapter full-screen deep-space story with natural scrolling and GPU-only parallax.
 */
export default function HomePage() {
  return (
    <HomeStoryShell>
      {/* Shared continuous far-field star layer across all 5 chapters */}
      <StoryStarField />

      {/* Chapter 01: Hero */}
      <section
        id="hero"
        className="relative min-h-[100svh] pt-[80px] md:pt-[88px] pb-10 sm:pb-12 flex flex-col justify-between overflow-hidden"
      >
        <PixelSignalField
          variant="public"
          intensity="medium"
          pixelScale="mixed"
          pinkAccent="subtle"
          className="absolute inset-0"
        />

        {/* Soft bottom atmospheric fade into Chapter 02 (no hard border) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-[linear-gradient(to_bottom,transparent,#050812)]"
        />
        {/* Subtle top vignette behind transparent floating header */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[linear-gradient(to_bottom,rgba(5,8,18,0.88),transparent)] md:bg-[linear-gradient(to_bottom,rgba(5,8,18,0.68),transparent)]"
        />

        <div className="relative z-10 flex-1 flex items-center">
          <div className="ps-container-wide py-4 sm:py-6 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            {/* Left unboxed editorial hero */}
            <div className="lg:col-span-6 flex flex-col items-start gap-5 sm:gap-6 min-w-0">
              <div className="hidden lg:block">
                <PixelSignalMark
                  variant="color"
                  size={62}
                  centerTone="rose"
                  decorative
                  className="drop-shadow-[0_0_20px_rgba(53,200,244,0.34)]"
                />
              </div>
              <div className="lg:hidden">
                <PixelSignalMark variant="color" size={44} centerTone="rose" decorative />
              </div>

              <h1 className="text-[2.35rem] sm:text-5xl lg:text-[4rem] font-display font-bold tracking-[-0.03em] leading-[1.05] text-[#F1F5FB] max-w-xl">
                Two identities.
                <br />
                One quiet interval.
              </h1>

              <p className="text-sm sm:text-lg text-[#B6C3D6] leading-relaxed max-w-lg">
                A private dating space for verified adults studying across IIT Madras&apos;s four
                approved non-campus BS programmes. Discover peers, express interest privately, and
                connect through mutual consent.
              </p>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 pt-2 w-full sm:w-auto">
                <Link
                  href="/onboarding"
                  className="relative overflow-hidden min-h-[48px] px-7 inline-flex items-center justify-center rounded-[8px] bg-[linear-gradient(95deg,#136BD0_0%,#1263CC_60%,#0D4FA8_100%)] hover:bg-[linear-gradient(95deg,#1677E6_0%,#146CE0_60%,#0F5BBF_100%)] border border-[#5CB8FF]/45 text-white font-semibold text-sm sm:text-base transition-colors ps-focus-ring shadow-[0_0_24px_rgba(18,99,204,0.3)]"
                >
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    width="34"
                    height="48"
                    viewBox="0 0 34 48"
                    fill="none"
                    className="pointer-events-none select-none absolute right-0 bottom-0 opacity-85"
                  >
                    <rect x="28" y="42" width="6" height="6" fill="#35C8F4" fillOpacity="0.9" />
                    <rect x="22" y="42" width="6" height="6" fill="#6BB5FF" fillOpacity="0.6" />
                    <rect x="28" y="36" width="6" height="6" fill="#6BB5FF" fillOpacity="0.7" />
                    <rect x="22" y="36" width="6" height="6" fill="#0B3B84" fillOpacity="0.55" />
                    <rect x="28" y="30" width="6" height="6" fill="#0B3B84" fillOpacity="0.48" />
                    <rect x="16" y="42" width="6" height="6" fill="#35C8F4" fillOpacity="0.35" />
                  </svg>
                  <span className="relative z-10">Create Account</span>
                </Link>
                <Link
                  href="/eligibility"
                  className="min-h-[48px] px-6 inline-flex items-center justify-center rounded-[8px] border border-[#6BB5FF]/30 bg-[#0E1830]/45 hover:bg-[#162646]/65 backdrop-blur-md shadow-[inset_0_1px_0_rgba(241,245,251,0.08)] text-[#F1F5FB] font-medium text-sm sm:text-base transition-colors ps-focus-ring"
                >
                  Eligibility Guide
                </Link>
              </div>
            </div>

            {/* Right unboxed floating orbital diagram */}
            <div className="lg:col-span-6 home-parallax-hero-art">
              <HeroOrbitalDiagram />
            </div>
          </div>
        </div>

        {/* Bottom scroll cue */}
        <div className="relative z-10 flex justify-center pt-4 home-scroll-cue">
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 text-[12px] tracking-[0.02em] text-[#8797B0] hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-full px-3 py-1.5"
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              className="home-cue-bob text-[#35C8F4]"
            >
              <path
                d="M3 5.25L7 9.25L11 5.25"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Scroll to follow the signal</span>
          </a>
        </div>
      </section>

      {/* Chapter 02: How It Works — Connected Signal Journey */}
      <section
        id="how-it-works"
        className="relative lg:min-h-[100svh] py-20 sm:py-28 lg:py-32 flex flex-col justify-center scroll-mt-[68px]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_48%,rgba(18,73,168,0.12),transparent_72%)]"
        />

        <div className="relative z-10 ps-container-wide">
          <div data-story-reveal="" className="text-center max-w-2xl mx-auto mb-14 sm:mb-20">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6BB5FF] mb-3">
              How It Works
            </p>
            <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-[-0.025em] leading-[1.14] text-[#F1F5FB]">
              Three measured steps from verification to conversation.
            </h2>
          </div>

          <div className="relative max-w-4xl mx-auto">
            <HowItWorksSignalPath />

            <div className="space-y-12 sm:space-y-16 lg:space-y-20">
              {HOW_IT_WORKS_STEPS.map((step) => {
                const isRight = step.side === 'right';
                const numColor =
                  step.accent === 'rose' ? 'text-[#FF7CC9]' : 'text-[#6BB5FF]';

                return (
                  <div
                    key={step.number}
                    data-story-reveal=""
                    className="relative grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_88px_minmax(0,1fr)] gap-4 md:gap-8 items-center"
                  >
                    {/* Center Orbital Node — first on mobile, strictly middle column on md+ */}
                    <div className="flex md:col-start-2 md:row-start-1 md:justify-center">
                      <StepNodeGlyph accent={step.accent} />
                    </div>

                    {/* Step Content — placed explicitly in left (01/03) or right (02) wide column on md+ */}
                    <div
                      className={
                        isRight
                          ? 'flex flex-col items-start gap-1.5 min-w-0 md:col-start-3 md:row-start-1'
                          : 'flex flex-col items-start md:items-end md:text-right gap-1.5 min-w-0 md:col-start-1 md:row-start-1'
                      }
                    >
                      <span className={`font-mono text-xs ${numColor}`}>{step.number}</span>
                      <h3 className="text-lg sm:text-xl font-semibold text-[#F1F5FB]">
                        {step.title}
                      </h3>
                      <p className="text-sm text-[#B6C3D6] leading-relaxed max-w-sm">
                        {step.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Chapter 03: Eligibility & Independence — Four Constellations */}
      <section
        id="eligibility"
        className="relative lg:min-h-[100svh] py-20 sm:py-28 lg:py-32 flex flex-col justify-center scroll-mt-[68px]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(58%_50%_at_72%_52%,rgba(22,119,242,0.12),transparent_72%),radial-gradient(45%_45%_at_18%_62%,rgba(12,24,52,0.55),transparent_75%)]"
        />

        <div className="relative z-10 ps-container-wide grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div data-story-reveal="" className="lg:col-span-5 flex flex-col gap-5 min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6BB5FF]">
              Eligibility &amp; Independence
            </p>
            <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-[-0.025em] leading-[1.12] text-[#F1F5FB]">
              Adults 18+ across four non-campus BS cohorts.
            </h2>
            <p className="text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
              Official IIT Madras BS institutional email ownership confirms your approved programme
              family, and age eligibility is verified separately before Discover opens.
            </p>
            <p className="text-xs text-[#8797B0] leading-relaxed">
              Independent community platform. SayMyName.in is not owned, endorsed, operated by, or
              officially affiliated with IIT Madras.
            </p>
            <div className="pt-2">
              <Link
                href="/eligibility"
                className="min-h-[44px] px-6 inline-flex items-center justify-center rounded-[8px] border border-[#6BB5FF]/30 bg-[#0E1830]/45 hover:bg-[#162646]/65 backdrop-blur-md shadow-[inset_0_1px_0_rgba(241,245,251,0.08)] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring"
              >
                View Eligibility
              </Link>
            </div>
          </div>

          <div data-story-reveal="" className="lg:col-span-7 min-w-0">
            <HomeStoryTracks />
          </div>
        </div>
      </section>

      {/* Chapter 04: Privacy & Consent — The Quiet Boundary */}
      <section
        id="privacy"
        className="relative lg:min-h-[100svh] py-20 sm:py-28 lg:py-32 flex flex-col justify-center overflow-hidden scroll-mt-[68px]"
      >
        <PrivacyBoundaryRing />

        <div className="relative z-10 ps-container-wide max-w-5xl mx-auto">
          <div data-story-reveal="" className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6BB5FF] mb-3">
              Privacy &amp; Consent
            </p>
            <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-[-0.025em] leading-[1.12] text-[#F1F5FB]">
              Connection starts with mutual agreement.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-9 sm:gap-y-11">
            {CONSENT_PRINCIPLES.map((item) => (
              <div
                key={item.title}
                data-story-reveal=""
                className="border-t border-[#2B4266]/80 pt-5 flex flex-col gap-2"
              >
                <h3 className="text-base sm:text-lg font-semibold text-[#F1F5FB]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#B6C3D6] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 sm:mt-14 flex justify-center">
            <Link
              href="/safety"
              className="min-h-[44px] px-6 inline-flex items-center justify-center rounded-[8px] border border-[#6BB5FF]/30 bg-[#0E1830]/45 hover:bg-[#162646]/65 backdrop-blur-md shadow-[inset_0_1px_0_rgba(241,245,251,0.08)] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring"
            >
              Read Safety Guidelines
            </Link>
          </div>
        </div>
      </section>

      {/* Chapter 05: Begin Verification — Converging Finale */}
      <section
        id="begin-verification"
        className="relative py-20 sm:py-28 lg:py-32 flex flex-col items-center justify-center overflow-hidden scroll-mt-[68px]"
      >
        <FinaleConvergeMark />

        <div data-story-reveal="" className="relative z-10 ps-container-wide text-center flex flex-col items-center">
          <h2 className="text-3xl sm:text-5xl font-display font-bold tracking-[-0.03em] text-[#F1F5FB]">
            Ready to enter?
          </h2>
          <p className="text-sm sm:text-lg text-[#B6C3D6] mt-3 max-w-md leading-relaxed">
            Confirm your official IIT Madras BS identity and begin guided verification.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/onboarding"
              className="relative overflow-hidden min-h-[48px] px-8 inline-flex items-center justify-center rounded-[8px] bg-[linear-gradient(95deg,#136BD0_0%,#1263CC_60%,#0D4FA8_100%)] hover:bg-[linear-gradient(95deg,#1677E6_0%,#146CE0_60%,#0F5BBF_100%)] border border-[#5CB8FF]/45 text-white font-semibold text-sm sm:text-base transition-colors ps-focus-ring shadow-[0_0_28px_rgba(18,99,204,0.34)]"
            >
              <svg
                aria-hidden="true"
                focusable="false"
                width="34"
                height="48"
                viewBox="0 0 34 48"
                fill="none"
                className="pointer-events-none select-none absolute right-0 bottom-0 opacity-85"
              >
                <rect x="28" y="42" width="6" height="6" fill="#35C8F4" fillOpacity="0.9" />
                <rect x="22" y="42" width="6" height="6" fill="#6BB5FF" fillOpacity="0.6" />
                <rect x="28" y="36" width="6" height="6" fill="#6BB5FF" fillOpacity="0.7" />
                <rect x="22" y="36" width="6" height="6" fill="#0B3B84" fillOpacity="0.55" />
                <rect x="28" y="30" width="6" height="6" fill="#0B3B84" fillOpacity="0.48" />
                <rect x="16" y="42" width="6" height="6" fill="#35C8F4" fillOpacity="0.35" />
              </svg>
              <span className="relative z-10">Create Account</span>
            </Link>
            <Link
              href="/login"
              className="min-h-[48px] px-4 inline-flex items-center justify-center rounded-[8px] text-sm sm:text-base font-medium text-[#8CE7FF] hover:text-[#F1F5FB] transition-colors ps-focus-ring"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>
    </HomeStoryShell>
  );
}
