import { describe, test } from 'node:test';
import * as assert from 'node:assert';
import * as crypto from 'crypto';
import {
  normalizeBffIp,
  resolveVerifiedClientIp,
  buildBffForwardHeaders,
  copyRateLimitResponseHeaders,
} from '../lib/bff-rate-limit.ts';

describe('BFF Rate Limit IP Signing & Response Header Forwarding', () => {
  test('prefers Vercel edge IP over spoofed X-Forwarded-For left-hand entries', () => {
    const req = {
      headers: new Headers({
        'x-forwarded-for': '9.9.9.9, 198.51.100.12',
        'x-vercel-forwarded-for': '203.0.113.55',
      }),
    };
    assert.strictEqual(resolveVerifiedClientIp(req), '203.0.113.55');
  });

  test('falls back to rightmost X-Forwarded-For hop when Vercel header absent', () => {
    const req = {
      headers: new Headers({
        'x-forwarded-for': '1.2.3.4, ::ffff:198.51.100.77',
      }),
    };
    assert.strictEqual(resolveVerifiedClientIp(req), '198.51.100.77');
    assert.strictEqual(normalizeBffIp('::ffff:198.51.100.77'), '198.51.100.77');
  });

  test('signs outbound x-smn-client-ip deterministically when RATE_LIMIT_PROXY_SECRET is set', () => {
    const secret = 'test-bff-secret-at-least-16-chars';
    const req = {
      headers: new Headers({ 'x-real-ip': '198.51.100.33' }),
    };
    const headers = buildBffForwardHeaders(req, { 'Content-Type': 'application/json' }, {
      RATE_LIMIT_PROXY_SECRET: secret,
    } as any);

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
