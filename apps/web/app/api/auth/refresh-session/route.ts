import { NextRequest, NextResponse } from 'next/server';
import {
  REFRESH_COOKIE,
  clearAuthCookies,
  getBackendBaseUrl,
  resolveRequestOrigin,
  setAuthCookies,
} from '../../../../lib/server-bff';
import { isSafeInternalReturnPath } from '../../../../lib/return-path';

/**
 * Cookie-persisting session refresh route.
 * Next.js Server Components cannot write Set-Cookie headers, so when a member's
 * 15-minute access cookie expires during page navigation, redirecting through this
 * Route Handler rotates the refresh token AND persists both new HttpOnly cookies
 * before returning the user to their destination.
 */
export async function GET(request: NextRequest) {
  const origin = resolveRequestOrigin(request);
  const rawReturn = request.nextUrl.searchParams.get('returnUrl') || '/discover';
  const safeTarget = isSafeInternalReturnPath(rawReturn) ? rawReturn : '/discover';

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value || '';
  if (!refreshToken) {
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('returnUrl', safeTarget);
    const res = NextResponse.redirect(loginUrl);
    clearAuthCookies(request, res);
    return res;
  }

  try {
    const refRes = await fetch(`${getBackendBaseUrl()}/identity/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });

    if (refRes.ok) {
      const data = await refRes.json().catch(() => null);
      if (data?.accessToken) {
        const res = NextResponse.redirect(new URL(safeTarget, origin));
        setAuthCookies(
          request,
          res,
          data.accessToken,
          data.refreshToken || refreshToken,
        );
        return res;
      }
    }

    // Only clear cookies when the backend definitively rejects the refresh token
    if (refRes.status === 401 || refRes.status === 403) {
      const loginUrl = new URL('/login', origin);
      loginUrl.searchParams.set('returnUrl', safeTarget);
      const res = NextResponse.redirect(loginUrl);
      clearAuthCookies(request, res);
      return res;
    }

    // Transient 5xx (e.g. Render cold start): keep cookies intact and avoid redirect loop
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('returnUrl', safeTarget);
    return NextResponse.redirect(loginUrl);
  } catch {
    // Network hiccup: keep existing cookies intact and avoid redirect loop
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('returnUrl', safeTarget);
    return NextResponse.redirect(loginUrl);
  }
}
