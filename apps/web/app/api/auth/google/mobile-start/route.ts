import { NextRequest, NextResponse } from 'next/server';
import {
  getBackendBaseUrl,
  resolveRequestOrigin,
  setOAuthTransactionCookies,
} from '../../../../../lib/server-bff';

const MOBILE_FLAG_COOKIE = 'smn_oauth_mobile';

export async function GET(request: NextRequest) {
  const origin = resolveRequestOrigin(request);
  const rawIntent = request.nextUrl.searchParams.get('intent');
  const intent = rawIntent === 'signup' ? 'signup' : 'signin';

  try {
    const backendRes = await fetch(`${getBackendBaseUrl()}/identity/google/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent,
        returnUrl: '/discover',
      }),
      cache: 'no-store',
    });

    const data = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok || !data?.authorizationUrl || !data?.txBindingToken) {
      const errUrl = new URL('saymyname://auth/callback');
      errUrl.searchParams.set('error', data?.code || 'unavailable');
      return NextResponse.redirect(errUrl);
    }

    const res = NextResponse.redirect(String(data.authorizationUrl));
    setOAuthTransactionCookies(request, res, String(data.txBindingToken), intent);
    const isSecure =
      (request.headers.get('x-forwarded-proto') || request.nextUrl.protocol).includes('https') ||
      (process.env.NODE_ENV === 'production' && !origin.includes('localhost'));
    res.cookies.set(MOBILE_FLAG_COOKIE, '1', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isSecure,
      maxAge: 10 * 60,
    });
    return res;
  } catch {
    const errUrl = new URL('saymyname://auth/callback');
    errUrl.searchParams.set('error', 'unavailable');
    return NextResponse.redirect(errUrl);
  }
}
