import { NextRequest, NextResponse } from 'next/server';
import {
  getBackendBaseUrl,
  resolveRequestOrigin,
  setOAuthTransactionCookies,
} from '../../../../../lib/server-bff';

const MOBILE_FLAG_COOKIE = 'smn_oauth_mobile';
const MOBILE_REDIRECT_COOKIE = 'smn_oauth_mobile_redirect';
const DEFAULT_MOBILE_REDIRECT = 'saymyname://auth/callback';

function sanitizeMobileRedirect(raw: string | null): string {
  if (!raw) return DEFAULT_MOBILE_REDIRECT;
  const trimmed = raw.trim();
  if (
    trimmed.startsWith('saymyname://') ||
    trimmed.startsWith('exp://') ||
    trimmed.startsWith('exps://')
  ) {
    return trimmed;
  }
  return DEFAULT_MOBILE_REDIRECT;
}

export async function GET(request: NextRequest) {
  const origin = resolveRequestOrigin(request);
  const rawIntent = request.nextUrl.searchParams.get('intent');
  const intent = rawIntent === 'signup' ? 'signup' : 'signin';
  const mobileRedirect = sanitizeMobileRedirect(request.nextUrl.searchParams.get('redirect'));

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
      const errUrl = `${mobileRedirect}?error=${encodeURIComponent(data?.code || 'unavailable')}`;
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
    res.cookies.set(MOBILE_REDIRECT_COOKIE, mobileRedirect, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isSecure,
      maxAge: 10 * 60,
    });
    return res;
  } catch {
    return NextResponse.redirect(`${mobileRedirect}?error=unavailable`);
  }
}
