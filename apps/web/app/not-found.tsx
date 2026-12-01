import React from 'react';
import Link from 'next/link';
import { PixelSignalMark } from '../components/pixel-signal/PixelSignalMark';
import { Button } from '../components/ui';

export default function NotFound() {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="my-auto w-full ps-container-shell max-w-[820px] py-12 sm:py-16 font-ui"
    >
      <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-7 sm:p-10 grid grid-cols-1 sm:grid-cols-12 gap-8 items-center">
        <div className="sm:col-span-4 flex flex-col items-start gap-4 border-b sm:border-b-0 sm:border-r border-[#2B4266] pb-6 sm:pb-0 sm:pr-6">
          <PixelSignalMark variant="color" size={44} centerTone="rose" decorative />
          <p className="text-[13px] font-medium text-[#6BB5FF]">Page unavailable</p>
        </div>

        <div className="sm:col-span-8 flex flex-col gap-4">
          <h1
            id="not-found-heading"
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F1F5FB]"
          >
            This page is outside the directory.
          </h1>
          <p className="text-sm sm:text-base text-[#B6C3D6] leading-relaxed">
            The address you opened may have moved or does not exist. Return to the main site or
            continue to sign in.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/">
              <Button theme="pixel-signal" variant="primary" size="lg">
                Return Home
              </Button>
            </Link>
            <Link href="/login">
              <Button theme="pixel-signal" variant="secondary" size="lg">
                Sign In
              </Button>
            </Link>
          </div>

          <div className="flex flex-wrap gap-5 pt-3 border-t border-[#2B4266] text-[13px] text-[#B6C3D6]">
            <Link href="/eligibility" className="hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]">
              Eligibility
            </Link>
            <Link href="/safety" className="hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]">
              Safety
            </Link>
            <Link href="/support" className="hover:text-[#F1F5FB] transition-colors ps-focus-ring rounded-[4px]">
              Support
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
