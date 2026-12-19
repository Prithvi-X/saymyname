'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/auth-context';
import { sanitizeDisplayName } from '../lib/api';
import { Logo } from './brand/Logo';
import { Avatar } from './ui';
import {
  CompassIcon,
  HeartIcon,
  HandshakeIcon,
  ChatIcon,
  UserIcon,
  ShieldIcon,
} from './icons';

export interface NavbarProps {
  editorialEnabled?: boolean;
}

/**
 * SayMyName Production Navigation Bar — Pixel Signal Phase 4 Global Shell
 *
 * - Solid deep-navy header (#0D172A) with restrained #2B4266 hairline bottom boundary.
 * - Resolves pre-migration 640-767px public drawer mismatch (strictly unified at md: 768px).
 * - Resolves 768px tablet member navigation collision by keeping verified indicator compact
 *   and moving verbose profile name/sign-out controls into a clean Account menu below lg (1024px).
 * - Connects strictly to live AuthProvider session and eligibility verification state.
 */
export default function Navbar({ editorialEnabled = false }: NavbarProps) {
  const pathname = usePathname() || '/';
  const { authState, lifecycleState, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);
  const accountToggleRef = useRef<HTMLButtonElement | null>(null);

  const isActiveMember =
    lifecycleState === 'ACTIVE_MEMBER' || authState === 'VERIFIED_MEMBER';
  const isAuthenticatedIncomplete =
    !isActiveMember &&
    lifecycleState !== 'UNAUTHENTICATED' &&
    authState !== 'UNAUTHENTICATED';
  const isVerifiedActive =
    isActiveMember &&
    (user?.lifecycleState === 'ACTIVE_MEMBER' || Boolean(user?.eligibility?.discoveryEligible));
  const useEditorialVisitorNav =
    editorialEnabled && pathname === '/' && !isActiveMember && !isAuthenticatedIncomplete;

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  // Escape & outside-click dismissal for mobile public drawer
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileToggleRef.current?.focus();
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [mobileMenuOpen]);

  // Escape & outside-click dismissal for member tablet/mobile account menu
  useEffect(() => {
    if (!accountMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        accountToggleRef.current?.focus();
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [accountMenuOpen]);

  const cleanDisplayName = sanitizeDisplayName(user?.displayName);

  const memberNavItems = [
    { label: 'Discover', href: '/discover', icon: CompassIcon },
    { label: 'Likes', href: '/likes', icon: HeartIcon },
    { label: 'Matches', href: '/matches', icon: HandshakeIcon },
    { label: 'Chats', href: '/chats', icon: ChatIcon },
    { label: 'Profile', href: '/profile', icon: UserIcon },
  ];

  const publicNavItems = useEditorialVisitorNav
    ? [
        { label: 'How It Works', href: '#how-it-works' },
        { label: 'Eligibility', href: '/eligibility' },
        { label: 'Safety', href: '/safety' },
      ]
    : [
        { label: 'Eligibility', href: '/eligibility' },
        { label: 'Safety', href: '/safety' },
      ];

  const isSignUpRoute = pathname === '/onboarding' || pathname === '/register';
  const isLoginCanvasNav =
    (pathname === '/login' || pathname === '/onboarding') &&
    !isActiveMember &&
    !isAuthenticatedIncomplete;

  return (
    <header
      ref={headerRef}
      data-testid="production-navbar"
      data-shell-mode={isActiveMember ? 'member' : isAuthenticatedIncomplete ? 'incomplete' : 'public'}
      className={`sticky top-0 z-50 font-ui select-none transition-colors ${
        isLoginCanvasNav && !mobileMenuOpen
          ? 'bg-[#070B16]/85 md:bg-transparent border-b border-transparent'
          : 'bg-[#0D172A] border-b border-[#2B4266]'
      }`}
    >
      <div className="container-app flex items-center justify-between gap-2 lg:gap-4 h-[64px] md:h-[68px]">
        {/* Brand Lockup (Left Anchor) */}
        <div className="flex items-center shrink-0">
          <span className="lg:hidden inline-flex items-center">
            <Logo
              href={isActiveMember ? '/discover' : '/'}
              size="sm"
              brandSystem="pixel-signal"
              markVariant="compact"
              centerTone="rose"
              ariaLabel={isActiveMember ? 'SayMyName Discover' : 'SayMyName home'}
            />
          </span>
          <span className="hidden lg:inline-flex items-center">
            <Logo
              href={isActiveMember ? '/discover' : '/'}
              size="sm"
              brandSystem="pixel-signal"
              markVariant="color"
              centerTone="rose"
              ariaLabel={isActiveMember ? 'SayMyName Discover' : 'SayMyName home'}
            />
          </span>
        </div>

        {/* Centered Architectural Desktop Navigation (Strictly md+ 768px+) */}
        {isActiveMember ? (
          <nav
            className="hidden md:flex items-center justify-center gap-1 lg:gap-4 h-full min-w-0"
            aria-label="Member Navigation"
          >
            {memberNavItems.map((tab) => {
              const isActive = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center gap-1.5 px-2.5 lg:px-3.5 text-[13px] lg:text-sm font-medium transition-colors duration-120 whitespace-nowrap ps-focus-ring ${
                    isActive
                      ? 'text-[#F1F5FB] font-semibold'
                      : 'text-[#B6C3D6] hover:text-[#F1F5FB]'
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
        ) : (
          <nav
            className="hidden md:flex items-center justify-center gap-6 lg:gap-7 h-full min-w-0"
            aria-label="Public Navigation"
          >
            {publicNavItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center px-2 text-sm font-medium transition-colors duration-120 whitespace-nowrap ps-focus-ring ${
                    isActive ? 'text-[#F1F5FB] font-semibold' : 'text-[#B6C3D6] hover:text-[#F1F5FB]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-1 right-1 h-[2px] bg-[#1677F2]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0 relative">
          {isActiveMember ? (
            <>
              {/* Single compact verification state connected to live session */}
              {isVerifiedActive && (
                <span
                  className="inline-flex items-center gap-1.5 px-2 lg:px-2.5 py-1 rounded-[6px] bg-[#132B24] border border-[#77C5A1]/35 text-[#77C5A1] text-xs font-medium"
                  title="Verified 18+ IIT Madras BS Member"
                >
                  <ShieldIcon size={13} color="#77C5A1" aria-hidden="true" />
                  <span className="sr-only lg:not-sr-only">Verified</span>
                </span>
              )}

              {/* Desktop (lg+ 1024px+): Profile Identity + Direct Sign Out */}
              <div className="hidden lg:flex items-center gap-2.5">
                <Link
                  href="/profile"
                  aria-label={cleanDisplayName ? `Account profile (${cleanDisplayName})` : 'Account profile'}
                  className="inline-flex items-center gap-2 rounded-[6px] px-1.5 py-1 text-sm font-medium text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring"
                >
                  <Avatar theme="pixel-signal" size="sm" name={cleanDisplayName || 'Member'} verified={false} />
                  <span className="hidden xl:inline max-w-[120px] truncate text-[#F1F5FB] font-semibold">
                    {cleanDisplayName || 'Account'}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out of session"
                  className="min-h-[38px] px-3.5 rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] text-xs font-medium text-[#F1F5FB] transition-colors ps-focus-ring whitespace-nowrap"
                >
                  Sign Out
                </button>
              </div>

              {/* Tablet (768-1023px) & Mobile (<768px): Compact Account Menu preventing header collisions */}
              <button
                ref={accountToggleRef}
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-controls="member-account-menu"
                aria-label="Member account menu"
                className="lg:hidden min-w-[44px] min-h-[40px] px-3 inline-flex items-center justify-center rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] text-xs font-medium text-[#F1F5FB] transition-colors ps-focus-ring whitespace-nowrap"
              >
                <span>Account</span>
              </button>

              {accountMenuOpen && (
                <div
                  id="member-account-menu"
                  role="region"
                  aria-label="Member Account Actions"
                  className="lg:hidden absolute right-0 top-12 w-56 rounded-[10px] border border-[#48699B] bg-[#14213A] p-2 shadow-xl flex flex-col gap-1 z-50"
                >
                  <div className="px-2.5 py-2 border-b border-[#2B4266]">
                    <p className="text-xs font-semibold text-[#F1F5FB] truncate">
                      {cleanDisplayName || 'Verified Member'}
                    </p>
                    <p className="text-[11px] text-[#77C5A1] mt-0.5">
                      {isVerifiedActive ? '18+ IITM BS Verified' : 'Session Active'}
                    </p>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setAccountMenuOpen(false)}
                    className="min-h-[40px] px-2.5 rounded-[6px] text-xs font-medium text-[#B6C3D6] hover:bg-[#1B2C49] hover:text-[#F1F5FB] flex items-center ps-focus-ring"
                  >
                    Profile &amp; Account
                  </Link>
                  <Link
                    href="/safety"
                    onClick={() => setAccountMenuOpen(false)}
                    className="min-h-[40px] px-2.5 rounded-[6px] text-xs font-medium text-[#B6C3D6] hover:bg-[#1B2C49] hover:text-[#F1F5FB] flex items-center ps-focus-ring"
                  >
                    Safety &amp; Consent
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      void logout();
                    }}
                    className="min-h-[40px] px-2.5 rounded-[6px] text-left text-xs font-medium text-[#F07878] hover:bg-[#34161D] flex items-center ps-focus-ring"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Desktop Public/Auth Actions — aligned strictly at md (768px+) to eliminate 640-767px overlap */}
              {isAuthenticatedIncomplete ? (
                <div className="hidden md:flex items-center gap-2.5">
                  <Link
                    href="/onboarding"
                    className="min-h-[40px] px-4 inline-flex items-center justify-center rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white text-sm font-semibold transition-colors ps-focus-ring whitespace-nowrap"
                  >
                    Continue Setup
                  </Link>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="min-h-[40px] px-3.5 inline-flex items-center justify-center rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring whitespace-nowrap"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2.5">
                  <Link
                    href="/login"
                    aria-current={pathname === '/login' ? 'page' : undefined}
                    className={`min-h-[40px] px-4 inline-flex items-center justify-center rounded-[8px] text-sm font-medium transition-colors ps-focus-ring whitespace-nowrap ${
                      pathname === '/login'
                        ? 'bg-[#14213A] text-[#F1F5FB] border border-[#6489C4]'
                        : 'text-[#B6C3D6] border border-[#2B4266] hover:bg-[#14213A] hover:border-[#48699B] hover:text-[#F1F5FB]'
                    }`}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/onboarding"
                    aria-current={isSignUpRoute ? 'page' : undefined}
                    className={`relative overflow-hidden min-h-[40px] px-4 inline-flex items-center justify-center rounded-[8px] text-sm font-semibold transition-colors ps-focus-ring whitespace-nowrap ${
                      isSignUpRoute
                        ? 'bg-[#0F56B5] text-white ring-2 ring-[#5CB8FF]'
                        : isLoginCanvasNav
                          ? 'bg-[linear-gradient(95deg,#136BD0_0%,#1263CC_60%,#0D4FA8_100%)] hover:bg-[linear-gradient(95deg,#1677E6_0%,#146CE0_60%,#0F5BBF_100%)] border border-[#5CB8FF]/50 text-white'
                          : 'bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white'
                    }`}
                  >
                    {isLoginCanvasNav && (
                      <svg
                        aria-hidden="true"
                        focusable="false"
                        width="28"
                        height="40"
                        viewBox="0 0 28 40"
                        fill="none"
                        className="pointer-events-none select-none absolute right-0 bottom-0 opacity-75"
                      >
                        <rect x="23" y="35" width="5" height="5" fill="#35C8F4" fillOpacity="0.85" />
                        <rect x="18" y="35" width="5" height="5" fill="#6BB5FF" fillOpacity="0.55" />
                        <rect x="23" y="30" width="5" height="5" fill="#6BB5FF" fillOpacity="0.65" />
                        <rect x="18" y="30" width="5" height="5" fill="#0B3B84" fillOpacity="0.5" />
                        <rect x="23" y="25" width="5" height="5" fill="#0B3B84" fillOpacity="0.45" />
                        <rect x="13" y="35" width="5" height="5" fill="#35C8F4" fillOpacity="0.35" />
                      </svg>
                    )}
                    <span className="relative z-10">Sign Up</span>
                  </Link>
                </div>
              )}

              {/* Mobile Menu Toggle (< 768px only) */}
              <button
                ref={mobileToggleRef}
                type="button"
                className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[8px] border border-[#48699B] bg-[#14213A] text-[#F1F5FB] hover:bg-[#1B2C49] transition-colors ps-focus-ring"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-public-drawer"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  {mobileMenuOpen ? (
                    <path d="M6 6l12 12M18 6L6 18" />
                  ) : (
                    <path d="M4 7h16M4 12h16M4 17h16" />
                  )}
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer for Visitors & Incomplete Accounts (Strictly < 768px) */}
      {!isActiveMember && mobileMenuOpen && (
        <nav
          id="mobile-public-drawer"
          aria-label="Mobile Public Navigation"
          className="md:hidden border-t border-[#2B4266] bg-[#070B16] px-4 py-4 flex flex-col gap-2 max-h-[calc(100dvh-65px)] overflow-y-auto"
        >
          {publicNavItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`min-h-[44px] px-3.5 rounded-[8px] text-sm font-medium flex items-center transition-colors ps-focus-ring ${
                  isActive
                    ? 'bg-[#14213A] text-[#F1F5FB] border border-[#48699B]'
                    : 'text-[#B6C3D6] hover:bg-[#14213A] hover:text-[#F1F5FB]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {isAuthenticatedIncomplete ? (
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#2B4266] mt-1">
              <Link
                href="/onboarding"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white text-sm font-semibold flex items-center justify-center ps-focus-ring"
              >
                Continue Setup
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void logout();
                }}
                className="min-h-[44px] rounded-[8px] border border-[#48699B] bg-[#0D172A] text-[#F1F5FB] text-sm font-medium flex items-center justify-center ps-focus-ring"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#2B4266] mt-1">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] rounded-[8px] border border-[#48699B] bg-[#0D172A] hover:bg-[#14213A] text-[#F1F5FB] text-sm font-medium flex items-center justify-center ps-focus-ring"
              >
                Sign In
              </Link>
              <Link
                href="/onboarding"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white text-sm font-semibold flex items-center justify-center ps-focus-ring"
              >
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
