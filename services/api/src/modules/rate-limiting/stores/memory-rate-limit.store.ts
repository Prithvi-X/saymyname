import {
  RateLimitConsumeResult,
  RateLimitFailureSlotResult,
  RateLimitStore,
  RateLimitStoreHealth,
} from '../rate-limit-store.interface';

interface MemoryBucket {
  count: number;
  expiresAtMs: number;
}

const MAX_MEMORY_BUCKETS = 50_000;

/**
 * In-memory fixed-window rate-limit store intended ONLY for local development and automated tests.
 * Never permitted in NODE_ENV=production.
 */
export class MemoryRateLimitStore implements RateLimitStore {
  public readonly storeType = 'memory' as const;
  private readonly buckets = new Map<string, MemoryBucket>();

  async consume(
    key: string,
    limit: number,
    windowSec: number,
    nowMs: number = Date.now(),
  ): Promise<RateLimitConsumeResult> {
    this.pruneIfNeeded(nowMs);
    const windowMs = Math.max(1, windowSec) * 1000;
    const existing = this.buckets.get(key);

    if (!existing || existing.expiresAtMs <= nowMs) {
      const expiresAtMs = nowMs + windowMs;
      this.buckets.set(key, { count: 1, expiresAtMs });
      const resetEpochSec = Math.ceil(expiresAtMs / 1000);
      const allowed = limit >= 1;
      return {
        allowed,
        count: 1,
        limit,
        remaining: Math.max(0, limit - 1),
        resetEpochSec,
        retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((expiresAtMs - nowMs) / 1000)),
      };
    }

    existing.count += 1;
    const resetEpochSec = Math.ceil(existing.expiresAtMs / 1000);
    const allowed = existing.count <= limit;
    return {
      allowed,
      count: existing.count,
      limit,
      remaining: Math.max(0, limit - existing.count),
      resetEpochSec,
      retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((existing.expiresAtMs - nowMs) / 1000)),
    };
  }

  async tryAcquireFailureSlot(
    key: string,
    limit: number,
    windowSec: number,
    nowMs: number = Date.now(),
  ): Promise<RateLimitFailureSlotResult> {
    this.pruneIfNeeded(nowMs);
    const windowMs = Math.max(1, windowSec) * 1000;
    const existing = this.buckets.get(key);

    if (!existing || existing.expiresAtMs <= nowMs) {
      if (limit <= 0) {
        return {
          allowed: false,
          count: 0,
          resetEpochSec: Math.ceil((nowMs + windowMs) / 1000),
          retryAfterSec: Math.max(1, Math.ceil(windowMs / 1000)),
        };
      }
      const expiresAtMs = nowMs + windowMs;
      this.buckets.set(key, { count: 1, expiresAtMs });
      return {
        allowed: true,
        count: 1,
        resetEpochSec: Math.ceil(expiresAtMs / 1000),
        retryAfterSec: 0,
      };
    }

    if (existing.count >= limit) {
      return {
        allowed: false,
        count: existing.count,
        resetEpochSec: Math.ceil(existing.expiresAtMs / 1000),
        retryAfterSec: Math.max(1, Math.ceil((existing.expiresAtMs - nowMs) / 1000)),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      count: existing.count,
      resetEpochSec: Math.ceil(existing.expiresAtMs / 1000),
      retryAfterSec: 0,
    };
  }

  async releaseFailureSlot(key: string): Promise<void> {
    const existing = this.buckets.get(key);
    if (!existing) return;
    if (existing.count <= 1) {
      this.buckets.delete(key);
      return;
    }
    existing.count -= 1;
  }

  async resetKey(key: string): Promise<void> {
    this.buckets.delete(key);
  }

  async ping(): Promise<RateLimitStoreHealth> {
    return {
      storeType: 'memory',
      ready: true,
      status: 'healthy',
    };
  }

  async shutdown(): Promise<void> {
    this.buckets.clear();
  }

  private pruneIfNeeded(nowMs: number): void {
    if (this.buckets.size < MAX_MEMORY_BUCKETS) {
      return;
    }
    for (const [bucketKey, bucket] of this.buckets.entries()) {
      if (bucket.expiresAtMs <= nowMs) {
        this.buckets.delete(bucketKey);
      }
      if (this.buckets.size < MAX_MEMORY_BUCKETS * 0.8) {
        return;
      }
    }
    const toDelete = this.buckets.size - Math.floor(MAX_MEMORY_BUCKETS * 0.8);
    let deleted = 0;
    for (const bucketKey of this.buckets.keys()) {
      this.buckets.delete(bucketKey);
      deleted += 1;
      if (deleted >= toDelete) break;
    }
  }
}
