'use client';

import React from 'react';
import Link from 'next/link';
import { usePrototypeChrome } from './PrototypeChromeContext';

export type PrototypeScreenId = 'gallery' | 'home' | 'login' | 'onboarding' | 'discover' | 'chats';

export interface PixelSignalPrototypeChromeProps {
  active: PrototypeScreenId;
  title: string;
}

const LINKS: readonly { id: PrototypeScreenId; label: string; href: string }[] = [
  { id: 'gallery', label: 'Gallery', href: '/__dev/pixel-signal/prototypes' },
  { id: 'home', label: 'Home', href: '/__dev/pixel-signal/prototypes/home' },
  { id: 'login', label: 'Sign In', href: '/__dev/pixel-signal/prototypes/login' },
  { id: 'onboarding', label: 'Onboarding', href: '/__dev/pixel-signal/prototypes/onboarding' },
  { id: 'discover', label: 'Discover', href: '/__dev/pixel-signal/prototypes/discover' },
  { id: 'chats', label: 'Chats', href: '/__dev/pixel-signal/prototypes/chats' },
];

/**
 * Compact developer-only prototype navigation & Review/Presentation mode switcher.
 * Completely omitted from DOM in Presentation Mode (`mode === 'presentation'`) so screens
 * match production geometry with zero dev chrome overhead. Press Esc to exit Presentation Mode.
 */
export const PixelSignalPrototypeChrome: React.FC<PixelSignalPrototypeChromeProps> = ({
  active,
  title,
}) => {
  const { isPresentation, setMode } = usePrototypeChrome();

  if (isPresentation) {
    return null;
  }

  return (
    <div
      data-testid="dev-prototype-chrome"
      className="border-b border-[#2B4266] bg-[#050914] px-3 sm:px-4 py-1.5 text-[11px] font-mono text-[#8797B0] shrink-0"
    >
      <div className="ps-container-wide flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-[#14213A] border border-[#48699B] text-[#6BB5FF] text-[10px] uppercase tracking-wider shrink-0">
            Review Mode
          </span>
          <span className="truncate text-[#B6C3D6] hidden sm:inline">{title}</span>
        </div>

        <nav aria-label="Prototype Switcher" className="flex flex-wrap items-center gap-1">
          {LINKS.map((item) => {
            const isCurrent = item.id === active;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isCurrent ? 'page' : undefined}
                className={`px-2 py-1 rounded-[5px] transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'bg-[#1263CC] text-white font-semibold'
                    : 'bg-[#0D172A] text-[#B6C3D6] border border-[#2B4266] hover:border-[#6489C4] hover:text-[#F1F5FB]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/__dev/pixel-signal"
            className="px-2 py-1 rounded-[5px] bg-[#0D172A] text-[#8797B0] border border-[#2B4266] hover:text-[#F1F5FB] whitespace-nowrap"
          >
            Phase 2
          </Link>
          {active !== 'gallery' && (
            <button
              type="button"
              onClick={() => setMode('presentation')}
              title="Hide dev toolbar and state inspectors (Esc to restore)"
              className="ml-1 px-2.5 py-1 rounded-[5px] bg-[#14213A] border border-[#6489C4] text-[#6BB5FF] hover:text-white hover:border-[#5CB8FF] font-semibold whitespace-nowrap"
            >
              Presentation Mode
            </button>
          )}
        </nav>
      </div>
    </div>
  );
};
