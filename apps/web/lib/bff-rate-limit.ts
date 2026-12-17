import * as crypto from 'crypto';

export const RATE_LIMIT_FORWARD_HEADERS = [
  'retry-after',
  'ratelimit-limit',
  'ratelimit-remaining',
  'ratelimit-reset',
] as const;

export const RATE_LIMIT_PROXY_SECRET_MIN_LENGTH = 32;

export type BffTrustedIpSource = 'vercel' | 'cloudflare' | 'proxy' | 'none';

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

export function resolveBffTrustedIpSource(env: NodeJS.ProcessEnv = process.env): BffTrustedIpSource {
  const configured = env.BFF_TRUSTED_IP_SOURCE?.trim().toLowerCase();
  if (
    configured === 'vercel' ||
    configured === 'cloudflare' ||
    configured === 'proxy' ||
    configured === 'none'
  ) {
    return configured;
  }
  if (env.VERCEL === '1') {
    return 'vercel';
  }
  return 'none';
}

/**
 * Extracts verified client IP strictly according to the declared edge topology (BFF_TRUSTED_IP_SOURCE):
 * - 'vercel': trusts edge-set x-vercel-forwarded-for / x-real-ip, ignoring spoofable cf-connecting-ip and x-forwarded-for.
 * - 'cloudflare': trusts edge-set cf-connecting-ip only.
 * - 'proxy': reads rightmost BFF_TRUSTED_PROXY_HOPS from x-forwarded-for only when chain length >= hops.
 * - 'none': ignores ALL forwarding headers (x-forwarded-for, x-real-ip, cf-connecting-ip, x-vercel-forwarded-for).
 */
export function resolveVerifiedClientIp(
  request: HeaderReadableRequest,
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  const source = resolveBffTrustedIpSource(env);

  if (source === 'vercel') {
    const vercelForwarded = request.headers.get('x-vercel-forwarded-for');
    if (vercelForwarded) {
      const firstValid = vercelForwarded
        .split(',')
        .map((part) => normalizeBffIp(part))
        .find((ip): ip is string => Boolean(ip));
      if (firstValid) return firstValid;
    }
    const realIp = normalizeBffIp(request.headers.get('x-real-ip'));
    if (realIp) return realIp;
  } else if (source === 'cloudflare') {
    const cfIp = normalizeBffIp(request.headers.get('cf-connecting-ip'));
    if (cfIp) return cfIp;
  } else if (source === 'proxy') {
    const trustedHops = Math.max(
      1,
      Number.parseInt(env.BFF_TRUSTED_PROXY_HOPS || '1', 10) || 1,
    );
    const xff = request.headers.get('x-forwarded-for');
    if (xff) {
      const parts = xff
        .split(',')
        .map((part) => normalizeBffIp(part))
        .filter((ip): ip is string => Boolean(ip));
      if (parts.length >= trustedHops) {
        return parts[parts.length - trustedHops];
      }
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
  const clientIp = resolveVerifiedClientIp(request, env);

  if (proxySecret && proxySecret.length >= RATE_LIMIT_PROXY_SECRET_MIN_LENGTH && clientIp) {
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
