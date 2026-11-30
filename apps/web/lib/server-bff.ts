import { NextRequest, NextResponse } from 'next/server';
import * as crypto from 'crypto';
import {
  normalizeBffIp,
  resolveVerifiedClientIp,
  buildBffForwardHeaders,
  copyRateLimitResponseHeaders,
} from './bff-rate-limit';

export {
  normalizeBffIp,
  resolveVerifiedClientIp,
  buildBffForwardHeaders,
  copyRateLimitResponseHeaders,
};

export const ACCESS_COOKIE = 'smn_access_token';
export const REFRESH_COOKIE = 'smn_refresh_token';
export const CSRF_COOKIE = 'smn_csrf';
export const OAUTH_TX_COOKIE = 'smn_oauth_tx';
export const OAUTH_INTENT_COOKIE = 'smn_oauth_intent';
export const GOOGLE_SIGNUP_COOKIE = 'smn_google_signup';

export function getBackendBaseUrl(): string {
  const defaultLocal = 'http://127.0.0.1:4000';
  const origin = process.env.API_BACKEND_URL || defaultLocal;
  return `${origin.replace(/\/$/, '')}/api/v1`;
}

function isSecureCookie(request: NextRequest): boolean {
  const proto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const isLocalHost = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  return proto.includes('https') || (process.env.NODE_ENV === 'production' && !isLocalHost);
}

export function attachCsrfCookie(request: NextRequest, response: NextResponse, existingToken?: string): string {
  const token = existingToken || crypto.randomBytes(24).toString('hex');
  response.cookies.set(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    secure: isSecureCookie(request),
    maxAge: 7 * 24 * 60 * 60,
  });
  return token;
}

export function setAuthCookies(
  request: NextRequest,
  response: NextResponse,
  accessToken: string,
  refreshToken?: string,
) {
  const secure = isSecureCookie(request);
  response.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: 15 * 60,
  });
  if (refreshToken) {
    response.cookies.set(REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure,
      maxAge: 7 * 24 * 60 * 60,
    });
  }
  const existingCsrf = request.cookies.get(CSRF_COOKIE)?.value;
  if (!existingCsrf) {
    attachCsrfCookie(request, response);
  }
}

export function clearAuthCookies(request: NextRequest, response: NextResponse) {
  const secure = isSecureCookie(request);
  response.cookies.set(ACCESS_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: 0,
  });
  response.cookies.set(REFRESH_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: 0,
  });
}

export function setOAuthTransactionCookies(
  request: NextRequest,
  response: NextResponse,
  txBindingToken: string,
  intent: 'signin' | 'signup' | 'link' | 'birthday_retry',
) {
  const secure = isSecureCookie(request);
  response.cookies.set(OAUTH_TX_COOKIE, txBindingToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: 10 * 60,
  });
  response.cookies.set(OAUTH_INTENT_COOKIE, intent, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: 10 * 60,
  });
}

export function clearOAuthTransactionCookies(request: NextRequest, response: NextResponse) {
  const secure = isSecureCookie(request);
  response.cookies.set(OAUTH_TX_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: 0,
  });
  response.cookies.set(OAUTH_INTENT_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: 0,
  });
}

export function setGoogleSignupCookie(
  request: NextRequest,
  response: NextResponse,
  reservationToken: string,
) {
  response.cookies.set(GOOGLE_SIGNUP_COOKIE, reservationToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isSecureCookie(request),
    maxAge: 30 * 60,
  });
}

export function clearGoogleSignupCookie(request: NextRequest, response: NextResponse) {
  response.cookies.set(GOOGLE_SIGNUP_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isSecureCookie(request),
    maxAge: 0,
  });
}

export async function refreshBffSessionTokens(refreshToken: string) {
  return refreshSessionTokens(refreshToken);
}

