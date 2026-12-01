'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import BottomNav from './BottomNav';
import PublicFooter from './PublicFooter';
import { AuthProvider } from '../lib/auth-context';
import { classifyShellRoute } from '../lib/shell-routes';

export interface SiteChromeGuardProps {
  editorialEnabled: boolean;
  supportEmail: string | null;
  children: React.ReactNode;
}

/**
 * Route-aware application shell wrapper.
 * Classifies routes explicitly via `classifyShellRoute`:
 * - `dev` (`/__dev/*`): omits global chrome so dev visual studies remain uncontaminated.
 * - `public`, `auth`, `member`: mounts AuthProvider, Navbar, `<main id="main-content">`,
 *   PublicFooter (omitted on `member` routes), and BottomNav (ACTIVE_MEMBER on mobile only).
 */
export const SiteChromeGuard: React.FC<SiteChromeGuardProps> = ({
  editorialEnabled,
  supportEmail,
  children,
}) => {
  const pathname = usePathname() || '/';
  const routeKind = classifyShellRoute(pathname);

  if (routeKind === 'dev') {
    return <>{children}</>;
  }

  return (
    <AuthProvider>
      <Navbar editorialEnabled={editorialEnabled} />
      <main
        id="main-content"
        tabIndex={-1}
        data-shell-route={routeKind}
        className="app-main-content focus:outline-none"
      >
        {children}
      </main>
      <PublicFooter supportEmail={supportEmail} editorialEnabled={editorialEnabled} />
      <BottomNav />
    </AuthProvider>
  );
};
