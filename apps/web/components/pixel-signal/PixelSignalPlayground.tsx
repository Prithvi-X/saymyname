'use client';

import React, { useState } from 'react';
import { Logo, Symbol } from '../brand';
import { Input } from '../ui';
import { LockIcon } from '../icons';
import {
  PixelSignalField,
  type PixelSignalIntensity,
  type PixelSignalMotion,
  type PixelSignalPinkAccent,
  type PixelSignalScale,
  type PixelSignalVariant,
} from './PixelSignalField';
import {
  PixelSignalLockup,
  PixelSignalMark,
  type PixelSignalMarkVariant,
} from './PixelSignalMark';
import {
  ConnectionSignalStudy,
  PixelConnectionIndicator,
  PixelDissolutionStudy,
  PixelEmptyStateStudy,
  PixelLoadingIdentity,
  type PixelEmptyStatePreset,
} from './PixelSignalStudies';

const VARIANTS: PixelSignalVariant[] = ['auth', 'public', 'member', 'ambient'];
const INTENSITIES: PixelSignalIntensity[] = ['low', 'medium', 'high'];
const SCALES: PixelSignalScale[] = ['macro', 'medium', 'micro', 'mixed'];
const PINK_OPTIONS: PixelSignalPinkAccent[] = ['none', 'subtle', 'default'];
const MARK_VARIANTS: { id: PixelSignalMarkVariant; label: string; lightBg?: boolean }[] = [
  { id: 'color', label: 'Full Color' },
  { id: 'mono-white', label: 'Mono White' },
  { id: 'mono-dark', label: 'Mono Dark', lightBg: true },
  { id: 'compact', label: 'Compact (16-24px)' },
  { id: 'static', label: 'Static (Favicon)' },
];
const MARK_SIZES = [16, 24, 32, 48, 64, 96, 128] as const;
const EMPTY_PRESETS: { id: PixelEmptyStatePreset; label: string }[] = [
  { id: 'no-incoming-likes', label: 'No Incoming Likes' },
  { id: 'no-sent-likes', label: 'No Pending Sent Likes' },
  { id: 'no-discover-profiles', label: 'No Discover Profiles' },
  { id: 'no-conversations', label: 'No Conversations' },
  { id: 'no-matches', label: 'No Active Matches' },
];

