import { test, describe } from 'node:test';
import * as assert from 'node:assert';
import * as crypto from 'crypto';
import * as net from 'net';
import Redis from 'ioredis';
import { Controller, Post, Module } from '@nestjs/common';
import { NestFactory, APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { RedisRateLimitStore } from '../src/modules/rate-limiting/stores/redis-rate-limit.store';
import { RateLimitKeyService, signBffClientIpHeaders } from '../src/modules/rate-limiting/rate-limit-key.service';
import { RateLimitingService } from '../src/modules/rate-limiting/rate-limiting.service';
import { RateLimitGuard } from '../src/modules/rate-limiting/rate-limiting.guard';
import { RateLimitExceptionFilter } from '../src/modules/rate-limiting/rate-limit-exception.filter';
import { RateLimitPolicy } from '../src/modules/rate-limiting/rate-limit-policy';
import { HealthController } from '../src/modules/health/health.controller';

const REDIS_URL = process.env.TEST_REDIS_URL || 'redis://127.0.0.1:6379';

@Controller('redis-test')
class RedisTestController {
  @Post('action')
  @RateLimitPolicy('auth_reset_password')
  action() {
    return { ok: true };
  }
}

async function isLocalRedisReachable(): Promise<boolean> {
  const client = new Redis(REDIS_URL, {
    lazyConnect: true,
    connectTimeout: 1000,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });
  try {
    await client.connect();
    const pong = await client.ping();
    return pong === 'PONG';
  } catch {
    return false;
  } finally {
    await client.quit().catch(() => client.disconnect());
  }
}

function createTogglableRedisProxy(targetPort: number, targetHost: string = '127.0.0.1') {
  const activeSockets = new Set<net.Socket>();
  const createServer = () => {
    const srv = net.createServer((downstream) => {
      const upstream = net.createConnection({ port: targetPort, host: targetHost });
      activeSockets.add(downstream);
      activeSockets.add(upstream);
      downstream.pipe(upstream);
      upstream.pipe(downstream);
      const cleanup = () => {
        activeSockets.delete(downstream);
        activeSockets.delete(upstream);
        downstream.destroy();
        upstream.destroy();
      };
      downstream.on('error', cleanup);
      upstream.on('error', cleanup);
      downstream.on('close', cleanup);
      upstream.on('close', cleanup);
    });
    return srv;
  };

  let server = createServer();
  let boundPort = 0;

  return {
    async start(port: number = 0): Promise<number> {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', () => {
          server.off('error', reject);
          boundPort = (server.address() as net.AddressInfo).port;
          resolve();
        });
      });
      return boundPort;
    },
    async dropOutage(): Promise<void> {
      for (const s of activeSockets) {
        s.destroy();
      }
      activeSockets.clear();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
    async resume(): Promise<void> {
      server = createServer();
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(boundPort, '127.0.0.1', () => {
          server.off('error', reject);
          resolve();
        });
      });
    },
  };
}

