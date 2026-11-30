import { Logger } from '@nestjs/common';
import Redis from 'ioredis';
import {
  RateLimitConsumeResult,
  RateLimitFailureCounterResult,
  RateLimitStore,
  RateLimitStoreHealth,
} from '../rate-limit-store.interface';

/**
 * Atomic fixed-window counter with guaranteed TTL assignment and self-healing if an orphaned key lacks expiry.
 */
const CONSUME_LUA = `
local current = redis.call('INCR', KEYS[1])
local ttlMs = tonumber(ARGV[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ttlMs)
  return { current, ttlMs }
end
local pttl = redis.call('PTTL', KEYS[1])
if pttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ttlMs)
  pttl = ttlMs
end
return { current, pttl }
`;

const READ_COUNTER_LUA = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
if current == 0 then
  return { 0, tonumber(ARGV[1]) }
end
local pttl = redis.call('PTTL', KEYS[1])
if pttl < 0 then
  return { 0, tonumber(ARGV[1]) }
end
return { current, pttl }
`;

export interface RedisRateLimitStoreOptions {
  redisUrl?: string | null;
  client?: Redis;
  connectTimeoutMs?: number;
  commandTimeoutMs?: number;
}

/**
 * Distributed atomic Redis rate-limit store built on ioredis Lua scripts.
 * Configured with enableOfflineQueue=false so outages fail closed rapidly instead of hanging HTTP handlers.
 */
export class RedisRateLimitStore implements RateLimitStore {
  public readonly storeType = 'redis' as const;
  private readonly logger = new Logger(RedisRateLimitStore.name);
  private readonly client: Redis | null;
  private readonly ownsClient: boolean;
  private lastErrorSummary: string | null = null;

  constructor(options: RedisRateLimitStoreOptions) {
    if (options.client) {
      this.client = options.client;
      this.ownsClient = false;
      this.attachClientListeners(this.client);
      return;
    }

    const url = options.redisUrl?.trim();
    if (!url) {
      this.client = null;
      this.ownsClient = false;
      this.lastErrorSummary = 'REDIS_URL is not configured';
      return;
    }

    this.ownsClient = true;
    this.client = new Redis(url, {
      lazyConnect: false,
      connectTimeout: options.connectTimeoutMs ?? 2000,
      commandTimeout: options.commandTimeoutMs ?? 1000,
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      enableOfflineQueue: false,
      retryStrategy: (times: number) => Math.min(times * 250, 3000),
    });
    this.attachClientListeners(this.client);
  }

  private attachClientListeners(client: Redis): void {
    client.on('ready', () => {
      this.lastErrorSummary = null;
      this.logger.log('Redis rate-limit store connected and ready');
    });
    client.on('error', (err: Error) => {
      // Avoid logging connection string / credentials — message only
      this.lastErrorSummary = err?.message || 'Redis connection error';
    });
  }

  private getReadyClient(): Redis {
    if (!this.client) {
      throw new Error('Redis rate-limit store is unconfigured');
    }
    return this.client;
  }

  async consume(
    key: string,
    limit: number,
    windowSec: number,
    nowMs: number = Date.now(),
  ): Promise<RateLimitConsumeResult> {
    const client = this.getReadyClient();
    const windowMs = Math.max(1, windowSec) * 1000;
    const raw = (await client.eval(CONSUME_LUA, 1, key, String(windowMs))) as [
      number | string,
      number | string,
    ];
    const count = Number(raw?.[0] ?? 1);
    const pttlMs = Math.max(1, Number(raw?.[1] ?? windowMs));
    const resetEpochSec = Math.ceil((nowMs + pttlMs) / 1000);
    const allowed = count <= limit;
    return {
      allowed,
      count,
      limit,
      remaining: Math.max(0, limit - count),
      resetEpochSec,
      retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil(pttlMs / 1000)),
    };
  }

  async getFailureCount(
    key: string,
    windowSec: number,
    nowMs: number = Date.now(),
  ): Promise<RateLimitFailureCounterResult> {
    const client = this.getReadyClient();
    const windowMs = Math.max(1, windowSec) * 1000;
    const raw = (await client.eval(READ_COUNTER_LUA, 1, key, String(windowMs))) as [
      number | string,
      number | string,
    ];
    const count = Number(raw?.[0] ?? 0);
    const pttlMs = Math.max(1, Number(raw?.[1] ?? windowMs));
    return {
      count,
      resetEpochSec: Math.ceil((nowMs + pttlMs) / 1000),
      retryAfterSec: count > 0 ? Math.max(1, Math.ceil(pttlMs / 1000)) : 0,
    };
  }

  async incrementFailure(
    key: string,
    windowSec: number,
    nowMs: number = Date.now(),
  ): Promise<RateLimitFailureCounterResult> {
    const client = this.getReadyClient();
    const windowMs = Math.max(1, windowSec) * 1000;
    const raw = (await client.eval(CONSUME_LUA, 1, key, String(windowMs))) as [
      number | string,
      number | string,
    ];
    const count = Number(raw?.[0] ?? 1);
    const pttlMs = Math.max(1, Number(raw?.[1] ?? windowMs));
    return {
      count,
      resetEpochSec: Math.ceil((nowMs + pttlMs) / 1000),
      retryAfterSec: Math.max(1, Math.ceil(pttlMs / 1000)),
    };
  }

  async resetKey(key: string): Promise<void> {
    const client = this.getReadyClient();
    await client.del(key);
  }

  async ping(): Promise<RateLimitStoreHealth> {
    if (!this.client) {
      return {
        storeType: 'redis',
        ready: false,
        status: 'unavailable',
        details: this.lastErrorSummary || 'Redis not configured',
      };
    }
    try {
      const pong = await this.client.ping();
      const healthy = pong === 'PONG';
      return {
        storeType: 'redis',
        ready: healthy,
        status: healthy ? 'healthy' : 'unavailable',
      };
    } catch (err) {
      this.lastErrorSummary = err instanceof Error ? err.message : 'Redis ping failed';
      return {
        storeType: 'redis',
        ready: false,
        status: 'unavailable',
        details: 'Redis store ping failed',
      };
    }
  }

  async waitForInitialConnection(timeoutMs: number = 1500): Promise<void> {
    const client = this.client;
    if (!client || client.status === 'ready' || client.status === 'end') {
      return;
    }

    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        client.off('ready', done);
        client.off('error', done);
        client.off('end', done);
        resolve();
      };
      const timer = setTimeout(done, timeoutMs);
      client.once('ready', done);
      client.once('error', done);
      client.once('end', done);
    });
  }

  async shutdown(): Promise<void> {
    if (this.client && this.ownsClient) {
      await this.client.quit().catch(() => {
        this.client?.disconnect();
      });
    }
  }
}