export function resolveRequestOrigin(request: NextRequest): string {
  const proto = (request.headers.get('x-forwarded-proto') || request.nextUrl.protocol || 'http:')
    .replace(/:$/, '');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (host) {
    return `${proto}://${host}`;
  }
  return request.nextUrl.origin;
}

/**
 * Verifies same-origin Origin/Referer + double-submit CSRF token on mutating BFF requests (D-P2-02)
 */
export function verifyOriginAndCsrf(request: NextRequest): NextResponse | null {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return null;
  }

  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (host && originUrl.host !== host) {
        return NextResponse.json(
          { message: 'Cross-origin mutating request rejected (Origin mismatch).' },
          { status: 403 },
        );
      }
    } catch {
      return NextResponse.json({ message: 'Malformed Origin header.' }, { status: 403 });
    }
  }

  const cookieCsrf = request.cookies.get(CSRF_COOKIE)?.value || '';
  const headerCsrf = request.headers.get('x-smn-csrf') || '';

  if (!cookieCsrf || !headerCsrf) {
    return NextResponse.json(
      { message: 'Missing CSRF protection token.' },
      { status: 403 },
    );
  }

  const a = Buffer.from(cookieCsrf, 'utf8');
  const b = Buffer.from(headerCsrf, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ message: 'Invalid CSRF token.' }, { status: 403 });
  }

  return null;
}

export function stripSensitiveTokens<T extends Record<string, any>>(payload: T): Omit<T, 'accessToken' | 'refreshToken'> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return payload;
  }
  const clone = { ...payload };
  delete clone.accessToken;
  delete clone.refreshToken;
  return clone;
}

type RotatedTokenPair = {
  accessToken: string;
  refreshToken: string;
  rejected?: boolean;
};

const inFlightRefreshes = new Map<string, Promise<RotatedTokenPair | null>>();

