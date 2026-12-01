import { notFound } from 'next/navigation';
import DesignSystemClient from './DesignSystemClient';

export const dynamic = 'force-dynamic';

/**
 * Legacy Interval Design System Archive Route
 * Strictly isolated to development or explicit `NEXT_PUBLIC_ALLOW_DESIGN_SYSTEM` opt-in;
 * returns genuine HTTP 404 in production Next.js server builds.
 */
export default function DesignSystemPage() {
  if (
    process.env.NODE_ENV === 'production' &&
    !process.env.NEXT_PUBLIC_ALLOW_DESIGN_SYSTEM
  ) {
    notFound();
  }

  return <DesignSystemClient />;
}
