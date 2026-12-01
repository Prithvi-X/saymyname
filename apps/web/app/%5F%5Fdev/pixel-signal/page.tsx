import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PixelSignalPlayground } from '../../../components/pixel-signal/PixelSignalPlayground';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pixel Signal Visual Playground (Dev Only)',
  description: 'Development-only visual review playground for Pixel Signal Phase 2.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function PixelSignalDevPlaygroundPage() {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  return <PixelSignalPlayground />;
}
