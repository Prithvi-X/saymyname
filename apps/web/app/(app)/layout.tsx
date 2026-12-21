import React from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AccountLifecycleState } from '@saymyname/contracts';
import { ACCESS_COOKIE, REFRESH_COOKIE, getBackendBaseUrl } from '../../lib/server-bff';
import MemberSessionHydrator from '../../components/MemberSessionHydrator';

/**
 * Server Component Guard for authenticated member workspace routes ((app)/*).
 * Ensures no member content renders before authoritative backend lifecycle verification.
 */
export default async function MemberAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  let accessToken = cookieStore.get(ACCESS_COOKIE)?.value || '';
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value || '';

  if (!accessToken && !refreshToken) {
    redirect('/login');
  }

  const backend = getBackendBaseUrl();

  const fetchMe = async (token: string) =>
    fetch(`${backend}/identity/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

  let meRes = accessToken ? await fetchMe(accessToken).catch(() => null) : null;

  if ((!meRes || meRes.status === 401) && refreshToken) {
    // Server Components cannot set Set-Cookie headers. Rotating a refresh token here
    // would revoke the browser's cookie and cause replay-detection logout on the next request.
    // Redirect through the Route Handler so the browser persists the rotated cookies cleanly.
    if (!meRes) {
      // Transient backend reachability issue (e.g. cold start) — do not destroy session
      redirect('/login');
    }
    redirect('/api/auth/refresh-session?returnUrl=/discover');
  }

  if (!meRes || !meRes.ok) {
    redirect('/login');
  }

  const me = await meRes.json().catch(() => null);
  if (!me || me.lifecycleState !== AccountLifecycleState.ACTIVE_MEMBER) {
    redirect('/onboarding');
  }

  return <MemberSessionHydrator initialUser={me}>{children}</MemberSessionHydrator>;
}
