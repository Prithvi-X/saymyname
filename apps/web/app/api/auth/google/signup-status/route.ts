import { NextRequest, NextResponse } from 'next/server';
import {
  GOOGLE_SIGNUP_COOKIE,
  clearGoogleSignupCookie,
  getBackendBaseUrl,
  verifyOriginAndCsrf,
} from '../../../../../lib/server-bff';

export async function GET(request: NextRequest) {
  const reservationToken = request.cookies.get(GOOGLE_SIGNUP_COOKIE)?.value || '';
  if (!reservationToken) {
    return NextResponse.json({ active: false }, { status: 200 });
  }

  try {
    const res = await fetch(`${getBackendBaseUrl()}/identity/google/signup-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signupReservationToken: reservationToken }),
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({ active: false }));
    if (!res.ok || !data?.active) {
      const resp = NextResponse.json({ active: false }, { status: 200 });
      clearGoogleSignupCookie(request, resp);
      return resp;
    }
    return NextResponse.json(
      {
        active: true,
        emailHint: data.emailHint || null,
        initiatedIntent: data.initiatedIntent || 'signup',
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
        },
      },
    );
  } catch {
    return NextResponse.json({ active: false }, { status: 200 });
  }
}

export async function DELETE(request: NextRequest) {
  const csrfErr = verifyOriginAndCsrf(request);
  if (csrfErr) return csrfErr;

  const response = NextResponse.json({ cleared: true }, { status: 200 });
  clearGoogleSignupCookie(request, response);
  return response;
}
