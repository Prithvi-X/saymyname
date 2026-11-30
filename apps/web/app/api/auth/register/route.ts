import { NextRequest, NextResponse } from 'next/server';
import {
  getBackendBaseUrl,
  verifyOriginAndCsrf,
  buildBffForwardHeaders,
  copyRateLimitResponseHeaders,
} from '../../../../lib/server-bff';

export async function POST(request: NextRequest) {
  const csrfErr = verifyOriginAndCsrf(request);
  if (csrfErr) return csrfErr;

  const body = await request.text();
  try {
    const res = await fetch(`${getBackendBaseUrl()}/identity/register`, {
      method: 'POST',
      headers: buildBffForwardHeaders(request, { 'Content-Type': 'application/json' }),
      body,
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    const response = NextResponse.json(data, { status: res.status });
    copyRateLimitResponseHeaders(res.headers, response.headers);
    return response;
  } catch {
    return NextResponse.json(
      { message: 'SayMyName API service is unavailable.' },
      { status: 503 },
    );
  }
}
