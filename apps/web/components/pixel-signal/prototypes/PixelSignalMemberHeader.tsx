'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ChatIcon,
  CompassIcon,
  HandshakeIcon,
  HeartIcon,
  ShieldIcon,
  UserIcon,
} from '../../icons';
import { PixelSignalLockup } from '../PixelSignalMark';
import { usePrototypeChrome } from './PrototypeChromeContext';

function withMode(href: string, isPresentation: boolean): string {
  return isPresentation && href.startsWith('/__dev/') ? `${href}?mode=presentation` : href;
}

export type MemberTabId = 'discover' | 'likes' | 'matches' | 'chats' | 'profile';

export interface PixelSignalMemberHeaderProps {
  activeTab: MemberTabId;
  className?: string;
}

const MEMBER_TABS: readonly {
  id: MemberTabId;
  label: string;
  href: string;
  icon: React.FC<{ size?: number; color?: string; strokeWidth?: number }>;
}[] = [
  { id: 'discover', label: 'Discover', href: '/__dev/pixel-signal/prototypes/discover', icon: CompassIcon },
  { id: 'likes', label: 'Likes', href: '#likes-stub', icon: HeartIcon },
  { id: 'matches', label: 'Matches', href: '#matches-stub', icon: HandshakeIcon },
  { id: 'chats', label: 'Chats', href: '/__dev/pixel-signal/prototypes/chats', icon: ChatIcon },
  { id: 'profile', label: 'Profile', href: '#profile-stub', icon: UserIcon },
];

/**
 * Pixel Signal Member Header & Mobile Bottom Bar Prototype
 *
 * Solves the documented 768px Tablet Navbar overlap defect:
 * - Tablet (`768–1023px`): compact center tabs + icon/dot Verified cue + Menu/Sign Out toggle
 *   (no long display name or multi-badge collision).
 * - Desktop (`1024px+`): generous spacing + compact Verified badge + Sign Out action.
 * - Mobile (`<768px`): clean single-row top bar + docked bottom navigation bar (`44px+` targets).
 */
