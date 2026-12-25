'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import BottomNav from './BottomNav';
import PublicFooter from './PublicFooter';
import { AuthProvider } from '../lib/auth-context';
import { classifyShellRoute, shouldShowPublicFooter } from '../lib/shell-routes';
import { LivingFieldProvider } from './pixel-signal/LivingFieldContext';

export interface SiteChromeGuardProps {
  editorialEnabled: boolean;
  supportEmail: string | null;
  children: React.ReactNode;
}

/**
 * Route-aware application shell wrapper.
 * Classifies routes explicitly via `classifyShellRoute` and `shouldShowPublicFooter`:
 * - `dev` (`/__dev/*`): omits global chrome so dev visual studies remain uncontaminated.
 * - `public`, `auth`, `member`: mounts AuthProvider, a full-viewport flex-column document
 *   shell (`min-h-[100dvh] flex flex-col`), Navbar, flex-1 `<main id="main-content">`,
 *   conditional PublicFooter (eligible public routes only), and BottomNav (ACTIVE_MEMBER on mobile).
 */
export const SiteChromeGuard: React.FC<SiteChromeGuardProps> = ({
  editorialEnabled,
  supportEmail,
  children,
}) => {
  const pathname = usePathname() || '/';
  const routeKind = classifyShellRoute(pathname);
  const showFooter = shouldShowPublicFooter(pathname);
  const isLockedWorkspace = routeKind === 'member' && pathname.startsWith('/chats');

  if (routeKind === 'dev') {
    return <>{children}</>;
  }

  return (
    <AuthProvider>
      <LivingFieldProvider>
        <div
          data-shell-root={routeKind}
          className={`${
            isLockedWorkspace ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
          } flex flex-col bg-[#070B16] text-[#F1F5FB]`}
        >
          <Navbar editorialEnabled={editorialEnabled} />
          <main
            id="main-content"
            tabIndex={-1}
            data-shell-route={routeKind}
            className={`app-main-content focus:outline-none ${
              isLockedWorkspace ? 'min-h-0 overflow-hidden' : ''
            }`}
          >
            {children}
          </main>
          {showFooter && (
            <PublicFooter supportEmail={supportEmail} editorialEnabled={editorialEnabled} />
          )}
          <BottomNav />
        </div>
      </LivingFieldProvider>
    </AuthProvider>
  );
};