async function refreshSessionTokens(
  request: NextRequest,
  refreshToken: string,
): Promise<RotatedTokenPair | null> {
  const existing = inFlightRefreshes.get(refreshToken);
  if (existing) {
    return existing;
  }

  const promise = (async (): Promise<RotatedTokenPair | null> => {
    try {
      const res = await fetch(`${getBackendBaseUrl()}/identity/refresh`, {
        method: 'POST',
        headers: buildBffForwardHeaders(request, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
      if (res.status === 401 || res.status === 403) {
        return { accessToken: '', refreshToken: '', rejected: true };
      }
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.accessToken) {
        return {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken || refreshToken,
        };
      }
      return null;
    } catch {
      return null;
    } finally {
      // Keep result briefly so simultaneous parallel BFF requests share the same rotated pair
      setTimeout(() => {
        inFlightRefreshes.delete(refreshToken);
      }, 5000);
    }
  })();

  inFlightRefreshes.set(refreshToken, promise);
  return promise;
}

export async function forwardAuthenticatedRequest(
  request: NextRequest,
  backendPath: string,
  options: { method?: string; body?: string | null } = {},
): Promise<NextResponse> {
  const baseUrl = getBackendBaseUrl();
  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value || '';
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value || '';

  let rotatedTokens: RotatedTokenPair | null = null;
  let refreshExplicitlyRejected = false;

  if (!accessToken && refreshToken) {
    const refreshResult = await refreshSessionTokens(request, refreshToken);
    if (refreshResult?.rejected) {
      refreshExplicitlyRejected = true;
    } else if (refreshResult?.accessToken) {
      rotatedTokens = refreshResult;
      accessToken = rotatedTokens.accessToken;
    }
  }

  const forwardHeadersBase: Record<string, string> = {};
  const rangeHeader = request.headers.get('range');
  const ifRangeHeader = request.headers.get('if-range');
  if (rangeHeader) {
    forwardHeadersBase['Range'] = rangeHeader;
  }
  if (ifRangeHeader) {
    forwardHeadersBase['If-Range'] = ifRangeHeader;
  }

  const doFetch = async (token: string) => {
    const headers = buildBffForwardHeaders(request, forwardHeadersBase);
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(`${baseUrl}${backendPath}`, {
      method: options.method || request.method,
      headers,
      body: options.body !== undefined ? options.body : undefined,
      cache: 'no-store',
      signal: request.signal,
    });
  };

  let backendRes: Response;
  try {
    backendRes = await doFetch(accessToken);
  } catch {
    return NextResponse.json(
      { message: 'SayMyName API service is currently unreachable from BFF.' },
      { status: 503 },
    );
  }

<<<<<<< HEAD
  if (backendRes.status === 401 && refreshToken && !rotatedTokens && !refreshExplicitlyRejected) {
    const refreshResult = await refreshSessionTokens(refreshToken);
    if (refreshResult?.rejected) {
      refreshExplicitlyRejected = true;
    } else if (refreshResult?.accessToken) {
      rotatedTokens = refreshResult;
=======
  if (backendRes.status === 401 && refreshToken && !rotatedTokens && !refreshExplicitlyRejected) {
    const refreshResult = await refreshSessionTokens(request, refreshToken);
    if (refreshResult?.rejected) {
      refreshExplicitlyRejected = true;
    } else if (refreshResult?.accessToken) {
      rotatedTokens = refreshResult;
      accessToken = rotatedTokens.accessToken;
      backendRes = await doFetch(accessToken);
    }
  }

  const methodUpper = (options.method || request.method || 'GET').toUpperCase();
  const contentType = (backendRes.headers.get('content-type') || '').toLowerCase();
  const isBinaryOrStreamResponse =
    backendRes.status === 206 ||
    backendRes.status === 416 ||
    methodUpper === 'HEAD' ||
    contentType.startsWith('audio/') ||
    contentType.startsWith('application/octet-stream');

  const mayContainRotatedSessionTokens =
    backendRes.ok &&
    (backendPath.startsWith('/identity/') || backendPath.startsWith('/verification-cases/'));

  let response: NextResponse;
  if (isBinaryOrStreamResponse) {
    const headers = new Headers();
    for (const h of [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'content-disposition',
    ]) {
      const val = backendRes.headers.get(h);
      if (val) headers.set(h, val);
    }
    headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
    headers.set('Pragma', 'no-cache');
    headers.set('Expires', '0');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    headers.set('Vary', 'Cookie');

    response = new NextResponse(
      methodUpper === 'HEAD' || backendRes.status === 416 ? null : backendRes.body,
      { status: backendRes.status, headers },
    );
  } else if (!mayContainRotatedSessionTokens) {
    const headers = new Headers();
    const ct = backendRes.headers.get('content-type');
    headers.set('Content-Type', ct || 'application/json');
    headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
    headers.set('Pragma', 'no-cache');
    headers.set('Vary', 'Cookie');

    response = new NextResponse(
      backendRes.status === 204 || backendRes.status === 304 ? null : backendRes.body,
      { status: backendRes.status, headers },
    );
  } else {
    const rawText = await backendRes.text();
    let parsed: any = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = { message: rawText };
    }

    // If backend returned rotated session tokens inside an identity/eligibility call, preserve them inside HttpOnly cookies cleanly
    if (backendRes.ok && parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.accessToken) {
      rotatedTokens = {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken || rotatedTokens?.refreshToken || refreshToken,
      };
      parsed = stripSensitiveTokens(parsed);
    }

    response = NextResponse.json(parsed, { status: backendRes.status });
    response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Vary', 'Cookie');
  }

  if (backendRes.status === 401 && (refreshExplicitlyRejected || !refreshToken)) {
    clearAuthCookies(request, response);
  } else if (rotatedTokens?.accessToken) {
    setAuthCookies(request, response, rotatedTokens.accessToken, rotatedTokens.refreshToken);
  }

  copyRateLimitResponseHeaders(backendRes.headers, response.headers);

  return response;
}
