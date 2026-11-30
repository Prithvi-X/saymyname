import { test, describe } from 'node:test';
import * as assert from 'node:assert';
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ValidationPipe,
  Module,
} from '@nestjs/common';
import { NestFactory, APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { MemoryRateLimitStore } from '../src/modules/rate-limiting/stores/memory-rate-limit.store';
import {
  RateLimitKeyService,
  normalizeIpAddress,
  signBffClientIpHeaders,
  resolveRateLimitHmacSecret,
} from '../src/modules/rate-limiting/rate-limit-key.service';
import {
  RateLimitingService,
  createConfiguredRateLimitStore,
} from '../src/modules/rate-limiting/rate-limiting.service';
import { RateLimitGuard } from '../src/modules/rate-limiting/rate-limiting.guard';
import { RateLimitExceptionFilter } from '../src/modules/rate-limiting/rate-limit-exception.filter';
import {
  RateLimitPolicy,
  resolvePolicyDefinition,
} from '../src/modules/rate-limiting/rate-limit-policy';
import { CryptoService } from '../src/modules/identity/security/crypto.service';
import { JwtAuthGuard } from '../src/modules/identity/guards/jwt-auth.guard';
import { IdentityService } from '../src/modules/identity/identity.service';
import { VerificationService } from '../src/modules/verification/verification.service';
import { ReviewerGuard } from '../src/modules/verification/reviewer.guard';
import { HealthController } from '../src/modules/health/health.controller';

function withEnv<T>(patch: Record<string, string | undefined>, fn: () => Promise<T> | T): Promise<T> | T {
  const prev: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(patch)) {
    prev[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  const restore = () => {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
  try {
    const out = fn();
    if (out && typeof (out as Promise<T>).then === 'function') {
      return (out as Promise<T>).finally(restore);
    }
    restore();
    return out;
  } catch (err) {
    restore();
    throw err;
  }
}

describe('Rate Limiting Core Unit & Production Guardrails', () => {
  test('IPv4, IPv6, IPv4-mapped IPv6, bracket/port stripping, and invalid inputs normalize strictly', () => {
    assert.strictEqual(normalizeIpAddress('::ffff:203.0.113.10'), '203.0.113.10');
    assert.strictEqual(normalizeIpAddress('203.0.113.10:54321'), '203.0.113.10');
    assert.strictEqual(normalizeIpAddress('[2001:DB8::1]:443'), '2001:db8::1');
    assert.strictEqual(normalizeIpAddress('fe80::1%eth0'), 'fe80::1');
    assert.strictEqual(normalizeIpAddress('not-an-ip; drop table'), null);
  });

  test('Production refuses weak/missing/JWT-reused HMAC secret and rejects memory store', async () => {
    await withEnv(
      {
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'prod-jwt-secret-must-be-long-and-distinct-1234',
        RATE_LIMIT_HMAC_SECRET: undefined,
      },
      () => {
        assert.throws(
          () => resolveRateLimitHmacSecret(process.env),
          /RATE_LIMIT_HMAC_SECRET must be configured in production/,
        );

        process.env.RATE_LIMIT_HMAC_SECRET = 'prod-jwt-secret-must-be-long-and-distinct-1234';
        assert.throws(
          () => resolveRateLimitHmacSecret(process.env),
          /distinct from JWT_ACCESS_SECRET/,
        );

        process.env.RATE_LIMIT_HMAC_SECRET = 'short';
        assert.throws(
          () => resolveRateLimitHmacSecret(process.env),
          /RATE_LIMIT_HMAC_SECRET must be configured in production/,
        );

        process.env.RATE_LIMIT_STORE = 'memory';
        assert.throws(
          () => createConfiguredRateLimitStore(process.env),
          /RATE_LIMIT_STORE=memory is not permitted in NODE_ENV=production/,
        );
      },
    );
  });

  test('Production without Redis URL creates fail-closed Redis store (503 on enforce, healthy ping=false)', async () => {
    await withEnv(
      {
        NODE_ENV: 'production',
        RATE_LIMIT_STORE: 'redis',
        REDIS_URL: undefined,
        RATE_LIMIT_REDIS_URL: undefined,
        RATE_LIMIT_HMAC_SECRET: 'prod-rate-limit-hmac-secret-minimum-32-chars-distinct',
        JWT_ACCESS_SECRET: 'prod-jwt-access-secret-minimum-32-chars-completely-different',
      },
      async () => {
        const keyService = new RateLimitKeyService();
        const store = createConfiguredRateLimitStore(process.env);
        const svc = new RateLimitingService(keyService, store);

        const health = await svc.checkHealth();
        assert.strictEqual(health.store, 'redis');
        assert.strictEqual(health.ready, false);
        assert.strictEqual(health.status, 'unavailable');

        await assert.rejects(
          () => svc.enforcePolicy({ policyName: 'auth_login', clientIp: '198.51.100.5', email: '21f1@ds.study.iitm.ac.in' }),
          (err: any) => err.status === 503,
        );
        await svc.onModuleDestroy();
      },
    );
  });

  test('RateLimitKeyService blocks header spoofing and validates HMAC-signed BFF headers only', async () => {
    await withEnv(
      {
        NODE_ENV: 'test',
        RATE_LIMIT_PROXY_SECRET: 'bff-hmac-proxy-secret-minimum-32-chars-ok',
        TRUSTED_PROXY_HOPS: '0',
      },
      () => {
        const keySvc = new RateLimitKeyService();

        // Untrusted client sends spoofed X-Forwarded-For, X-Real-IP, CF-Connecting-IP, X-Vercel-Forwarded-For & fake BFF sig
        const spoofedReq: any = {
          headers: {
            'x-forwarded-for': '198.51.100.99',
            'x-real-ip': '198.51.100.88',
            'cf-connecting-ip': '198.51.100.66',
            'x-vercel-forwarded-for': '198.51.100.55',
            'x-smn-client-ip': '198.51.100.77',
            'x-smn-bff-ts': String(Date.now()),
            'x-smn-bff-sig': 'deadbeef',
          },
          socket: { remoteAddress: '::ffff:203.0.113.1' },
        };
        assert.strictEqual(keySvc.extractClientIp(spoofedReq), '203.0.113.1');

        // Expired BFF signature rejected
        const expiredHeaders = signBffClientIpHeaders(
          '198.51.100.77',
          process.env.RATE_LIMIT_PROXY_SECRET!,
          Date.now() - 300_000,
        );
        assert.strictEqual(
          keySvc.extractClientIp({ headers: expiredHeaders, socket: { remoteAddress: '10.0.0.5' } } as any),
          '10.0.0.5',
        );

        // Short (< 32 chars) RATE_LIMIT_PROXY_SECRET fails closed and ignores BFF headers
        process.env.RATE_LIMIT_PROXY_SECRET = 'short-secret-under-32';
        const shortSecretSigned = signBffClientIpHeaders('198.51.100.77', process.env.RATE_LIMIT_PROXY_SECRET);
        assert.strictEqual(
          keySvc.extractClientIp({ headers: shortSecretSigned, socket: { remoteAddress: '10.0.0.5' } } as any),
          '10.0.0.5',
        );

        // Restore valid >= 32-char secret -> accepted
        process.env.RATE_LIMIT_PROXY_SECRET = 'bff-hmac-proxy-secret-minimum-32-chars-ok';
        const validHeaders = signBffClientIpHeaders(
          '198.51.100.77',
          process.env.RATE_LIMIT_PROXY_SECRET!,
        );
        assert.strictEqual(
          keySvc.extractClientIp({ headers: validHeaders, socket: { remoteAddress: '10.0.0.5' } } as any),
          '198.51.100.77',
        );

        // With TRUSTED_PROXY_HOPS=1, takes rightmost IP (appended by proxy), ignoring left-side XFF and edge-header spoofs
        process.env.TRUSTED_PROXY_HOPS = '1';
        assert.strictEqual(
          keySvc.extractClientIp({
            headers: {
              'x-forwarded-for': '9.9.9.9, 198.51.100.44',
              'cf-connecting-ip': '198.51.100.66',
              'x-real-ip': '198.51.100.88',
              'x-vercel-forwarded-for': '198.51.100.55',
            },
            socket: { remoteAddress: '127.0.0.1' },
          } as any),
          '198.51.100.44',
        );

        // With TRUSTED_PROXY_HOPS=2 when chain has fewer than 2 hops, falls back safely to socket IP (no underflow onto spoofed XFF)
        process.env.TRUSTED_PROXY_HOPS = '2';
        assert.strictEqual(
          keySvc.extractClientIp({
            headers: { 'x-forwarded-for': '9.9.9.9' },
            socket: { remoteAddress: '10.20.30.40' },
          } as any),
          '10.20.30.40',
        );

        // HMAC keys never embed plaintext email or raw IP
        const scopedKey = keySvc.buildScopedKey({
          policyName: 'auth_login',
          ruleId: 'ip_email_vol',
          scope: 'ip_email',
          clientIp: '198.51.100.44',
          email: 'SecretUser@ds.study.iitm.ac.in',
        });
        assert.ok(scopedKey);
        assert.ok(!scopedKey.includes('198.51.100.44'));
        assert.ok(!scopedKey.toLowerCase().includes('secretuser'));
      },
    );
  });

  test('MemoryRateLimitStore respects fixed-window expiry and environment policy overrides', async () => {
    const store = new MemoryRateLimitStore();
    const t0 = 1_700_000_000_000;
    const r1 = await store.consume('k1', 2, 10, t0);
    const r2 = await store.consume('k1', 2, 10, t0 + 1000);
    const r3 = await store.consume('k1', 2, 10, t0 + 2000);
    assert.strictEqual(r1.allowed, true);
    assert.strictEqual(r2.allowed, true);
    assert.strictEqual(r3.allowed, false);
    assert.ok(r3.retryAfterSec >= 1);

    // Next window after expiry resets cleanly
    const r4 = await store.consume('k1', 2, 10, t0 + 11_000);
    assert.strictEqual(r4.allowed, true);
    assert.strictEqual(r4.remaining, 1);

    const policy = resolvePolicyDefinition('auth_login', {
      RATE_LIMIT_OVERRIDE_AUTH_LOGIN_IP_BURST_LIMIT: '4',
      RATE_LIMIT_OVERRIDE_AUTH_LOGIN_IP_BURST_WINDOW_SEC: '120',
    } as any);
    assert.strictEqual(policy.rules[0].limit, 4);
    assert.strictEqual(policy.rules[0].windowSec, 120);
  });
});

@Controller('test-api')
class TestApiController {
  @Post('auth/login')
  @RateLimitPolicy('auth_login')
  login(@Body() body: { email?: string }) {
    return { ok: true, emailProvided: Boolean(body?.email) };
  }

  @Post('auth/register')
  @RateLimitPolicy('auth_register')
  register() {
    return { ok: true };
  }

  @Post('auth/verify-otp')
  @RateLimitPolicy('auth_verify_otp')
  verifyOtp() {
    return { ok: true };
  }

  @Post('auth/resend-otp')
  @RateLimitPolicy('auth_resend_otp')
  resendOtp() {
    return { ok: true };
  }

  @Post('auth/forgot-password')
  @RateLimitPolicy('auth_forgot_password')
  forgotPassword() {
    return { message: 'If an eligible account exists, instructions have been sent.' };
  }

  @Post('dating/like')
  @UseGuards(JwtAuthGuard)
  @RateLimitPolicy('dating_like')
  like() {
    return { ok: true };
  }

  @Post('messaging/conversations/:id/messages')
  @UseGuards(JwtAuthGuard)
  @RateLimitPolicy('messaging_send')
  sendMessage(@Param('id') id: string) {
    return { ok: true, conversationId: id };
  }

  @Post('messaging/realtime/ticket')
  @UseGuards(JwtAuthGuard)
  @RateLimitPolicy('realtime_ticket')
  wsTicket() {
    return { ticket: 't1' };
  }

  @Post('calling/invite')
  @UseGuards(JwtAuthGuard)
  @RateLimitPolicy('calling_invite')
  inviteCall() {
    return { ok: true };
  }

  @Post('together/relationship/propose')
  @UseGuards(JwtAuthGuard)
  @RateLimitPolicy('together_relationship_propose')
  proposeRelationship() {
    return { ok: true };
  }

  @Get('verification/pending')
  @UseGuards(ReviewerGuard)
  @RateLimitPolicy('verification_reviewer')
  reviewerQueue() {
    return { cases: [] };
  }
}

describe('Rate Limiting HTTP Pipeline, Anti-Enumeration & Security Suites', () => {
  test('Full HTTP guard enforces IP/email/account quotas, sets RateLimit-* headers, resists spoofing, and isolates users', async () => {
    await withEnv(
      {
        NODE_ENV: 'test',
        JWT_ACCESS_SECRET: 'test-jwt-secret-rate-limiting-suite-123456',
        RATE_LIMIT_HMAC_SECRET: 'test-rl-hmac-secret-rate-limiting-suite-654321',
        RATE_LIMIT_PROXY_SECRET: 'test-rl-bff-proxy-secret-minimum-32-chars',
        REVIEWER_API_KEY: 'test-reviewer-secret-key',
        TRUSTED_PROXY_HOPS: '0',
        RATE_LIMIT_POLICY_OVERRIDES: JSON.stringify({
          auth_login: { ip_burst: { limit: 4, windowSec: 60 } },
          auth_register: { ip_burst: { limit: 2, windowSec: 60 }, email_burst: { limit: 2, windowSec: 60 } },
          auth_forgot_password: { email_burst: { limit: 2, windowSec: 60 }, ip_burst: { limit: 10, windowSec: 60 } },
          dating_like: { acct_min: { limit: 3, windowSec: 60 }, ip_min: { limit: 2, windowSec: 60 } },
          messaging_send: { acct_conv_min: { limit: 2, windowSec: 60 }, acct_min: { limit: 5, windowSec: 60 }, ip_min: { limit: 10, windowSec: 60 } },
          realtime_ticket: { acct_min: { limit: 2, windowSec: 60 } },
          calling_invite: { acct_min: { limit: 2, windowSec: 60 } },
          together_relationship_propose: { acct_15m: { limit: 2, windowSec: 60 } },
          verification_reviewer: { reviewer_min: { limit: 2, windowSec: 60 }, ip_min: { limit: 10, windowSec: 60 } },
        }),
      },
      async () => {
        const keyService = new RateLimitKeyService();
        const store = new MemoryRateLimitStore();
        const rlService = new RateLimitingService(keyService, store);
        const cryptoService = new CryptoService();

        @Module({
          imports: [ConfigModule.forRoot({ isGlobal: true })],
          controllers: [TestApiController, HealthController],
          providers: [
            { provide: CryptoService, useValue: cryptoService },
            { provide: RateLimitKeyService, useValue: keyService },
            { provide: RateLimitingService, useValue: rlService },
            { provide: APP_GUARD, useClass: RateLimitGuard },
            { provide: APP_FILTER, useClass: RateLimitExceptionFilter },
          ],
        })
        class SuiteModule {}

        const app = await NestFactory.create(SuiteModule, { logger: false });
        app.setGlobalPrefix('api/v1');
        app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
        await app.listen(0, '127.0.0.1');
        const port = (app.getHttpServer().address() as any).port;
        const base = `http://127.0.0.1:${port}/api/v1`;

        try {
          const bff = (ip: string) => signBffClientIpHeaders(ip, process.env.RATE_LIMIT_PROXY_SECRET!);

          // 1. Spoofed X-Forwarded-For without trusted proxy or BFF sig cannot escape single IP bucket
          for (let i = 0; i < 4; i++) {
            const r = await fetch(`${base}/test-api/auth/login`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-forwarded-for': `198.51.100.${i + 1}`,
                'x-smn-client-ip': `198.51.100.${i + 50}`,
                'x-smn-bff-sig': 'tampered',
                'x-smn-bff-ts': String(Date.now()),
              },
              body: JSON.stringify({ email: `s${i}@ds.study.iitm.ac.in` }),
            });
            assert.strictEqual(r.status, 201);
            assert.ok(r.headers.get('ratelimit-limit'));
            assert.ok(r.headers.get('ratelimit-remaining') !== null);
          }
          const blockedDirect = await fetch(`${base}/test-api/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-forwarded-for': '203.0.113.200',
            },
            body: JSON.stringify({ email: 's99@ds.study.iitm.ac.in' }),
          });
          assert.strictEqual(blockedDirect.status, 429);
          assert.ok(Number(blockedDirect.headers.get('retry-after')) >= 1);
          assert.strictEqual(blockedDirect.headers.get('ratelimit-remaining'), '0');
          const blockedJson: any = await blockedDirect.json();
          assert.strictEqual(blockedJson.code, 'RATE_LIMIT_EXCEEDED');

          // 2. Signed BFF header isolates legitimate users behind shared BFF
          for (let u = 1; u <= 2; u++) {
            const ok = await fetch(`${base}/test-api/auth/register`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...bff(`10.10.0.${u}`) },
              body: JSON.stringify({ email: `user${u}@ds.study.iitm.ac.in` }),
            });
            assert.strictEqual(ok.status, 201);
          }

          // 3. Health probe always skips rate limiting even after IP limit hit
          for (let h = 0; h < 6; h++) {
            const healthRes = await fetch(`${base}/health`);
            assert.strictEqual(healthRes.status, 200);
            const hb: any = await healthRes.json();
            assert.strictEqual(hb.rateLimiting.enabled, true);
            assert.strictEqual(hb.rateLimiting.store, 'memory');
          }

          // 4. Account-scoped isolation & cross-IP bypass prevention
          const tokenA = cryptoService.generateJwt({ sub: 'acct-A', email: 'a@ds.study.iitm.ac.in', discoveryEligible: true });
          const tokenB = cryptoService.generateJwt({ sub: 'acct-B', email: 'b@ds.study.iitm.ac.in', discoveryEligible: true });

          // User A sends 2 messages in conv-1 from IP 1, 3rd in conv-1 hits per-conversation limit (2), while conv-2 still succeeds
          for (let m = 0; m < 2; m++) {
            const res = await fetch(`${base}/test-api/messaging/conversations/conv-1/messages`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${tokenA}`, ...bff('10.20.0.1') },
            });
            assert.strictEqual(res.status, 201);
          }
          const convBlocked = await fetch(`${base}/test-api/messaging/conversations/conv-1/messages`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${tokenA}`, ...bff('10.20.0.99') }, // Changed IP cannot bypass account+conv quota!
          });
          assert.strictEqual(convBlocked.status, 429);

          // User B in conv-1 is unaffected by User A being throttled
          const userBRes = await fetch(`${base}/test-api/messaging/conversations/conv-1/messages`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${tokenB}`, ...bff('10.20.0.2') },
          });
          assert.strictEqual(userBRes.status, 201);

          // 5. Unauthenticated / invalid Bearer token flood on protected endpoint is stopped by IP rule
          for (let bad = 0; bad < 2; bad++) {
            const unauth = await fetch(`${base}/test-api/dating/like`, {
              method: 'POST',
              headers: { Authorization: 'Bearer tampered.token', ...bff('10.30.0.5') },
            });
            assert.strictEqual(unauth.status, 401);
          }
          const badBlocked = await fetch(`${base}/test-api/dating/like`, {
            method: 'POST',
            headers: { Authorization: 'Bearer tampered.token', ...bff('10.30.0.5') },
          });
          assert.strictEqual(badBlocked.status, 429);

          // 6. Calling, Together, WS ticket, and Reviewer limits all enforce cleanly
          for (let c = 0; c < 2; c++) {
            assert.strictEqual(
              (
                await fetch(`${base}/test-api/calling/invite`, {
                  method: 'POST',
                  headers: { Authorization: `Bearer ${tokenB}`, ...bff(`10.40.0.${c + 1}`) },
                })
              ).status,
              201,
            );
          }
          assert.strictEqual(
            (
              await fetch(`${base}/test-api/calling/invite`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${tokenB}`, ...bff('10.40.0.3') },
              })
            ).status,
            429,
          );

          // 6b. Reviewer rate-limit identity derives strictly from verified credential key (rotating x-smn-reviewer-id cannot bypass!)
          // First test unverified attacker with forged/invalid x-smn-reviewer-key + rotating x-smn-reviewer-id cannot burn valid reviewer quota:
          for (let forged = 0; forged < 3; forged++) {
            const badRev = await fetch(`${base}/test-api/verification/pending`, {
              headers: {
                'x-smn-reviewer-key': 'wrong-attacker-key',
                'x-smn-reviewer-id': `spoofed_${forged}`,
                ...bff(`10.50.1.${forged + 1}`),
              },
            });
            assert.strictEqual(badRev.status, 403);
          }

          // Now verified reviewer with rotating x-smn-reviewer-id still shares the exact verified credential quota (limit 2):
          for (let rev = 0; rev < 2; rev++) {
            assert.strictEqual(
              (
                await fetch(`${base}/test-api/verification/pending`, {
                  headers: {
                    'x-smn-reviewer-key': 'test-reviewer-secret-key',
                    'x-smn-reviewer-id': `spoofed_alias_${rev}`,
                    ...bff(`10.50.2.${rev + 1}`),
                  },
                })
              ).status,
              200,
            );
          }
          assert.strictEqual(
            (
              await fetch(`${base}/test-api/verification/pending`, {
                headers: {
                  'x-smn-reviewer-key': 'test-reviewer-secret-key',
                  'x-smn-reviewer-id': 'spoofed_alias_bypass_attempt',
                  ...bff('10.50.2.99'),
                },
              })
            ).status,
            429,
          );

          // 7. Concurrent parallel burst hits exact cap without overshoot
          const burst = await Promise.all(
            Array.from({ length: 6 }, (_, i) =>
              fetch(`${base}/test-api/together/relationship/propose`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${tokenB}`, ...bff(`10.60.0.${i + 1}`) },
              }),
            ),
          );
          const okCount = burst.filter((r) => r.status === 201).length;
          const blockedCount = burst.filter((r) => r.status === 429).length;
          assert.strictEqual(okCount, 2);
          assert.strictEqual(blockedCount, 4);

          // 8. Metrics snapshot & log privacy check
          const snap = rlService.getMetricsSnapshot();
          assert.ok(snap.allowedTotal > 0);
          assert.ok(snap.blockedTotal > 0);
          const snapJson = JSON.stringify(snap);
          assert.ok(!snapJson.includes('secretuser'));
          assert.ok(!snapJson.includes('198.51.100'));
        } finally {
          await app.close();
        }
      },
    );
  });

  test('IdentityService atomic login failure slots eliminate TOCTOU concurrency, enforce cross-IP lock, preserve anti-enumeration, and recover via resetPassword', async () => {
    const keySvc = new RateLimitKeyService();
    const store = new MemoryRateLimitStore();
    const rlSvc = new RateLimitingService(keySvc, store);
    const cryptoSvc = new CryptoService();

    let currentPasswordHash = await cryptoSvc.hashPasswordAsync('CorrectPassword123!');
    const resetTokenRaw = 'valid-recovery-reset-token-123456';
    const resetTokenHash = cryptoSvc.sha256(resetTokenRaw);
    let resetConsumedAt: Date | null = null;

    const txMock: any = {
      account: {
        findUnique: async ({ where }: any) =>
          where.email === 'valid@ds.study.iitm.ac.in'
            ? {
                id: 'acc-1',
                email: 'valid@ds.study.iitm.ac.in',
                passwordHash: currentPasswordHash,
                emailVerifiedAt: new Date(),
                accountStatus: 'active',
                deletedAt: null,
                eligibility: { ageStatus: 'approved', studentStatus: 'approved', discoveryEligible: true },
                profile: null,
              }
            : null,
        update: async ({ data }: any) => {
          if (data.passwordHash) currentPasswordHash = data.passwordHash;
          return { id: 'acc-1' };
        },
      },
      passwordResetToken: {
        findUnique: async ({ where }: any) =>
          where.tokenHash === resetTokenHash
            ? {
                id: 'prt-1',
                accountId: 'acc-1',
                tokenHash: resetTokenHash,
                consumedAt: resetConsumedAt,
                expiresAt: new Date(Date.now() + 600_000),
                account: {
                  id: 'acc-1',
                  email: 'valid@ds.study.iitm.ac.in',
                  emailVerifiedAt: new Date(),
                  accountStatus: 'active',
                },
              }
            : null,
        update: async ({ data }: any) => {
          resetConsumedAt = data.consumedAt;
          return {};
        },
      },
      appSession: {
        create: async (args: any) => ({ id: 'sess-1', ...args.data }),
        updateMany: async () => ({ count: 1 }),
      },
      auditEvent: {
        create: async () => ({}),
      },
    };
    const mockPrisma: any = { ...txMock, $transaction: async (cb: any) => cb(txMock) };

    const ident = new IdentityService(
      mockPrisma,
      cryptoSvc,
      new VerificationService(mockPrisma),
      undefined,
      undefined,
      rlSvc,
    );

    // 1. Concurrent same-IP brute force (20 parallel attempts): strictly 5 reach PBKDF2/401, 15 fail immediately with 429 (zero TOCTOU overshoot)
    const concurrentSameIp = await Promise.all(
      Array.from({ length: 20 }, () =>
        ident
          .login({ email: 'valid@ds.study.iitm.ac.in', password: 'WrongPassword!' }, '198.51.100.10')
          .then(
            () => ({ status: 200 }),
            (err: any) => ({ status: err.status ?? err.getStatus?.() }),
          ),
      ),
    );
    assert.strictEqual(concurrentSameIp.filter((r) => r.status === 401).length, 5);
    assert.strictEqual(concurrentSameIp.filter((r) => r.status === 429).length, 15);

    // 2. Concurrent anti-enumeration: nonexistent email locks at exact same 5/15 split under concurrency
    const concurrentMissing = await Promise.all(
      Array.from({ length: 20 }, () =>
        ident
          .login({ email: 'nonexistent@ds.study.iitm.ac.in', password: 'WrongPassword!' }, '198.51.100.10')
          .then(
            () => ({ status: 200 }),
            (err: any) => ({ status: err.status ?? err.getStatus?.() }),
          ),
      ),
    );
    assert.strictEqual(concurrentMissing.filter((r) => r.status === 401).length, 5);
    assert.strictEqual(concurrentMissing.filter((r) => r.status === 429).length, 15);

    // 3. Valid login resets IP+email bucket while decrementing only its 1 reserved slot from global email count
    for (let i = 0; i < 3; i++) {
      await assert.rejects(
        () => ident.login({ email: 'valid@ds.study.iitm.ac.in', password: 'WrongPassword!' }, '198.51.100.20'),
        (err: any) => err.status === 401,
      );
    }
    const okLogin = await ident.login(
      { email: 'valid@ds.study.iitm.ac.in', password: 'CorrectPassword123!' },
      '198.51.100.20',
    );
    assert.strictEqual(okLogin.message, 'Signed in successfully.');

    // Remaining global budget was 12 - 5 (from .10) - 3 (from .20) = 4 (because okLogin refunded its own slot cleanly)
    // Now simulate concurrent cross-IP distributed password spray (10 IPs simultaneously targeting same victim email):
    // Strictly 4 attempts succeed to 401 before hitting global email limit (12); remaining 6 reject at 429!
    const concurrentCrossIp = await Promise.all(
      Array.from({ length: 10 }, (_, idx) =>
        ident
          .login(
            { email: 'valid@ds.study.iitm.ac.in', password: 'WrongPassword!' },
            `198.51.101.${idx + 1}`,
          )
          .then(
            () => ({ status: 200 }),
            (err: any) => ({ status: err.status ?? err.getStatus?.() }),
          ),
      ),
    );
    assert.strictEqual(concurrentCrossIp.filter((r) => r.status === 401).length, 4);
    assert.strictEqual(concurrentCrossIp.filter((r) => r.status === 429).length, 6);

    // 4. Targeted account DoS mitigation: verified password reset clears global email login lock immediately
    await ident.resetPassword({ token: resetTokenRaw, newPassword: 'RecoveredPassword123!' });
    const postResetLogin = await ident.login(
      { email: 'valid@ds.study.iitm.ac.in', password: 'RecoveredPassword123!' },
      '198.51.102.50',
    );
    assert.strictEqual(postResetLogin.message, 'Signed in successfully.');

    await rlSvc.onModuleDestroy();
  });
});
