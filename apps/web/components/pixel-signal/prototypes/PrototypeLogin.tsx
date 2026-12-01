'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Input } from '../../ui';
import { LockIcon } from '../../icons';
import { PixelSignalField } from '../PixelSignalField';
import { PixelSignalMark } from '../PixelSignalMark';
import { usePrototypeChrome } from './PrototypeChromeContext';
import { PixelSignalPublicHeader } from './PixelSignalPublicHeader';

/**
 * Prototype 2: Member Sign In (Phase 3.2 Refined)
 * - Clean action text ("Sign In", no arrow suffixes).
 * - Presentation Mode displays Google Sign-In treatment cleanly without developer-only badges/notes.
 * - Remains visually disabled (OAuth backend/BFF not implemented).
 */
export const PrototypeLogin: React.FC = () => {
  const { isPresentation } = usePrototypeChrome();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-[100dvh] bg-[#070B16] text-[#F1F5FB] font-ui flex flex-col overflow-x-clip">
      <PixelSignalPublicHeader activePage="login" />

      <section className="relative flex-1 flex items-center overflow-hidden py-6 sm:py-10 lg:py-16">
        <PixelSignalField
          variant="auth"
          intensity="medium"
          pixelScale="mixed"
          pinkAccent="default"
          className="absolute inset-0"
        />

        <div className="relative z-10 ps-container-wide grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 flex flex-col gap-2.5 lg:gap-5 min-w-0">
            <div className="flex flex-row lg:flex-col items-center lg:items-start gap-3.5 lg:gap-5">
              <div className="inline-flex items-center shrink-0 p-2 lg:p-2.5 rounded-[10px] border border-[#2B4266] bg-[#0A1430]/90">
                <PixelSignalMark variant="color" size={32} className="lg:w-10 lg:h-10" centerTone="rose" decorative />
              </div>

              <h1 className="text-[1.65rem] sm:text-4xl lg:text-[3.5rem] font-bold tracking-[-0.03em] leading-[1.06] text-[#F1F5FB] max-w-lg">
                Two identities.
                <br />
                One quiet interval.
              </h1>
            </div>

            <div className="flex items-center gap-2 text-[11px] sm:text-xs text-[#B6C3D6] pt-0.5 lg:pt-1">
              <LockIcon size={13} color="#6BB5FF" />
              <span>Verified IITM BS adults (18+) · Private mutual-match messaging</span>
            </div>
          </div>

          {/* Right Quiet Sign-In Panel */}
          <div className="lg:col-span-6 w-full flex lg:justify-end">
            <form
              onSubmit={(e) => e.preventDefault()}
              noValidate
              className="w-full max-w-[440px] rounded-[12px] border border-[#48699B]/80 bg-[#0D172A] p-5 sm:p-8 shadow-ps-blue-border flex flex-col gap-4 sm:gap-5"
            >
              <h2 className="text-xl sm:text-2xl font-semibold text-[#F1F5FB] tracking-[-0.015em]">
                Sign In
              </h2>

              <Input
                label="IITM Study Email"
                id="proto-login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@study.iitm.ac.in"
                className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB] focus:!border-[#5CB8FF]"
              />

              <div className="flex flex-col gap-1">
                <Input
                  label="Password"
                  id="proto-login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB] focus:!border-[#5CB8FF]"
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-[6px] text-xs font-medium text-[#B6C3D6] hover:text-[#F1F5FB] ps-focus-ring"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  }
                />
                <div className="flex justify-end">
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-[#6BB5FF] hover:text-[#35C8F4] py-0.5 ps-focus-ring rounded"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white font-semibold text-sm transition-colors duration-120 ps-focus-ring"
              >
                Sign In
              </button>

              {/* Quiet Separator */}
              <div className="relative flex items-center" aria-hidden="true">
                <div className="flex-1 border-t border-[#2B4266]" />
                <span className="px-3 text-xs text-[#8797B0]">or</span>
                <div className="flex-1 border-t border-[#2B4266]" />
              </div>

              {/* Clean Google Sign-In Visual Treatment (Non-functional until OAuth epic approved) */}
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  aria-disabled="true"
                  disabled
                  data-design-placeholder="google-oauth-unimplemented"
                  title="Visual design preview only — Google OAuth is not implemented"
                  className="w-full min-h-[44px] py-2 px-4 rounded-[8px] border border-[#48699B]/80 bg-[#14213A] text-sm font-medium text-[#F1F5FB] flex items-center justify-center gap-2.5 cursor-not-allowed"
                >
                  <span
                    className="w-4 h-4 rounded-[3px] bg-[#F1F5FB] text-[#070B16] font-bold text-[11px] inline-flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    G
                  </span>
                  <span>Continue with Google</span>
                </button>
                {!isPresentation && (
                  <p className="text-[11px] text-[#8797B0] text-center">
                    Dev note: Google button is non-functional visual treatment only.
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
