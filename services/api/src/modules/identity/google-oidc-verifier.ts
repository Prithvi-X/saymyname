import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';
import * as jose from 'jose';
import { normalizeInstitutionalEmail } from '@saymyname/validation';

export interface VerifiedGoogleIdentity {
  sub: string;
  email: string;
  emailVerified: true;
  hd: string | null;
}

const GOOGLE_JWKS_URL = new URL('https://www.googleapis.com/oauth2/v3/certs');
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

let cachedRemoteJwks: ReturnType<typeof jose.createRemoteJWKSet> | null = null;

function getGoogleJwks(): ReturnType<typeof jose.createRemoteJWKSet> {
  if (!cachedRemoteJwks) {
    cachedRemoteJwks = jose.createRemoteJWKSet(GOOGLE_JWKS_URL, {
      cooldownDuration: 30_000,
      cacheMaxAge: 600_000,
    });
  }
  return cachedRemoteJwks;
}

export function timingSafeHashEquals(rawValue: string, expectedSha256Hex: string): boolean {
  const actualHex = crypto.createHash('sha256').update(rawValue).digest('hex');
  const a = Buffer.from(actualHex, 'utf8');
  const b = Buffer.from(expectedSha256Hex, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function verifyGoogleIdToken(params: {
  idToken: string;
  clientId: string;
  expectedNonceHash: string;
  jwks?: jose.JWTVerifyGetKey;
  nowSeconds?: number;
}): Promise<VerifiedGoogleIdentity> {
  if (!params.idToken || typeof params.idToken !== 'string') {
    throw new UnauthorizedException('Google ID token was not provided.');
  }

  const keyResolver = params.jwks ?? (getGoogleJwks() as unknown as jose.JWTVerifyGetKey);

  let payload: jose.JWTPayload;
  try {
    const result = await jose.jwtVerify(params.idToken, keyResolver, {
      issuer: GOOGLE_ISSUERS,
      audience: params.clientId,
      clockTolerance: 60,
      ...(typeof params.nowSeconds === 'number'
        ? { currentDate: new Date(params.nowSeconds * 1000) }
        : {}),
    });
    payload = result.payload;
  } catch {
    throw new UnauthorizedException({
      code: 'GOOGLE_TOKEN_INVALID',
      message: 'Google authentication token could not be verified.',
    });
  }

  const nowSec =
    typeof params.nowSeconds === 'number' ? params.nowSeconds : Math.floor(Date.now() / 1000);
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 120) {
    throw new UnauthorizedException({
      code: 'GOOGLE_TOKEN_INVALID',
      message: 'Google authentication token issued-at claim is invalid.',
    });
  }

  if (typeof payload.exp !== 'number') {
    throw new UnauthorizedException({
      code: 'GOOGLE_TOKEN_INVALID',
      message: 'Google authentication token expiration is missing.',
    });
  }

  const nonce = typeof payload.nonce === 'string' ? payload.nonce : '';
  if (!nonce || !timingSafeHashEquals(nonce, params.expectedNonceHash)) {
    throw new UnauthorizedException({
      code: 'GOOGLE_NONCE_MISMATCH',
      message: 'Google authentication nonce validation failed.',
    });
  }

  if (typeof payload.azp === 'string' && payload.azp !== params.clientId) {
    throw new UnauthorizedException({
      code: 'GOOGLE_AUDIENCE_INVALID',
      message: 'Google authorized party did not match configured client.',
    });
  }

  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  if (!sub) {
    throw new UnauthorizedException({
      code: 'GOOGLE_SUBJECT_MISSING',
      message: 'Google identity subject claim is missing.',
    });
  }

  const email = typeof payload.email === 'string' ? normalizeInstitutionalEmail(payload.email) : '';
  if (!email || !email.includes('@')) {
    throw new UnauthorizedException({
      code: 'GOOGLE_EMAIL_MISSING',
      message: 'Google account did not supply an email address.',
    });
  }

  if (payload.email_verified !== true) {
    throw new UnauthorizedException({
      code: 'GOOGLE_EMAIL_UNVERIFIED',
      message: 'Your Google account email must be verified with Google before continuing.',
    });
  }

  const hd =
    typeof payload.hd === 'string' && payload.hd.trim()
      ? payload.hd.trim().toLowerCase()
      : null;

  return {
    sub,
    email,
    emailVerified: true,
    hd,
  };
}

export async function exchangeGoogleAuthorizationCode(params: {
  code: string;
  codeVerifier: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<{ idToken: string; accessToken: string | null; grantedScope: string }> {
  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    code: params.code,
    code_verifier: params.codeVerifier,
    redirect_uri: params.redirectUri,
    client_id: params.clientId,
    client_secret: params.clientSecret,
  });

  let res: Response;
  try {
    res = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ServiceUnavailableException({
      code: 'GOOGLE_PROVIDER_UNAVAILABLE',
      message: 'Google authentication is temporarily unavailable. Please try again or use email sign-in.',
    });
  }

  const data = (await res.json().catch(() => ({}))) as {
    id_token?: string;
    access_token?: string;
    scope?: string;
    error?: string;
  };

  if (!res.ok) {
    if (res.status === 400 && (data.error === 'invalid_grant' || data.error === 'redirect_uri_mismatch')) {
      throw new UnauthorizedException({
        code: data.error === 'redirect_uri_mismatch' ? 'GOOGLE_CONFIG_ERROR' : 'GOOGLE_CODE_INVALID',
        message: 'Google authorization expired or could not be verified. Please start sign-in again.',
      });
    }
    throw new ServiceUnavailableException({
      code: 'GOOGLE_PROVIDER_UNAVAILABLE',
      message: 'Google authentication could not complete right now. Please try again shortly.',
    });
  }

  if (!data.id_token || typeof data.id_token !== 'string') {
    throw new UnauthorizedException({
      code: 'GOOGLE_TOKEN_INVALID',
      message: 'Google did not return an identity assertion.',
    });
  }

  return {
    idToken: data.id_token,
    accessToken:
      typeof data.access_token === 'string' && data.access_token.trim()
        ? data.access_token.trim()
        : null,
    grantedScope: typeof data.scope === 'string' ? data.scope : '',
  };
}