export const PixelSignalMemberHeader: React.FC<PixelSignalMemberHeaderProps> = ({
  activeTab,
  className = '',
}) => {
  const { isPresentation } = usePrototypeChrome();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  return (
    <header
      data-testid="ps-member-header"
      className={`border-b border-[#2B4266] bg-[#0D172A] font-ui relative z-20 ${className}`}
    >
      <div className="ps-container-shell h-[64px] md:h-[68px] flex items-center justify-between gap-2 lg:gap-4">
        {/* Brand Anchor — slightly tighter gap below lg so 768px tablet stays breathable */}
        <Link
          href={withMode('/__dev/pixel-signal/prototypes/discover', isPresentation)}
          className="inline-flex items-center shrink-0 rounded-[6px] ps-focus-ring"
          aria-label="SayMyName Member Home"
        >
          <span className="lg:hidden">
            <PixelSignalLockup markVariant="compact" size="sm" centerTone="rose" />
          </span>
          <span className="hidden lg:inline-flex">
            <PixelSignalLockup markVariant="color" size="sm" centerTone="rose" />
          </span>
        </Link>

        {/* Tablet (md+) & Desktop Center Tabs */}
        <nav
          aria-label="Member Prototype Navigation"
          className="hidden md:flex items-center justify-center gap-1 lg:gap-4 h-full min-w-0"
        >
          {MEMBER_TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            const isPrototypedRoute = tab.id === 'discover' || tab.id === 'chats';
            const Icon = tab.icon;

            return (
              <Link
                key={tab.id}
                href={withMode(tab.href, isPresentation)}
                aria-current={isActive ? 'page' : undefined}
                aria-disabled={!isPrototypedRoute ? true : undefined}
                onClick={!isPrototypedRoute ? (e) => e.preventDefault() : undefined}
                title={!isPrototypedRoute ? `${tab.label} (scoped in Phase 4+)` : tab.label}
                className={`relative h-full inline-flex items-center gap-1.5 px-2.5 lg:px-3.5 text-[13px] lg:text-sm font-medium whitespace-nowrap transition-colors ps-focus-ring ${
                  isActive
                    ? 'text-[#F1F5FB] font-semibold'
                    : isPrototypedRoute
                      ? 'text-[#B6C3D6] hover:text-[#F1F5FB]'
                      : 'text-[#8797B0] hover:text-[#B6C3D6]'
                }`}
              >
                <Icon
                  size={16}
                  color={isActive ? '#6BB5FF' : 'currentColor'}
                  strokeWidth={isActive ? 2.1 : 1.75}
                />
                <span>{tab.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#1677F2]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Status + Action Cluster */}
        <div className="flex items-center gap-2 shrink-0 relative">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#132B24] border border-[#77C5A1]/35 text-[#77C5A1] text-xs font-medium"
            title="18+ & Enrolled IITM BS Verified"
          >
            <ShieldIcon size={13} color="#77C5A1" />
            <span className="hidden sm:inline md:hidden lg:inline">Verified</span>
          </span>

          <button
            type="button"
            disabled
            title="Sign Out disabled in dev prototype"
            className="hidden lg:inline-flex items-center justify-center h-9 px-3.5 rounded-[6px] border border-[#2B4266] bg-[#14213A] text-xs font-medium text-[#B6C3D6] opacity-80 cursor-not-allowed leading-none"
          >
            Sign Out
          </button>

          <button
            type="button"
            onClick={() => setAccountMenuOpen((prev) => !prev)}
            aria-expanded={accountMenuOpen}
            aria-label="Member account menu"
            className="lg:hidden min-w-[40px] min-h-[40px] px-2.5 inline-flex items-center justify-center rounded-[6px] border border-[#2B4266] bg-[#14213A] text-xs font-medium text-[#B6C3D6] ps-focus-ring"
          >
            <span>Account</span>
          </button>

          {accountMenuOpen && (
            <div className="lg:hidden absolute right-0 top-12 w-48 rounded-[10px] border border-[#48699B] bg-[#14213A] p-2 shadow-lg flex flex-col gap-1 z-30">
              <div className="px-2.5 py-1.5 text-xs text-[#F1F5FB] font-medium border-b border-[#2B4266]">
                Synthetic Member · BS-DSA
              </div>
              <span className="px-2.5 py-1.5 text-xs text-[#77C5A1]">Verified 18+ Active</span>
              <span className="px-2.5 py-1.5 text-xs text-[#8797B0]">Sign Out (Prototype)</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export const PixelSignalMemberMobileNav: React.FC<PixelSignalMemberHeaderProps> = ({
  activeTab,
  className = '',
}) => {
  const { isPresentation } = usePrototypeChrome();
  return (
    <nav
      aria-label="Mobile Member Prototype Navigation"
      className={`md:hidden sticky bottom-0 z-30 border-t border-[#2B4266] bg-[#0D172A] px-2 h-[60px] flex items-center justify-around shrink-0 pb-[env(safe-area-inset-bottom,0px)] ${className}`}
    >
      {MEMBER_TABS.map((tab) => {
        const isActive = tab.id === activeTab;
        const isPrototypedRoute = tab.id === 'discover' || tab.id === 'chats';
        const Icon = tab.icon;

        return (
          <Link
            key={tab.id}
            href={withMode(tab.href, isPresentation)}
            aria-current={isActive ? 'page' : undefined}
            onClick={!isPrototypedRoute ? (e) => e.preventDefault() : undefined}
            className={`relative min-w-[52px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] ps-focus-ring ${
              isActive ? 'text-[#F1F5FB] font-semibold' : 'text-[#8797B0]'
            }`}
          >
            {isActive && (
              <span aria-hidden="true" className="absolute top-0 inset-x-2 h-[2px] bg-[#1677F2]" />
            )}
            <Icon size={18} color={isActive ? '#6BB5FF' : 'currentColor'} strokeWidth={isActive ? 2.1 : 1.75} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};
