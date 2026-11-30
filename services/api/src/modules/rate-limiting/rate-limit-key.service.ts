import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import * as net from 'net';
import type { Request } from 'express';

const DEV_SYNTHETIC_HMAC_SECRET = 'dev-synthetic-rate-limit-hmac-secret-do-not-use-in-prod';
const BFF_SIGNATURE_MAX_AGE_MS = 120_000;
export const RATE_LIMIT_PROXY_SECRET_MIN_LENGTH = 32;

export function normalizeIpAddress(raw: string | undefined | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let candidate = raw.trim();
  if (!candidate) return null;

  // Strip surrounding brackets [::1] and optional port
  if (candidate.startsWith('[')) {
    const closeIdx = candidate.indexOf(']');
    if (closeIdx > 0) {
      candidate = candidate.slice(1, closeIdx);
    }
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    // Strip IPv4:port
    candidate = candidate.slice(0, candidate.lastIndexOf(':'));
  }

  // Strip zone ID (e.g. fe80::1%eth0)
  const zoneIdx = candidate.indexOf('%');
  if (zoneIdx > 0) {
    candidate = candidate.slice(0, zoneIdx);
  }

  // Unwrap IPv4-mapped IPv6 address (::ffff:192.0.2.1 -> 192.0.2.1)
  if (candidate.toLowerCase().startsWith('::ffff:')) {
    const v4Candidate = candidate.slice(7);
    if (net.isIP(v4Candidate) === 4) {
      return v4Candidate;
    }
  }

  if (net.isIP(candidate) !== 0) {
    return candidate.toLowerCase();
  }
  return null;
}

export function normalizeRateLimitEmail(email: string | undefined | null): string | null {
  if (!email || typeof email !== 'string') return null;
  const trimmed = email.trim().toLowerCase();
  return trimmed.length > 0 && trimmed.length <= 254 ? trimmed : null;
}

export interface SignedBffHeaders extends Record<string, string> {
  'x-smn-client-ip': string;
  'x-smn-bff-ts': string;
  'x-smn-bff-sig': string;
}

