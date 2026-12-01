'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PixelSignalMark } from '../PixelSignalMark';
import { PixelSignalPrototypeChrome } from './PixelSignalPrototypeChrome';

interface PrototypeMeta {
  id: string;
  num: string;
  title: string;
  href: string;
  fieldVariant: string;
  summary: string;
  keyGoals: string;
}

const PROTOTYPES: readonly PrototypeMeta[] = [
  {
    id: 'home',
    num: '01',
    title: 'Public Homepage',
    href: '/__dev/pixel-signal/prototypes/home',
    fieldVariant: 'public (subtle rose)',
    summary: 'Concise atmospheric hero, 3-step sequence, consolidated eligibility rules, minimal footer.',
    keyGoals: 'Eliminates long repetitive marketing stack.',
  },
  {
    id: 'login',
    num: '02',
    title: 'Member Sign In',
    href: '/__dev/pixel-signal/prototypes/login',
    fieldVariant: 'auth (electric blue + lower-left rose)',
    summary: 'Reference composition: minimal left hero + clean Sign In card + Design-Only Google study.',
    keyGoals: 'Matches Futuristic Member Sign In Interface.png.',
  },
  {
    id: 'onboarding',
    num: '03',
    title: 'Sign Up & 5-Step Onboarding',
    href: '/__dev/pixel-signal/prototypes/onboarding',
    fieldVariant: 'member low (no rose)',
    summary: 'Single-row responsive 5-step progress indicator + all 12 validation/pending/failure states.',
    keyGoals: 'Fixes 2+2+1 mobile stepper wrap cleanly.',
  },
  {
    id: 'discover',
    num: '04',
    title: 'Discover',
    href: '/__dev/pixel-signal/prototypes/discover',
    fieldVariant: 'member low (no rose background)',
    summary: 'Profile-first portrait framing, accessible Pass/Like above mobile fold, collapsible filter drawer, quiet empty state.',
    keyGoals: 'Removes dashboard clutter & 768px tablet navbar collision.',
  },
  {
    id: 'chats',
    num: '05',
    title: 'Chats & Conversation',
    href: '/__dev/pixel-signal/prototypes/chats',
    fieldVariant: 'none (conversation-first void)',
    summary: 'Calm 2-pane desktop thread + true mobile List <-> Thread navigation + voice note, audio call & Together invite states.',
    keyGoals: 'Restrained readable bubbles with zero background texture clutter.',
  },
];

type PreviewFrameWidth = 'full' | '1440px' | '768px' | '390px';

export const PrototypeGallery: React.FC = () => {
  const [selectedHref, setSelectedHref] = useState(PROTOTYPES[0].href);
  const [frameWidth, setFrameWidth] = useState<PreviewFrameWidth>('1440px');

  return (
    <div className="min-h-screen bg-[#070B16] text-[#F1F5FB] font-ui flex flex-col overflow-x-clip">
      <PixelSignalPrototypeChrome active="gallery" title="Phase 3 Prototype Review Gallery" />

      <div className="ps-container-wide py-8 flex flex-col gap-10">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2B4266] pb-5">
          <div className="flex items-center gap-3">
            <PixelSignalMark variant="color" size={36} centerTone="rose" />
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">
                Phase 3 · Complete Prototype Review (Dev Only)
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                SayMyName Pixel Signal — Five Representative Prototypes
              </h1>
            </div>
          </div>
          <Link
            href="/__dev/pixel-signal"
            className="min-h-[40px] px-4 rounded-[8px] border border-[#48699B] bg-[#0D172A] hover:bg-[#14213A] text-xs font-medium text-[#B6C3D6] hover:text-[#F1F5FB] inline-flex items-center"
          >
            Phase 2 Playground
          </Link>
        </header>

        {/* Five Screen Directory */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PROTOTYPES.map((item) => (
            <article
              key={item.id}
              className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#6BB5FF]">{item.num}</span>
                  <span className="text-[11px] font-mono text-[#8797B0]">{item.fieldVariant}</span>
                </div>
                <h2 className="text-lg font-semibold text-[#F1F5FB]">{item.title}</h2>
                <p className="text-xs sm:text-sm text-[#B6C3D6] leading-relaxed">{item.summary}</p>
                <p className="text-xs text-[#8797B0]">{item.keyGoals}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#2B4266]/70">
                <Link
                  href={`${item.href}?mode=presentation`}
                  className="flex-1 min-h-[40px] px-3 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white text-xs font-semibold inline-flex items-center justify-center ps-focus-ring whitespace-nowrap"
                >
                  Presentation
                </Link>
                <Link
                  href={item.href}
                  className="min-h-[40px] px-3 rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] text-[#F1F5FB] text-xs font-medium inline-flex items-center justify-center whitespace-nowrap"
                >
                  Review
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedHref(item.href)}
                  className={`min-h-[40px] px-3 rounded-[8px] border text-xs font-medium ${
                    selectedHref === item.href
                      ? 'border-[#5CB8FF] bg-[#14213A] text-[#F1F5FB]'
                      : 'border-[#2B4266] bg-[#070B16] text-[#B6C3D6] hover:border-[#48699B]'
                  }`}
                >
                  Frame
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Clean Responsive Viewport Frame Preview */}
        <section aria-labelledby="frame-review-title" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="frame-review-title" className="text-lg font-semibold text-[#F1F5FB]">
              Responsive Viewport Inspector
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(['full', '1440px', '768px', '390px'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setFrameWidth(w)}
                  className={`min-h-[36px] px-3 rounded-[6px] border font-mono ${
                    frameWidth === w
                      ? 'bg-[#1263CC] border-[#1263CC] text-white font-semibold'
                      : 'bg-[#0D172A] border-[#2B4266] text-[#B6C3D6]'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[12px] border border-[#2B4266] bg-[#050811] p-4 overflow-x-auto flex justify-center">
            <iframe
              title="Pixel Signal Prototype Responsive Frame"
              src={`${selectedHref}?mode=presentation`}
              className="border border-[#48699B] rounded-[8px] bg-[#070B16] h-[720px] transition-all"
              style={{ width: frameWidth === 'full' ? '100%' : frameWidth, maxWidth: '100%' }}
            />
          </div>
        </section>
      </div>
    </div>
  );
};
