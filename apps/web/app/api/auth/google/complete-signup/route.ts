import { NextRequest, NextResponse } from 'next/server';
import {
  GOOGLE_SIGNUP_COOKIE,
  clearGoogleSignupCookie,
  getBackendBaseUrl,
  verifyOriginAndCsrf,
} from '../../../../../lib/server-bff';

export async function POST(request: NextRequest) {
  const csrfErr = verifyOriginAndCsrf(request);
  if (csrfErr) return csrfErr;

  const reservationToken = request.cookies.get(GOOGLE_SIGNUP_COOKIE)?.value || '';
  if (!reservationToken) {
    return NextResponse.json(
      {
        code: 'OAUTH_STATE_INVALID',
        message: 'Google onboarding session expired. Please authenticate with Google again.',
      },
      { status: 401 },
    );
  }

  let body: { email?: string; displayName?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid signup payload.' }, { status: 400 });
  }

  try {
    const res = await fetch(`${getBackendBaseUrl()}/identity/google/complete-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        signupReservationToken: reservationToken,
        email: body.email,
        ...(body.displayName ? { displayName: body.displayName } : {}),
      }),
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const response = NextResponse.json(data, { status: res.status });
      if (data?.code === 'OAUTH_STATE_INVALID' || data?.code === 'GOOGLE_ALREADY_LINKED') {
        clearGoogleSignupCookie(request, response);
      }
      return response;
    }

    const response = NextResponse.json(data, { status: 200 });
    clearGoogleSignupCookie(request, response);
    return response;
  } catch {
    return NextResponse.json(
      { message: 'SayMyName API service is unavailable.' },
      { status: 503 },
    );
  }
}
