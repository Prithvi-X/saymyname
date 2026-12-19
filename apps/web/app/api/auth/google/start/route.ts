import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  getBackendBaseUrl,
  refreshBffSessionTokens,
  setAuthCookies,
  setOAuthTransactionCookies,
  verifyOriginAndCsrf,
} from '../../../../../lib/server-bff';

export async function POST(request: NextRequest) {
  const csrfErr = verifyOriginAndCsrf(request);
  if (csrfErr) return csrfErr;

  let body: {
    intent?: 'signin' | 'signup' | 'link' | 'birthday_retry';
    returnUrl?: string;
    currentPassword?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid Google sign-in request.' }, { status: 400 });
  }

  const intent = body.intent;
  if (
    intent !== 'signin' &&
    intent !== 'signup' &&
    intent !== 'link' &&
    intent !== 'birthday_retry'
  ) {
    return NextResponse.json({ message: 'Unsupported OAuth intent.' }, { status: 400 });
  }

  const requiresSession = intent === 'link' || intent === 'birthday_retry';
  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value || '';
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value || '';
  let rotatedTokens: { accessToken: string; refreshToken: string } | null = null;

  if (requiresSession && !accessToken && refreshToken) {
    rotatedTokens = await refreshBffSessionTokens(refreshToken);
    if (rotatedTokens) accessToken = rotatedTokens.accessToken;
  }

  if (requiresSession && !accessToken) {
    return NextResponse.json(
      { message: 'Sign in again before continuing with IITM Google.' },
      { status: 401 },
    );
  }

  const endpoint =
    intent === 'link'
      ? '/identity/google/link/start'
      : intent === 'birthday_retry'
        ? '/identity/google/birthday/start'
        : '/identity/google/start';

  const callBackend = (token: string) =>
    fetch(`${getBackendBaseUrl()}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(requiresSession && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(
        intent === 'link'
          ? {
              returnUrl: body.returnUrl || '/profile?tab=account',
              ...(body.currentPassword ? { currentPassword: body.currentPassword } : {}),
            }
          : intent === 'birthday_retry'
            ? { returnUrl: body.returnUrl || '/onboarding' }
            : {
                intent,
                ...(body.returnUrl ? { returnUrl: body.returnUrl } : {}),
              },
      ),
      cache: 'no-store',
    });

  try {
    let backendRes = await callBackend(accessToken);
    if (requiresSession && backendRes.status === 401 && refreshToken && !rotatedTokens) {
      rotatedTokens = await refreshBffSessionTokens(refreshToken);
      if (rotatedTokens) {
        accessToken = rotatedTokens.accessToken;
        backendRes = await callBackend(accessToken);
      }
    }

    const data = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok || !data?.authorizationUrl || !data?.txBindingToken) {
      return NextResponse.json(
        { message: data?.message || 'Unable to start Google authentication.', code: data?.code },
        { status: backendRes.status || 503 },
      );
    }

    const response = NextResponse.json(
      { authorizationUrl: data.authorizationUrl, expiresInSeconds: data.expiresInSeconds || 600 },
      { status: 200 },
    );
    setOAuthTransactionCookies(request, response, data.txBindingToken, intent);
    if (rotatedTokens) {
      setAuthCookies(request, response, rotatedTokens.accessToken, rotatedTokens.refreshToken);
    }
    return response;
  } catch {
    return NextResponse.json(
      { message: 'SayMyName authentication service is temporarily unavailable.' },
      { status: 503 },
    );
  }
}
