import * as crypto from 'crypto';

export const RATE_LIMIT_FORWARD_HEADERS = [
  'retry-after',
  'ratelimit-limit',
  'ratelimit-remaining',
  'ratelimit-reset',
] as const;

export interface HeaderReadableRequest {
  headers: { get(name: string): string | null };
  ip?: string;
}

export function normalizeBffIp(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let candidate = raw.trim();
  if (!candidate) return null;

  if (candidate.startsWith('[')) {
    const closeIdx = candidate.indexOf(']');
    if (closeIdx > 0) candidate = candidate.slice(1, closeIdx);
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    candidate = candidate.slice(0, candidate.lastIndexOf(':'));
  }

  const zoneIdx = candidate.indexOf('%');
  if (zoneIdx > 0) candidate = candidate.slice(0, zoneIdx);

  if (candidate.toLowerCase().startsWith('::ffff:')) {
    candidate = candidate.slice(7);
  }

  const ipv4Ok =
    /^(\d{1,3}\.){3}\d{1,3}$/.test(candidate) &&
    candidate.split('.').every((oct) => Number(oct) >= 0 && Number(oct) <= 255);
  const ipv6Ok = candidate.includes(':') && /^[0-9a-fA-F:]+$/.test(candidate);
  if (ipv4Ok || ipv6Ok) {
    return candidate.toLowerCase();
  }
  return null;
}

/**
 * Extracts verified client IP from trusted hosting platform headers inside BFF,
 * ignoring arbitrary left-side spoofed X-Forwarded-For values.
 */
export function resolveVerifiedClientIp(request: HeaderReadableRequest): string | null {
  const vercelIp = normalizeBffIp(request.headers.get('x-vercel-forwarded-for')?.split(',').pop());
  if (vercelIp) return vercelIp;

  const cfIp = normalizeBffIp(request.headers.get('cf-connecting-ip'));
  if (cfIp) return cfIp;

  const realIp = normalizeBffIp(request.headers.get('x-real-ip'));
  if (realIp) return realIp;

  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const parts = xff
      .split(',')
      .map((part) => normalizeBffIp(part))
      .filter((ip): ip is string => Boolean(ip));
    if (parts.length > 0) {
      return parts[parts.length - 1];
    }
  }

  const directIp = normalizeBffIp(request.ip);
  if (directIp) return directIp;

  const host = request.headers.get('host') || '';
  if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
    return '127.0.0.1';
  }
  return null;
}

export function buildBffForwardHeaders(
  request: HeaderReadableRequest,
  baseHeaders: Record<string, string> = {},
  env: NodeJS.ProcessEnv = process.env,
): Record<string, string> {
  const headers: Record<string, string> = { ...baseHeaders };
  const proxySecret = env.RATE_LIMIT_PROXY_SECRET?.trim();
  const clientIp = resolveVerifiedClientIp(request);

  if (proxySecret && proxySecret.length >= 16 && clientIp) {
    const ts = String(Date.now());
    const sig = crypto
      .createHmac('sha256', proxySecret)
      .update(`${ts}.${clientIp}`)
      .digest('hex');
    headers['x-smn-client-ip'] = clientIp;
    headers['x-smn-bff-ts'] = ts;
    headers['x-smn-bff-sig'] = sig;
  }

  return headers;
}

export function copyRateLimitResponseHeaders(source: Headers, target: Headers): void {
  for (const header of RATE_LIMIT_FORWARD_HEADERS) {
    const value = source.get(header);
    if (value !== null && value !== '') {
      target.set(header, value);
    }
  }
}
