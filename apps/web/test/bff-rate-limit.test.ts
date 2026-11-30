import { describe, test } from 'node:test';
import * as assert from 'node:assert';
import * as crypto from 'crypto';
import {
  normalizeBffIp,
  resolveBffTrustedIpSource,
  resolveVerifiedClientIp,
  buildBffForwardHeaders,
  copyRateLimitResponseHeaders,
} from '../lib/bff-rate-limit.ts';

describe('BFF Rate Limit IP Signing, Topology Trust & Response Header Forwarding', () => {
  test('mode "none" ignores spoofed XFF, X-Real-IP, CF-Connecting-IP, and X-Vercel-Forwarded-For headers', () => {
    const req = {
      headers: new Headers({
        'x-forwarded-for': '9.9.9.9, 198.51.100.12',
        'x-real-ip': '198.51.100.22',
        'cf-connecting-ip': '198.51.100.33',
        'x-vercel-forwarded-for': '203.0.113.55',
      }),
    };
    assert.strictEqual(resolveBffTrustedIpSource({} as any), 'none');
    assert.strictEqual(resolveVerifiedClientIp(req, {} as any), null);

    // Localhost fallback still returns loopback for local dev when no proxy topology is configured
    const localReq = {
      headers: new Headers({
        host: 'localhost:3000',
        'cf-connecting-ip': '198.51.100.99',
      }),
    };
    assert.strictEqual(resolveVerifiedClientIp(localReq, {} as any), '127.0.0.1');
  });

  test('mode "vercel" trusts Vercel edge header and ignores spoofed cf-connecting-ip and XFF', () => {
    const req = {
      headers: new Headers({
        'cf-connecting-ip': '198.51.100.99',
        'x-forwarded-for': '9.9.9.9, 198.51.100.12',
        'x-vercel-forwarded-for': '203.0.113.55',
      }),
    };
    assert.strictEqual(
      resolveVerifiedClientIp(req, { VERCEL: '1' } as any),
      '203.0.113.55',
    );
  });

  test('mode "cloudflare" trusts cf-connecting-ip and ignores x-vercel-forwarded-for and x-real-ip', () => {
    const req = {
      headers: new Headers({
        'x-vercel-forwarded-for': '203.0.113.55',
        'x-real-ip': '198.51.100.22',
        'cf-connecting-ip': '198.51.100.88',
      }),
    };
    assert.strictEqual(
      resolveVerifiedClientIp(req, { BFF_TRUSTED_IP_SOURCE: 'cloudflare' } as any),
      '198.51.100.88',
    );
  });

  test('mode "proxy" resolves rightmost X-Forwarded-For hop strictly matching BFF_TRUSTED_PROXY_HOPS', () => {
    const req = {
      headers: new Headers({
        'x-forwarded-for': '1.2.3.4, ::ffff:198.51.100.77',
        'x-vercel-forwarded-for': '203.0.113.55',
      }),
    };
    assert.strictEqual(
      resolveVerifiedClientIp(req, {
        BFF_TRUSTED_IP_SOURCE: 'proxy',
        BFF_TRUSTED_PROXY_HOPS: '1',
      } as any),
      '198.51.100.77',
    );
    assert.strictEqual(normalizeBffIp('::ffff:198.51.100.77'), '198.51.100.77');

    // Insufficient hops compared to BFF_TRUSTED_PROXY_HOPS fails closed rather than trusting left-hand header
    assert.strictEqual(
      resolveVerifiedClientIp(
        { headers: new Headers({ 'x-forwarded-for': '1.2.3.4' }) },
        { BFF_TRUSTED_IP_SOURCE: 'proxy', BFF_TRUSTED_PROXY_HOPS: '2' } as any,
      ),
      null,
    );
  });

  test('signs outbound x-smn-client-ip only when RATE_LIMIT_PROXY_SECRET >= 32 chars', () => {
    const req = {
      headers: new Headers({ 'x-vercel-forwarded-for': '198.51.100.33' }),
    };

    const shortHeaders = buildBffForwardHeaders(
      req,
      { 'Content-Type': 'application/json' },
      { RATE_LIMIT_PROXY_SECRET: 'too-short-secret', BFF_TRUSTED_IP_SOURCE: 'vercel' } as any,
    );
    assert.strictEqual(shortHeaders['x-smn-client-ip'], undefined);
    assert.strictEqual(shortHeaders['x-smn-bff-sig'], undefined);

    const secret = 'test-bff-secret-at-least-32-chars-minimum';
    const headers = buildBffForwardHeaders(
      req,
      { 'Content-Type': 'application/json' },
      { RATE_LIMIT_PROXY_SECRET: secret, BFF_TRUSTED_IP_SOURCE: 'vercel' } as any,
    );

    assert.strictEqual(headers['x-smn-client-ip'], '198.51.100.33');
    assert.ok(headers['x-smn-bff-ts']);
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${headers['x-smn-bff-ts']}.198.51.100.33`)
      .digest('hex');
    assert.strictEqual(headers['x-smn-bff-sig'], expectedSig);
  });

  test('copies Retry-After and RateLimit-* headers cleanly to BFF response headers', () => {
    const src = new Headers({
      'retry-after': '42',
      'ratelimit-limit': '15',
      'ratelimit-remaining': '0',
      'ratelimit-reset': '1700000100',
      'x-internal-debug': 'do-not-copy',
    });
    const dst = new Headers();
    copyRateLimitResponseHeaders(src, dst);

    assert.strictEqual(dst.get('retry-after'), '42');
    assert.strictEqual(dst.get('ratelimit-limit'), '15');
    assert.strictEqual(dst.get('ratelimit-remaining'), '0');
    assert.strictEqual(dst.get('ratelimit-reset'), '1700000100');
    assert.strictEqual(dst.get('x-internal-debug'), null);
  });
});
