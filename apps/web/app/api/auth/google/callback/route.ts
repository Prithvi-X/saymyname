import { NextRequest, NextResponse } from 'next/server';
import { AccountLifecycleState } from '@saymyname/contracts';
import {
  ACCESS_COOKIE,
  OAUTH_INTENT_COOKIE,
  OAUTH_TX_COOKIE,
  REFRESH_COOKIE,
  clearGoogleSignupCookie,
  clearOAuthTransactionCookies,
  getBackendBaseUrl,
  refreshBffSessionTokens,
  resolveRequestOrigin,
  setAuthCookies,
  setGoogleSignupCookie,
} from '../../../../../lib/server-bff';
import { isSafeInternalReturnPath } from '../../../../../lib/return-path';

function mapOAuthErrorCode(backendCode?: string, status?: number): string {
  switch (backendCode) {
    case 'OAUTH_CANCELLED':
      return 'cancelled';
    case 'OAUTH_STATE_INVALID':
      return 'state_invalid';
    case 'OAUTH_TX_MISMATCH':
      return 'tx_mismatch';
    case 'GOOGLE_EMAIL_UNVERIFIED':
      return 'email_unverified';
    case 'GOOGLE_ALREADY_LINKED':
      return 'already_linked';
    case 'ACCOUNT_HAS_GOOGLE':
      return 'account_has_google';
    case 'ACCOUNT_SUSPENDED':
      return 'suspended';
    case 'OAUTH_RATE_LIMITED':
      return 'rate_limited';
    case 'INSTITUTIONAL_GOOGLE_REQUIRED':
      return 'institutional_required';
    case 'ACCOUNT_EXISTS_LINK_REQUIRED':
      return 'link_required';
    case 'GOOGLE_EMAIL_MISMATCH':
      return 'email_mismatch';
    case 'GOOGLE_CONFIG_ERROR':
    case 'GOOGLE_PROVIDER_UNAVAILABLE':
      return 'unavailable';
    default:
      if (status === 429) return 'rate_limited';
      if (status === 403) return 'suspended';
      if (status === 409) return 'already_linked';
      if (status && status >= 500) return 'unavailable';
      return 'failed';
  }
}

function resolveErrorRedirectBase(intentCookie: string | undefined): string {
  if (intentCookie === 'link') return '/profile?tab=account';
  if (intentCookie === 'signup' || intentCookie === 'birthday_retry') return '/onboarding';
  return '/login';
}