describe('Real Redis Distributed Rate Limiting, Outage Fail-Closed & Reconnect Recovery', () => {
  test('Atomic increments, TTL expiry, multi-instance shared counter, burst concurrency, fail-closed outage, and live reconnect recovery', async (t) => {
    const reachable = await isLocalRedisReachable();
    if (!reachable) {
      t.skip(`Redis unavailable at ${REDIS_URL}; skipping real Redis verification.`);
      return;
    }

    const storeA = new RedisRateLimitStore({ redisUrl: REDIS_URL });
    const storeB = new RedisRateLimitStore({ redisUrl: REDIS_URL });
    await Promise.all([storeA.waitForInitialConnection(2000), storeB.waitForInitialConnection(2000)]);

    const keySvc = new RateLimitKeyService();
    const runTag = crypto.randomUUID().slice(0, 8);
    const createdKeys: string[] = [];

    try {
      const pingA = await storeA.ping();
      const pingB = await storeB.ping();
      assert.strictEqual(pingA.ready, true);
      assert.strictEqual(pingB.ready, true);

      // 1. Atomic consume & TTL expiry across short 1s window
      const testKey = `smn:rl:test:${runTag}:ttl`;
      createdKeys.push(testKey);
      const r1 = await storeA.consume(testKey, 2, 1);
      const r2 = await storeB.consume(testKey, 2, 1);
      const r3 = await storeA.consume(testKey, 2, 1);
      assert.strictEqual(r1.allowed, true);
      assert.strictEqual(r1.count, 1);
      assert.strictEqual(r2.allowed, true);
      assert.strictEqual(r2.count, 2);
      assert.strictEqual(r3.allowed, false);
      assert.strictEqual(r3.count, 3);
      assert.ok(r3.retryAfterSec >= 1);

      await new Promise((resolve) => setTimeout(resolve, 1150));
      const rAfterExpiry = await storeA.consume(testKey, 2, 1);
      assert.strictEqual(rAfterExpiry.allowed, true);
      assert.strictEqual(rAfterExpiry.count, 1);

      // 2. Concurrent burst across BOTH stores (limit 25, 80 parallel requests => exact 25 allowed, 55 blocked)
      const burstKey = `smn:rl:test:${runTag}:burst`;
      createdKeys.push(burstKey);
      const tStart = Date.now();
      const burstResults = await Promise.all(
        Array.from({ length: 80 }, (_, i) =>
          (i % 2 === 0 ? storeA : storeB).consume(burstKey, 25, 30),
        ),
      );
      const burstElapsedMs = Date.now() - tStart;
      const allowedBurst = burstResults.filter((x) => x.allowed).length;
      const blockedBurst = burstResults.filter((x) => !x.allowed).length;
      assert.strictEqual(allowedBurst, 25);
      assert.strictEqual(blockedBurst, 55);
      assert.ok(burstElapsedMs < 5000, `80 parallel Redis rate-limit ops took ${burstElapsedMs}ms`);

      // 3. Two separate NestJS HTTP instances sharing Redis enforce shared rate limit consistently
      const prevOverride = process.env.RATE_LIMIT_POLICY_OVERRIDES;
      const prevProxy = process.env.RATE_LIMIT_PROXY_SECRET;
      process.env.RATE_LIMIT_PROXY_SECRET = 'test-redis-bff-proxy-secret-min-32-chars';
      process.env.RATE_LIMIT_POLICY_OVERRIDES = JSON.stringify({
        auth_reset_password: { ip_burst: { limit: 4, windowSec: 30 } },
      });

      const bootInstance = async (st: RedisRateLimitStore) => {
        const svc = new RateLimitingService(keySvc, st);
        @Module({
          imports: [ConfigModule.forRoot({ isGlobal: true })],
          controllers: [RedisTestController, HealthController],
          providers: [
            { provide: RateLimitKeyService, useValue: keySvc },
            { provide: RateLimitingService, useValue: svc },
            { provide: APP_GUARD, useClass: RateLimitGuard },
            { provide: APP_FILTER, useClass: RateLimitExceptionFilter },
          ],
        })
        class InstModule {}
        const app = await NestFactory.create(InstModule, { logger: false });
        await app.listen(0, '127.0.0.1');
        const port = (app.getHttpServer().address() as any).port;
        return { app, url: `http://127.0.0.1:${port}` };
      };

      const instA = await bootInstance(storeA);
      const instB = await bootInstance(storeB);
      const syntheticIp = `203.0.113.${Math.floor(Math.random() * 200) + 10}`;
      const sharedBffHeaders = signBffClientIpHeaders(
        syntheticIp,
        process.env.RATE_LIMIT_PROXY_SECRET!,
      );
      const hashedIpRuleKey = keySvc.buildScopedKey({
        policyName: 'auth_reset_password',
        ruleId: 'ip_burst',
        scope: 'ip',
        clientIp: syntheticIp,
      });
      if (hashedIpRuleKey) createdKeys.push(hashedIpRuleKey);

      try {
        // 2 hits to Instance A + 2 hits to Instance B = 4 allowed, 5th hit to Instance A blocked!
        for (let i = 0; i < 2; i++) {
          const rA = await fetch(`${instA.url}/redis-test/action`, {
            method: 'POST',
            headers: sharedBffHeaders,
          });
          assert.strictEqual(rA.status, 201);
          const rB = await fetch(`${instB.url}/redis-test/action`, {
            method: 'POST',
            headers: sharedBffHeaders,
          });
          assert.strictEqual(rB.status, 201);
        }
        const fifth = await fetch(`${instA.url}/redis-test/action`, {
          method: 'POST',
          headers: sharedBffHeaders,
        });
        assert.strictEqual(fifth.status, 429);
        assert.ok(Number(fifth.headers.get('retry-after')) >= 1);

        // 4. Atomic concurrent failure-slot reservation & release backed by real Redis across two stores
        const rlA = new RateLimitingService(keySvc, storeA);
        const rlB = new RateLimitingService(keySvc, storeB);
        const failEmail = `fail-${runTag}@ds.study.iitm.ac.in`;
        const parallelSlots = await Promise.all(
          Array.from({ length: 12 }, (_, idx) =>
            (idx % 2 === 0 ? rlA : rlB)
              .acquireLoginAttemptSlots(syntheticIp, failEmail)
              .then(() => 200, (err: any) => err.status ?? err.getStatus?.()),
          ),
        );
        assert.strictEqual(parallelSlots.filter((s) => s === 200).length, 5);
        assert.strictEqual(parallelSlots.filter((s) => s === 429).length, 7);

        await rlA.releaseLoginAttemptSlotsOnValidPassword(syntheticIp, failEmail, true);
        await rlA.clearEmailLoginLock(failEmail);
        await rlA.acquireLoginAttemptSlots(syntheticIp, failEmail);
        await rlA.releaseLoginAttemptSlotsOnValidPassword(syntheticIp, failEmail, true);
        await rlA.clearEmailLoginLock(failEmail);

        // 5. Live outage fail-closed (503) & automatic reconnect recovery via local TCP proxy in front of Redis
        const parsedRedisUrl = new URL(REDIS_URL);
        const targetPort = Number(parsedRedisUrl.port || 6379);
        const proxy = createTogglableRedisProxy(targetPort, parsedRedisUrl.hostname);
        const proxyPort = await proxy.start();
        const flakeyStore = new RedisRateLimitStore({
          redisUrl: `redis://127.0.0.1:${proxyPort}`,
          connectTimeoutMs: 400,
          commandTimeoutMs: 300,
        });
        await flakeyStore.waitForInitialConnection(2000);
        const instFlakey = await bootInstance(flakeyStore);

        const recoveryIp = `203.0.114.${Math.floor(Math.random() * 200) + 10}`;
        const recoveryHeaders = signBffClientIpHeaders(
          recoveryIp,
          process.env.RATE_LIMIT_PROXY_SECRET!,
        );
        const hashedRecoveryKey = keySvc.buildScopedKey({
          policyName: 'auth_reset_password',
          ruleId: 'ip_burst',
          scope: 'ip',
          clientIp: recoveryIp,
        });
        if (hashedRecoveryKey) createdKeys.push(hashedRecoveryKey);

        try {
          // Before outage -> healthy 201
          const hBefore: any = await (await fetch(`${instFlakey.url}/health`)).json();
          assert.strictEqual(hBefore.rateLimiting.ready, true);
          assert.strictEqual(
            (await fetch(`${instFlakey.url}/redis-test/action`, { method: 'POST', headers: recoveryHeaders })).status,
            201,
          );

          // Simulate sudden Redis outage -> fails closed immediately with 503 + health unavailable
          await proxy.dropOutage();
          await new Promise((r) => setTimeout(r, 150));
          const hOutage: any = await (await fetch(`${instFlakey.url}/health`)).json();
          assert.strictEqual(hOutage.rateLimiting.ready, false);
          assert.strictEqual(hOutage.rateLimiting.status, 'unavailable');
          assert.strictEqual(
            (await fetch(`${instFlakey.url}/redis-test/action`, { method: 'POST', headers: recoveryHeaders })).status,
            503,
          );

          // Simulate Redis recovery -> auto reconnects & restores 201 enforcement cleanly
          await proxy.resume();
          let recovered = false;
          for (let attempt = 0; attempt < 20; attempt++) {
            await new Promise((r) => setTimeout(r, 250));
            const hRes: any = await (await fetch(`${instFlakey.url}/health`)).json();
            if (hRes.rateLimiting.ready) {
              recovered = true;
              break;
            }
          }
          assert.strictEqual(recovered, true, 'Redis store did not recover cleanly after outage');
          assert.strictEqual(
            (await fetch(`${instFlakey.url}/redis-test/action`, { method: 'POST', headers: recoveryHeaders })).status,
            201,
          );
        } finally {
          await instFlakey.app.close();
          await flakeyStore.shutdown();
          await proxy.dropOutage().catch(() => null);
        }
      } finally {
        await instA.app.close();
        await instB.app.close();
        if (prevOverride === undefined) delete process.env.RATE_LIMIT_POLICY_OVERRIDES;
        else process.env.RATE_LIMIT_POLICY_OVERRIDES = prevOverride;
        if (prevProxy === undefined) delete process.env.RATE_LIMIT_PROXY_SECRET;
        else process.env.RATE_LIMIT_PROXY_SECRET = prevProxy;
      }
    } finally {
      for (const k of createdKeys) {
        await storeA.resetKey(k).catch(() => null);
      }
      await storeA.shutdown();
      await storeB.shutdown();
    }
  });
});
