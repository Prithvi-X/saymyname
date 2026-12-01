'use client';

import React, { useEffect } from 'react';
import { PixelSignalMark } from '../components/pixel-signal/PixelSignalMark';
import { Button } from '../components/ui';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isChunkError =
    error?.name === 'ChunkLoadError' ||
    error?.message?.includes('Loading chunk') ||
    error?.message?.includes('ChunkLoadError');

  useEffect(() => {
    if (isChunkError && typeof window !== 'undefined') {
      const storageKey = 'smn_chunk_error_auto_reload';
      if (!sessionStorage.getItem(storageKey)) {
        sessionStorage.setItem(storageKey, 'true');
        window.location.reload();
      }
    }
  }, [isChunkError]);

  const handleReload = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('smn_chunk_error_auto_reload');
      window.location.reload();
    }
  };

  const handleReturnHome = () => {
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  return (
    <section
      aria-labelledby="error-boundary-heading"
      className="my-auto w-full ps-container-shell max-w-[740px] py-12 sm:py-16 font-ui"
    >
      <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-7 sm:p-10 flex flex-col gap-6">
        <div className="flex items-center gap-4 border-b border-[#2B4266] pb-5">
          <PixelSignalMark
            variant="color"
            size={40}
            centerTone={isChunkError ? 'cyan' : 'rose'}
            decorative
          />
          <div>
            <p className="text-[13px] font-medium text-[#6BB5FF]">
              {isChunkError ? 'Application update available' : 'Temporary view interruption'}
            </p>
            <h1
              id="error-boundary-heading"
              className="text-xl sm:text-2xl font-semibold text-[#F1F5FB] tracking-tight mt-0.5"
            >
              {isChunkError ? 'Reload to load the latest version' : 'Unable to render this view'}
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#B6C3D6] leading-relaxed">
          {isChunkError
            ? 'A newer release of SayMyName is live. Reload the page to synchronize cleanly.'
            : 'An unexpected client interruption prevented this view from loading cleanly.'}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button theme="pixel-signal" variant="primary" size="lg" onClick={handleReload}>
            Reload Page
          </Button>

          {!isChunkError && (
            <>
              <Button theme="pixel-signal" variant="secondary" size="lg" onClick={() => reset()}>
                Try Again
              </Button>
              <Button theme="pixel-signal" variant="quiet" size="lg" onClick={handleReturnHome}>
                Return Home
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