export async function GET(request: NextRequest) {
  const origin = resolveRequestOrigin(request);
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code') || undefined;
  const state = searchParams.get('state') || undefined;
  const oauthError = searchParams.get('error') || undefined;

  const txBindingToken = request.cookies.get(OAUTH_TX_COOKIE)?.value || '';
  const intentCookie = request.cookies.get(OAUTH_INTENT_COOKIE)?.value;
  const isMobileFlow = request.cookies.get('smn_oauth_mobile')?.value === '1';
  const rawMobileRedirect = request.cookies.get('smn_oauth_mobile_redirect')?.value || '';
  const mobileRedirectBase =
    rawMobileRedirect.startsWith('saymyname://') ||
    rawMobileRedirect.startsWith('exp://') ||
    rawMobileRedirect.startsWith('exps://')
      ? rawMobileRedirect
      : 'saymyname://auth/callback';

  const clearMobileFlag = (res: NextResponse) => {
    if (isMobileFlow) {
      res.cookies.set('smn_oauth_mobile', '', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      });
      res.cookies.set('smn_oauth_mobile_redirect', '', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      });
    }
  };

  const redirectWithError = (errorKey: string) => {
    if (isMobileFlow) {
      const mobileErr = `${mobileRedirectBase}?error=${encodeURIComponent(errorKey)}`;
      const res = NextResponse.redirect(mobileErr);
      clearOAuthTransactionCookies(request, res);
      clearMobileFlag(res);
      return res;
    }
    const basePath = resolveErrorRedirectBase(intentCookie);
    const target = new URL(basePath, origin);
    target.searchParams.set('oauth_error', errorKey);
    const res = NextResponse.redirect(target);
    clearOAuthTransactionCookies(request, res);
    return res;
  };

  if (!txBindingToken || !state) {
    return redirectWithError(oauthError === 'access_denied' ? 'cancelled' : 'state_invalid');
  }

  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value || '';
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value || '';
  let rotatedTokens: { accessToken: string; refreshToken: string } | null = null;

  if (
    !accessToken &&
    refreshToken &&
    (intentCookie === 'link' || intentCookie === 'birthday_retry')
  ) {
    rotatedTokens = await refreshBffSessionTokens(refreshToken);
    if (rotatedTokens) accessToken = rotatedTokens.accessToken;
  }

  try {
    const backendRes = await fetch(`${getBackendBaseUrl()}/identity/google/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({
        ...(code ? { code } : {}),
        state,
        ...(oauthError ? { error: oauthError } : {}),
        txBindingToken,
      }),
      cache: 'no-store',
    });

    const data = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return redirectWithError(mapOAuthErrorCode(data?.code, backendRes.status));
    }

    if (data.outcome === 'linked') {
      const target = new URL('/profile', origin);
      target.searchParams.set('tab', 'account');
      target.searchParams.set('google_linked', '1');
      const res = NextResponse.redirect(target);
      clearOAuthTransactionCookies(request, res);
      if (rotatedTokens) {
        setAuthCookies(request, res, rotatedTokens.accessToken, rotatedTokens.refreshToken);
      }
      return res;
    }

    if (data.outcome === 'authenticated' && data.accessToken) {
      if (isMobileFlow) {
        // Use URL fragment (#) so tokens are never transmitted in HTTP requests or logged by proxies
        const hash = new URLSearchParams({
          at: String(data.accessToken),
          rt: String(data.refreshToken || ''),
        }).toString();
        const res = NextResponse.redirect(`${mobileRedirectBase}#${hash}`);
        clearOAuthTransactionCookies(request, res);
        clearGoogleSignupCookie(request, res);
        clearMobileFlag(res);
        return res;
      }
      const safeReturn = isSafeInternalReturnPath(data.returnPath) ? data.returnPath : '/discover';
      const destination =
        data.lifecycleState === AccountLifecycleState.ACTIVE_MEMBER ? safeReturn : '/onboarding';
      const res = NextResponse.redirect(new URL(destination, origin));
      clearOAuthTransactionCookies(request, res);
      clearGoogleSignupCookie(request, res);
      setAuthCookies(request, res, data.accessToken, data.refreshToken);
      return res;
    }

    if (data.outcome === 'resume_otp' && data.email) {
      if (isMobileFlow) {
        const res = NextResponse.redirect(
          `${mobileRedirectBase}?status=otp_required&email=${encodeURIComponent(String(data.email))}`,
        );
        clearOAuthTransactionCookies(request, res);
        clearGoogleSignupCookie(request, res);
        clearMobileFlag(res);
        return res;
      }
      const target = new URL('/onboarding', origin);
      target.searchParams.set('stage', 'otp');
      target.searchParams.set('email', String(data.email));
      if (isSafeInternalReturnPath(data.returnPath)) {
        target.searchParams.set('returnUrl', data.returnPath);
      }
      const res = NextResponse.redirect(target);
      clearOAuthTransactionCookies(request, res);
      clearGoogleSignupCookie(request, res);
      return res;
    }

    if (data.outcome === 'needs_onboarding' && data.signupReservationToken) {
      if (isMobileFlow) {
        const res = NextResponse.redirect(
          `${mobileRedirectBase}?error=complete_signup_on_web`,
        );
        clearOAuthTransactionCookies(request, res);
        clearMobileFlag(res);
        return res;
      }
      const target = new URL('/onboarding', origin);
      target.searchParams.set('google', '1');
      if (data.initiatedIntent === 'signin') {
        target.searchParams.set('from', 'signin');
      }
      if (isSafeInternalReturnPath(data.returnPath)) {
        target.searchParams.set('returnUrl', data.returnPath);
      }
      const res = NextResponse.redirect(target);
      clearOAuthTransactionCookies(request, res);
      setGoogleSignupCookie(request, res, data.signupReservationToken);
      return res;
    }

    return redirectWithError('failed');
  } catch {
    return redirectWithError('unavailable');
  }
}