export const PixelSignalPlayground: React.FC = () => {
  const [liveVariant, setLiveVariant] = useState<PixelSignalVariant>('auth');
  const [liveIntensity, setLiveIntensity] = useState<PixelSignalIntensity>('medium');
  const [liveScale, setLiveScale] = useState<PixelSignalScale>('mixed');
  const [livePink, setLivePink] = useState<PixelSignalPinkAccent>('default');
  const [liveMotion, setLiveMotion] = useState<PixelSignalMotion>('static');
  const [demoEmail, setDemoEmail] = useState('');
  const [demoPassword, setDemoPassword] = useState('');

  return (
    <div className="min-h-screen bg-[#070B16] text-[#F1F5FB] font-ui overflow-x-clip">
      {/* Header Banner */}
      <div className="border-b border-[#2B4266] bg-[#0A1430]/90">
        <div className="ps-container-wide py-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-3">
              <PixelSignalMark variant="color" size={32} />
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#6BB5FF]">
                  Phase 2 Visual Playground · Dev Only (Returns 404 in Production)
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5FB]">
                  THE INTERVAL: PIXEL SIGNAL — Engine &amp; Brand Review
                </h1>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="/__dev/pixel-signal/prototypes"
                className="min-h-[36px] px-3.5 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-xs font-semibold text-white inline-flex items-center transition-colors ps-focus-ring"
              >
                Open Phase 3 Prototype Gallery
              </a>
              <span className="px-3 py-1.5 rounded-[6px] border border-[#6489C4] bg-[#14213A] text-xs font-mono text-[#B6C3D6]">
                /__dev/pixel-signal
              </span>
            </div>
          </div>
          <p className="text-sm text-[#B6C3D6] max-w-3xl">
            Isolated studio for calibrating PixelSignalField compositions, PixelSignalMark scales,
            reduced-motion behavior, SVG influence studies, and the target authentication layout before Phase 3+ route migrations.
          </p>
        </div>
      </div>

      <div className="ps-container-wide py-10 flex flex-col gap-16">
        {/* Interactive Field Workbench */}
        <section aria-labelledby="sec-workbench" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2B4266] pb-3">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">00 / Live Calibration</p>
              <h2 id="sec-workbench" className="text-xl sm:text-2xl font-semibold text-[#F1F5FB]">
                Interactive PixelSignalField Workbench
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <label className="flex items-center gap-1.5 bg-[#0D172A] border border-[#2B4266] rounded-[6px] px-2.5 py-1.5">
                <span className="text-[#8797B0]">Variant</span>
                <select
                  aria-label="Workbench variant"
                  value={liveVariant}
                  onChange={(e) => setLiveVariant(e.target.value as PixelSignalVariant)}
                  className="bg-transparent text-[#F1F5FB] focus:outline-none"
                >
                  {VARIANTS.map((v) => <option key={v} value={v} className="bg-[#0D172A]">{v}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-1.5 bg-[#0D172A] border border-[#2B4266] rounded-[6px] px-2.5 py-1.5">
                <span className="text-[#8797B0]">Intensity</span>
                <select
                  aria-label="Workbench intensity"
                  value={liveIntensity}
                  onChange={(e) => setLiveIntensity(e.target.value as PixelSignalIntensity)}
                  className="bg-transparent text-[#F1F5FB] focus:outline-none"
                >
                  {INTENSITIES.map((v) => <option key={v} value={v} className="bg-[#0D172A]">{v}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-1.5 bg-[#0D172A] border border-[#2B4266] rounded-[6px] px-2.5 py-1.5">
                <span className="text-[#8797B0]">Scale</span>
                <select
                  aria-label="Workbench pixel scale"
                  value={liveScale}
                  onChange={(e) => setLiveScale(e.target.value as PixelSignalScale)}
                  className="bg-transparent text-[#F1F5FB] focus:outline-none"
                >
                  {SCALES.map((v) => <option key={v} value={v} className="bg-[#0D172A]">{v}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-1.5 bg-[#0D172A] border border-[#2B4266] rounded-[6px] px-2.5 py-1.5">
                <span className="text-[#8797B0]">Pink</span>
                <select
                  aria-label="Workbench pink accent"
                  value={livePink}
                  onChange={(e) => setLivePink(e.target.value as PixelSignalPinkAccent)}
                  className="bg-transparent text-[#F1F5FB] focus:outline-none"
                >
                  {PINK_OPTIONS.map((v) => <option key={v} value={v} className="bg-[#0D172A]">{v}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-1.5 bg-[#0D172A] border border-[#2B4266] rounded-[6px] px-2.5 py-1.5">
                <span className="text-[#8797B0]">Motion</span>
                <select
                  aria-label="Workbench motion"
                  value={liveMotion}
                  onChange={(e) => setLiveMotion(e.target.value as PixelSignalMotion)}
                  className="bg-transparent text-[#F1F5FB] focus:outline-none"
                >
                  <option value="static" className="bg-[#0D172A]">static</option>
                  <option value="subtle" className="bg-[#0D172A]">subtle</option>
                </select>
              </label>
            </div>
          </div>

          <div className="relative rounded-[12px] border border-[#2B4266] overflow-hidden min-h-[300px] sm:min-h-[360px]">
            <PixelSignalField
              variant={liveVariant}
              intensity={liveIntensity}
              pixelScale={liveScale}
              pinkAccent={livePink}
              motion={liveMotion}
              className="absolute inset-0"
            />
            <div className="relative z-10 p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center min-h-[300px] sm:min-h-[360px]">
              <div className="md:col-span-6 flex flex-col gap-2">
                <span className="text-xs font-mono text-[#6BB5FF] uppercase tracking-[0.1em]">
                  Active Preset · {liveVariant} / {liveIntensity} / {liveScale}
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#F1F5FB] tracking-tight">
                  Directional electric-blue illumination on midnight void.
                </h3>
                <p className="text-sm text-[#B6C3D6]">
                  Pixels dissolve asymmetrically before reaching right-side interface controls.
                </p>
              </div>
              <div className="md:col-span-6 md:justify-self-end w-full max-w-sm rounded-[12px] border border-[#2B4266] bg-[#0D172A]/95 p-5 shadow-ps-blue-border">
                <p className="text-sm font-semibold text-[#F1F5FB]">Right-Region Contrast Check</p>
                <p className="text-xs text-[#B6C3D6] mt-1">
                  Dark negative space keeps Chalk (#F1F5FB) and Silver (#B6C3D6) copy calm and unobstructed.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Pixel Background Variants */}
        <section aria-labelledby="sec-variants" className="flex flex-col gap-5">
          <div className="border-b border-[#2B4266] pb-3">
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">01 / Background Variants</p>
            <h2 id="sec-variants" className="text-xl sm:text-2xl font-semibold">
              Four Deliberate Field Variants (`auth`, `public`, `member`, `ambient`)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {VARIANTS.map((variant) => (
              <div key={variant} className="relative rounded-[12px] border border-[#2B4266] overflow-hidden min-h-[220px]">
                <PixelSignalField variant={variant} className="absolute inset-0" />
                <div className="relative z-10 p-5 flex flex-col justify-between min-h-[220px]">
                  <span className="self-start px-2.5 py-1 rounded-[6px] bg-[#0D172A]/90 border border-[#2B4266] text-xs font-mono text-[#F1F5FB]">
                    variant=&quot;{variant}&quot;
                  </span>
                  <div className="self-end max-w-[230px] rounded-[8px] border border-[#2B4266] bg-[#0D172A]/90 p-3">
                    <p className="text-xs font-semibold text-[#F1F5FB]">Content Zone</p>
                    <p className="text-[11px] text-[#B6C3D6] mt-0.5">Quiet negative space preserved.</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Intensity Comparison */}
        <section aria-labelledby="sec-intensity" className="flex flex-col gap-5">
          <div className="border-b border-[#2B4266] pb-3">
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">02 / Light Falloff</p>
            <h2 id="sec-intensity" className="text-xl sm:text-2xl font-semibold">
              Intensity Comparison (`low`, `medium`, `high`)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {INTENSITIES.map((lvl) => (
              <div key={lvl} className="relative rounded-[12px] border border-[#2B4266] overflow-hidden min-h-[200px]">
                <PixelSignalField variant="auth" intensity={lvl} className="absolute inset-0" />
                <div className="relative z-10 p-4">
                  <span className="px-2.5 py-1 rounded-[6px] bg-[#0D172A]/90 border border-[#2B4266] text-xs font-mono">
                    intensity=&quot;{lvl}&quot;
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Pixel Size Comparison */}
        <section aria-labelledby="sec-scales" className="flex flex-col gap-5">
          <div className="border-b border-[#2B4266] pb-3">
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">03 / Module Scale</p>
            <h2 id="sec-scales" className="text-xl sm:text-2xl font-semibold">
              Pixel Scale Comparison (`macro`, `medium`, `micro`, `mixed`)
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SCALES.map((sc) => (
              <div key={sc} className="relative rounded-[12px] border border-[#2B4266] overflow-hidden min-h-[190px]">
                <PixelSignalField variant="auth" pixelScale={sc} className="absolute inset-0" />
                <div className="relative z-10 p-4">
                  <span className="px-2.5 py-1 rounded-[6px] bg-[#0D172A]/90 border border-[#2B4266] text-xs font-mono">
                    pixelScale=&quot;{sc}&quot;
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Pink Accent Comparison */}
        <section aria-labelledby="sec-pink" className="flex flex-col gap-5">
          <div className="border-b border-[#2B4266] pb-3">
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">04 / Emotional Accent Discipline</p>
            <h2 id="sec-pink" className="text-xl sm:text-2xl font-semibold">
              Pink Accent Comparison (`none`, `subtle`, `default`) — Rare Lower-Left Bloom Only
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PINK_OPTIONS.map((pk) => (
              <div key={pk} className="relative rounded-[12px] border border-[#2B4266] overflow-hidden min-h-[200px]">
                <PixelSignalField variant="auth" pinkAccent={pk} className="absolute inset-0" />
                <div className="relative z-10 p-4">
                  <span className="px-2.5 py-1 rounded-[6px] bg-[#0D172A]/90 border border-[#2B4266] text-xs font-mono">
                    pinkAccent=&quot;{pk}&quot;
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 5: Brand Mark Comparison (16px..128px + existing Logo comparison) */}
        <section aria-labelledby="sec-mark" className="flex flex-col gap-6">
          <div className="border-b border-[#2B4266] pb-3">
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">05 / Brand Mark System</p>
            <h2 id="sec-mark" className="text-xl sm:text-2xl font-semibold">
              PixelSignalMark Variations Across 16px–128px &amp; Baseline Logo Comparison
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 flex flex-col gap-3">
              <span className="text-xs font-mono text-[#8797B0] uppercase">Existing Mineral Night Logo (Untouched)</span>
              <div className="flex flex-wrap items-center gap-6 py-2">
                <Logo size="lg" href="" />
                <Symbol concept="A" size={40} />
              </div>
            </div>
            <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 flex flex-col gap-3">
              <span className="text-xs font-mono text-[#6BB5FF] uppercase">PixelSignalMark + Existing Wordmark Lockup Study</span>
              <div className="flex flex-wrap items-center gap-6 py-2">
                <PixelSignalLockup markVariant="color" size="lg" />
                <PixelSignalLockup markVariant="mono-white" size="md" />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {MARK_VARIANTS.map(({ id, label, lightBg }) => (
              <div
                key={id}
                className={`rounded-[12px] border p-5 flex flex-col gap-4 ${
                  lightBg
                    ? 'bg-[#F1F5FB] text-[#070B16] border-[#B6C3D6]'
                    : 'bg-[#0D172A] text-[#F1F5FB] border-[#2B4266]'
                }`}
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-sm font-semibold">{label}</span>
                  <span className="text-xs font-mono opacity-75">variant=&quot;{id}&quot;</span>
                </div>
                <div className="flex flex-wrap items-end gap-5 sm:gap-7">
                  {MARK_SIZES.map((sz) => (
                    <div key={sz} className="flex flex-col items-center gap-2">
                      <PixelSignalMark variant={id} size={sz} />
                      <span className="text-[11px] font-mono opacity-75">{sz}px</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 6: Motion Comparison */}
        <section aria-labelledby="sec-motion" className="flex flex-col gap-5">
          <div className="border-b border-[#2B4266] pb-3">
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">06 / Motion &amp; Reduced Motion</p>
            <h2 id="sec-motion" className="text-xl sm:text-2xl font-semibold">
              Static Default vs Subtle CSS Drift vs Reduced-Motion Static Equivalent
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="relative rounded-[12px] border border-[#2B4266] overflow-hidden min-h-[190px] p-4 flex flex-col justify-between">
              <PixelSignalField variant="auth" motion="static" className="absolute inset-0" />
              <span className="relative z-10 self-start px-2.5 py-1 rounded-[6px] bg-[#0D172A]/90 border border-[#2B4266] text-xs font-mono">
                motion=&quot;static&quot; (Default)
              </span>
              <div className="relative z-10 bg-[#0D172A]/90 border border-[#2B4266] rounded-[8px] p-3 self-start">
                <PixelLoadingIdentity motion="static" />
              </div>
            </div>
            <div className="relative rounded-[12px] border border-[#2B4266] overflow-hidden min-h-[190px] p-4 flex flex-col justify-between">
              <PixelSignalField variant="auth" motion="subtle" className="absolute inset-0" />
              <span className="relative z-10 self-start px-2.5 py-1 rounded-[6px] bg-[#0D172A]/90 border border-[#2B4266] text-xs font-mono">
                motion=&quot;subtle&quot; (CSS Only)
              </span>
              <div className="relative z-10 bg-[#0D172A]/90 border border-[#2B4266] rounded-[8px] p-3 self-start">
                <PixelLoadingIdentity motion="subtle" />
              </div>
            </div>
            <div className="relative rounded-[12px] border border-[#2B4266] overflow-hidden min-h-[190px] p-4 flex flex-col justify-between bg-[#070B16]">
              <PixelSignalField variant="auth" motion="static" className="absolute inset-0" />
              <span className="relative z-10 self-start px-2.5 py-1 rounded-[6px] bg-[#0D172A]/90 border border-[#6489C4] text-xs font-mono text-[#6BB5FF]">
                prefers-reduced-motion Preview
              </span>
              <div className="relative z-10 bg-[#0D172A]/90 border border-[#2B4266] rounded-[8px] p-3 flex flex-col gap-1.5">
                <PixelLoadingIdentity motion="static" />
                <span className="text-[11px] text-[#B6C3D6]">
                  Animations disabled cleanly under OS reduced-motion preference.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: Authentication Composition Reference Study (§12) */}
        <section aria-labelledby="sec-auth-comp" className="flex flex-col gap-5">
          <div className="border-b border-[#2B4266] pb-3">
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">
              07 / Target Authentication Reference Composition (Visual Prototype Only)
            </p>
            <h2 id="sec-auth-comp" className="text-xl sm:text-2xl font-semibold">
              Member Sign In Reference Layout — Two Identities. One Quiet Interval.
            </h2>
          </div>

          <div
            data-testid="auth-composition-preview"
            className="relative rounded-[14px] border border-[#2B4266] overflow-hidden bg-[#070B16]"
          >
            <PixelSignalField variant="auth" intensity="medium" pinkAccent="default" className="absolute inset-0" />

            {/* Mocked Prototype Header Strip inside Auth Canvas */}
            <div className="relative z-10 border-b border-[#2B4266]/70 bg-[#0A1430]/75 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 shrink-0">
                <Logo size="sm" href="" />
              </div>
              <div className="hidden md:flex items-center gap-6 text-xs text-[#B6C3D6]">
                <span>Eligibility Guide</span>
                <span>Safety &amp; Consent</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1.5 rounded-[8px] border border-[#2B4266] bg-[#0D172A]/85 text-xs font-medium text-[#F1F5FB]">
                  Sign In
                </span>
                <span className="px-3 py-1.5 rounded-[8px] bg-[#1263CC] text-xs font-semibold text-white">
                  Register
                </span>
              </div>
            </div>

            {/* Asymmetric Split Content */}
            <div className="relative z-10 px-5 sm:px-10 lg:px-14 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Minimal Hero Column */}
              <div className="lg:col-span-6 flex flex-col gap-5 min-w-0">
                <div className="inline-flex items-center self-start p-2.5 rounded-[10px] border border-[#2B4266] bg-[#0A1430]/80">
                  <PixelSignalMark variant="color" size={40} centerTone="rose" />
                </div>

                <div className="flex flex-col gap-3">
                  <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">
                    Phase 1 · Verified IIT Madras Non-Campus BS Adults (18+)
                  </p>
                  <h3 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.025em] leading-[1.08] text-[#F1F5FB]">
                    Two identities.
                    <br />
                    One quiet interval.
                  </h3>
                  <p className="text-sm sm:text-base text-[#B6C3D6] leading-relaxed max-w-md">
                    Sign in to review reciprocal matches, respond to private mutual conversations, or resume your student enrolment verification.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#2B4266]/80 flex flex-col gap-1.5 text-xs text-[#B6C3D6] max-w-md">
                  <div className="flex items-center gap-2 text-[#F1F5FB] font-medium">
                    <LockIcon size={14} color="#6BB5FF" />
                    <span>Private by default · Mutual match required before messaging</span>
                  </div>
                  <p className="text-[11px] text-[#8797B0] leading-relaxed">
                    Independent platform for adult learners enrolled in the four approved IIT Madras non-campus BS tracks. Not owned, endorsed, or operated by IIT Madras.
                  </p>
                </div>
              </div>

              {/* Right Quiet Sign-In Panel */}
              <div className="lg:col-span-6 w-full flex lg:justify-end">
                <form
                  onSubmit={(e) => e.preventDefault()}
                  noValidate
                  className="w-full max-w-[460px] rounded-[12px] border border-[#48699B]/80 bg-[#0D172A] p-6 sm:p-8 shadow-ps-blue-border flex flex-col gap-5"
                >
                  <div>
                    <h4 className="text-xl sm:text-2xl font-semibold text-[#F1F5FB] tracking-[-0.015em]">
                      Member Sign In
                    </h4>
                    <p className="text-xs sm:text-sm text-[#B6C3D6] mt-1">
                      Use your approved IIT Madras BS study email and password.
                    </p>
                  </div>

                  <Input
                    label="Institutional BS Email"
                    type="email"
                    value={demoEmail}
                    onChange={(e) => setDemoEmail(e.target.value)}
                    placeholder="name@study.iitm.ac.in"
                    helperText="Accepts @study.iitm.ac.in, @ds.study.iitm.ac.in, or @es.study.iitm.ac.in."
                    className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB] focus:!border-[#5CB8FF]"
                  />

                  <div className="flex flex-col gap-1.5">
                    <Input
                      label="Password"
                      type="password"
                      value={demoPassword}
                      onChange={(e) => setDemoPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB] focus:!border-[#5CB8FF]"
                    />
                    <div className="flex justify-end">
                      <span className="text-xs font-medium text-[#6BB5FF]">
                        Forgot or need to set password?
                      </span>
                    </div>
                  </div>

                  {/* Accessible Cobalt Primary Action (NOT pink, NOT raw #1677F2 with white text) */}
                  <button
                    type="button"
                    className="w-full h-12 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white font-semibold text-sm transition-colors duration-120 ps-focus-ring"
                  >
                    Sign In
                  </button>

                  {/* Explicit Non-Functional Google Design Placeholder */}
                  <div className="flex flex-col gap-2">
                    <div
                      role="note"
                      aria-label="Google sign-in design placeholder (non-functional visual study)"
                      className="w-full min-h-[44px] py-2 rounded-[8px] border border-dashed border-[#48699B] bg-[#14213A] px-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#B6C3D6]"
                    >
                      <span className="font-medium text-[#F1F5FB] whitespace-nowrap">Continue with Google</span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded bg-[#070B16] border border-[#2B4266] text-[#98A7C0] whitespace-nowrap">
                        Design Placeholder Only
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#2B4266] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#8797B0] whitespace-nowrap">New to SayMyName?</span>
                    <span className="font-medium text-[#6BB5FF] whitespace-nowrap">Create your account</span>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* Section 8: Standalone Pixel Influence Studies (§7) */}
        <section aria-labelledby="sec-studies" className="flex flex-col gap-6">
          <div className="border-b border-[#2B4266] pb-3">
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">
              08 / Pixel Influence Explorations (Not Integrated Into Production Routes)
            </p>
            <h2 id="sec-studies" className="text-xl sm:text-2xl font-semibold">
              Connection Signal, Dissolution, Loading, Empty States &amp; Status Indicators
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 flex flex-col gap-3">
              <span className="text-xs font-mono text-[#6BB5FF]">7B / Connection Signal</span>
              <div className="flex flex-col gap-2 items-center py-2">
                <ConnectionSignalStudy state="approaching" />
                <ConnectionSignalStudy state="aligned" />
              </div>
            </div>
            <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 flex flex-col gap-3">
              <span className="text-xs font-mono text-[#6BB5FF]">7C / Pixel Dissolution</span>
              <div className="flex items-center justify-center py-6">
                <PixelDissolutionStudy />
              </div>
            </div>
            <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 flex flex-col gap-4">
              <span className="text-xs font-mono text-[#6BB5FF]">7D &amp; 7F / Loading &amp; Connection Status</span>
              <div className="flex flex-col gap-4 py-2">
                <PixelLoadingIdentity motion="subtle" />
                <div className="flex flex-col gap-2 pt-2 border-t border-[#2B4266]">
                  <PixelConnectionIndicator status="connecting" />
                  <PixelConnectionIndicator status="connected" />
                  <PixelConnectionIndicator status="reconnecting" />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {EMPTY_PRESETS.map(({ id, label }) => (
              <div key={id} className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-4 flex flex-col items-center gap-2 text-center">
                <PixelEmptyStateStudy preset={id} />
                <span className="text-xs font-medium text-[#F1F5FB]">{label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
