import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React, { Suspense } from 'react';
import { PrototypeChromeProvider } from '../../../components/pixel-signal/prototypes/PrototypeChromeContext';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pixel Signal Visual Studio (Dev Only)',
  robots: {
    index: false,
    follow: false,
  },
};

export default function PixelSignalDevLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  return (
    <Suspense fallback={null}>
      <PrototypeChromeProvider>{children}</PrototypeChromeProvider>
    </Suspense>
  );
}