export function signBffClientIpHeaders(
  clientIp: string,
  secret: string,
  nowMs: number = Date.now(),
): SignedBffHeaders {
  const normalizedIp = normalizeIpAddress(clientIp) || '0.0.0.0';
  const ts = String(nowMs);
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${ts}.${normalizedIp}`)
    .digest('hex');
  return {
    'x-smn-client-ip': normalizedIp,
    'x-smn-bff-ts': ts,
    'x-smn-bff-sig': sig,
  };
}

export function resolveRateLimitHmacSecret(env: NodeJS.ProcessEnv = process.env): string {
  const isProd = env.NODE_ENV === 'production';
  const configured = env.RATE_LIMIT_HMAC_SECRET?.trim();
  const jwtSecret = env.JWT_ACCESS_SECRET?.trim();

  if (isProd) {
    if (
      !configured ||
      configured.length < 32 ||
      configured === DEV_SYNTHETIC_HMAC_SECRET ||
      configured === 'dev-synthetic-access-secret-do-not-use-in-prod' ||
      (jwtSecret && configured === jwtSecret)
    ) {
      throw new Error(
        'RATE_LIMIT_HMAC_SECRET must be configured in production (>=32 chars and distinct from JWT_ACCESS_SECRET).',
      );
    }
    return configured;
  }

  if (configured && configured.length >= 16) {
    return configured;
  }
  return DEV_SYNTHETIC_HMAC_SECRET;
}

/**
 * Extracts verified client IPs safely (never blindly trusting client-supplied X-Forwarded-For)
 * and produces non-reversible HMAC-SHA256 rate-limit bucket keys for emails and identifiers.
 */
@Injectable()
export class RateLimitKeyService {
  private readonly logger = new Logger(RateLimitKeyService.name);
  private readonly hmacSecret: string;

  constructor() {
    this.hmacSecret = resolveRateLimitHmacSecret(process.env);
  }

  /**
   * Computes a deterministic, non-reversible keyed digest for PII/email/session keys.
   */
  hashIdentifier(namespace: string, rawValue: string): string {
    return crypto
      .createHmac('sha256', this.hmacSecret)
      .update(`${namespace}:${rawValue}`)
      .digest('hex')
      .slice(0, 32);
  }

  /**
   * Resolves the client IP safely from:
   * 1. Validated HMAC-signed BFF headers (x-smn-client-ip + x-smn-bff-ts + x-smn-bff-sig)
   * 2. Rightmost trusted proxy hop from X-Forwarded-For when TRUSTED_PROXY_HOPS > 0
   * 3. Direct TCP socket remoteAddress (unspoofable fallback)
   */
  extractClientIp(req: Pick<Request, 'headers' | 'socket'>): string {
    const bffVerifiedIp = this.verifyBffSignedClientIp(req.headers);
    if (bffVerifiedIp) {
      return bffVerifiedIp;
    }

    const trustedHops = Math.max(0, Number.parseInt(process.env.TRUSTED_PROXY_HOPS || '0', 10) || 0);
    if (trustedHops > 0) {
      const rawXff = req.headers['x-forwarded-for'];
      const xffString = Array.isArray(rawXff) ? rawXff.join(',') : rawXff;
      if (typeof xffString === 'string' && xffString.trim()) {
        const parsedHops = xffString
          .split(',')
          .map((part) => normalizeIpAddress(part))
          .filter((ip): ip is string => Boolean(ip));
        // Only trust rightmost hop indexing when chain has at least trustedHops entries;
        // if fewer entries exist than configured trusted hops, fall back safely to peer socket IP.
        if (parsedHops.length >= trustedHops) {
          return parsedHops[parsedHops.length - trustedHops];
        }
      }
    }

    const socketIp = normalizeIpAddress(req.socket?.remoteAddress);
    if (socketIp) {
      return socketIp;
    }

    this.logger.warn('Unable to resolve peer socket IP; defaulting to anonymized fallback bucket');
    return '0.0.0.0';
  }

  private verifyBffSignedClientIp(headers: Request['headers']): string | null {
    const proxySecret = process.env.RATE_LIMIT_PROXY_SECRET?.trim();
    if (!proxySecret || proxySecret.length < RATE_LIMIT_PROXY_SECRET_MIN_LENGTH) {
      return null;
    }

    const rawIp = this.readSingleHeader(headers['x-smn-client-ip']);
    const rawTs = this.readSingleHeader(headers['x-smn-bff-ts']);
    const rawSig = this.readSingleHeader(headers['x-smn-bff-sig']);
    if (!rawIp || !rawTs || !rawSig) {
      return null;
    }

    const normalizedIp = normalizeIpAddress(rawIp);
    const tsMs = Number(rawTs);
    if (!normalizedIp || !Number.isFinite(tsMs)) {
      return null;
    }

    const ageMs = Math.abs(Date.now() - tsMs);
    if (ageMs > BFF_SIGNATURE_MAX_AGE_MS) {
      return null;
    }

    const expectedHex = crypto
      .createHmac('sha256', proxySecret)
      .update(`${rawTs}.${normalizedIp}`)
      .digest('hex');

    const a = Buffer.from(rawSig, 'utf8');
    const b = Buffer.from(expectedHex, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    return normalizedIp;
  }

  private readSingleHeader(value: string | string[] | undefined): string | null {
    if (typeof value === 'string') return value.trim() || null;
    if (Array.isArray(value) && typeof value[0] === 'string') {
      return value[0].trim() || null;
    }
    return null;
  }

  maskIpForLog(ip: string): string {
    return `ip:${this.hashIdentifier('log_ip', ip).slice(0, 12)}`;
  }

  buildScopedKey(params: {
    policyName: string;
    ruleId: string;
    scope: 'ip' | 'email' | 'ip_email' | 'account' | 'ip_account' | 'account_target' | 'reviewer';
    clientIp: string;
    email?: string | null;
    accountId?: string | null;
    targetId?: string | null;
    reviewerId?: string | null;
  }): string | null {
    const prefix = `smn:rl:v1:${params.policyName}:${params.ruleId}`;
    switch (params.scope) {
      case 'ip':
        return `${prefix}:ip:${this.hashIdentifier('ip', params.clientIp)}`;
      case 'email': {
        const normalized = normalizeRateLimitEmail(params.email);
        if (!normalized) return null;
        return `${prefix}:em:${this.hashIdentifier('email', normalized)}`;
      }
      case 'ip_email': {
        const normalized = normalizeRateLimitEmail(params.email);
        if (!normalized) return null;
        return `${prefix}:ipe:${this.hashIdentifier(
          'ip_email',
          `${params.clientIp}|${normalized}`,
        )}`;
      }
      case 'account': {
        if (!params.accountId) return null;
        return `${prefix}:acct:${this.hashIdentifier('acct', params.accountId)}`;
      }
      case 'ip_account': {
        const idPart = params.accountId
          ? `acct:${this.hashIdentifier('acct', params.accountId)}`
          : `ip:${this.hashIdentifier('ip', params.clientIp)}`;
        return `${prefix}:${idPart}`;
      }
      case 'account_target': {
        if (!params.accountId || !params.targetId) return null;
        return `${prefix}:at:${this.hashIdentifier(
          'acct_target',
          `${params.accountId}|${params.targetId}`,
        )}`;
      }
      case 'reviewer': {
        if (!params.reviewerId) {
          return null;
        }
        return `${prefix}:rev:${this.hashIdentifier('rev', params.reviewerId)}`;
      }
      default:
        return null;
    }
  }
}
