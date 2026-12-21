'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/auth-context';
import {
  CompassIcon,
  HeartIcon,
  HandshakeIcon,
  ChatIcon,
  UserIcon,
} from './icons';

/**
 * SayMyName Production Mobile Bottom Navigation Bar — Pixel Signal Phase 4
 *
 * - Solid #0D172A navy surface with #2B4266 top border and safe-area inset clearance.
 * - Strictly hidden on tablet/desktop viewports (>= 768px) via `.nav-mobile-bar`.
 * - Strictly hidden for unauthenticated or incomplete accounts.
 * - Minimum 44px touch targets with #1677F2 active indicator line and accessible `aria-current="page"`.
 */
export default function BottomNav() {
  const pathname = usePathname() || '/';
  const { authState, lifecycleState } = useAuth();

  const isActiveMember =
    lifecycleState === 'ACTIVE_MEMBER' || authState === 'VERIFIED_MEMBER';

  // Strict Rule: Visitors and incomplete accounts must never see member dating tabs
  if (!isActiveMember) {
    return null;
  }

  const tabs = [
    { label: 'Discover', href: '/discover', icon: CompassIcon },
    { label: 'Likes', href: '/likes', icon: HeartIcon },
    { label: 'Matches', href: '/matches', icon: HandshakeIcon },
    { label: 'Chats', href: '/chats', icon: ChatIcon },
    { label: 'Profile', href: '/profile', icon: UserIcon },
  ];

  return (
    <nav
      data-testid="production-bottom-nav"
      className="nav-mobile-bar bg-[#0B0D10]/95 backdrop-blur-md border-t border-white/[0.07] fixed bottom-0 left-0 right-0 h-[62px] px-2 items-center justify-around z-40 font-ui pb-[env(safe-area-inset-bottom,0px)]"
      aria-label="Mobile Navigation Bar"
    >
      {tabs.map((tab) => {
        const isActive = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] min-w-[56px] min-h-[44px] transition-colors duration-120 select-none ps-focus-ring rounded-[6px] ${
              isActive
                ? 'text-[#F0F1EE] font-semibold'
                : 'text-[#6F7A87] hover:text-[#F0F1EE]'
            }`}
          >
            {isActive && (
              <span aria-hidden="true" className="absolute top-0 inset-x-3 h-[2px] rounded-full bg-[#2F7CF6]" />
            )}
            <Icon
              size={18}
              color={isActive ? '#2F7CF6' : 'currentColor'}
              strokeWidth={isActive ? 2.1 : 1.75}
            />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
