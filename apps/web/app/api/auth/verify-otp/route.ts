import { NextRequest, NextResponse } from 'next/server';
import {
  getBackendBaseUrl,
  verifyOriginAndCsrf,
  setAuthCookies,
  stripSensitiveTokens,
  buildBffForwardHeaders,
  copyRateLimitResponseHeaders,
} from '../../../../lib/server-bff';

export async function POST(request: NextRequest) {
  const csrfErr = verifyOriginAndCsrf(request);
  if (csrfErr) return csrfErr;

  const body = await request.text();
  try {
    const res = await fetch(`${getBackendBaseUrl()}/identity/verify-otp`, {
      method: 'POST',
      headers: buildBffForwardHeaders(request, { 'Content-Type': 'application/json' }),
      body,
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errRes = NextResponse.json(data, { status: res.status });
      copyRateLimitResponseHeaders(res.headers, errRes.headers);
      return errRes;
    }
    const response = NextResponse.json(stripSensitiveTokens(data), { status: 200 });
    copyRateLimitResponseHeaders(res.headers, response.headers);
    if (data.accessToken) {
      setAuthCookies(request, response, data.accessToken, data.refreshToken);
    }
    return response;
  } catch {
    return NextResponse.json(
      { message: 'SayMyName API service is unavailable.' },
      { status: 503 },
    );
  }
}
