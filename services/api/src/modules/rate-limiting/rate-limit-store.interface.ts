export interface RateLimitConsumeResult {
  allowed: boolean;
  count: number;
  limit: number;
  remaining: number;
  resetEpochSec: number;
  retryAfterSec: number;
}

export interface RateLimitFailureSlotResult {
  allowed: boolean;
  count: number;
  resetEpochSec: number;
  retryAfterSec: number;
}

export interface RateLimitStoreHealth {
  storeType: 'redis' | 'memory';
  ready: boolean;
  status: 'healthy' | 'degraded' | 'unavailable';
  details?: string;
}

/**
 * Shared atomic storage contract for distributed (Redis) and single-node dev/test (memory) rate limiting.
 */
export interface RateLimitStore {
  readonly storeType: 'redis' | 'memory';

  consume(
    key: string,
    limit: number,
    windowSec: number,
    nowMs?: number,
  ): Promise<RateLimitConsumeResult>;

  tryAcquireFailureSlot(
    key: string,
    limit: number,
    windowSec: number,
    nowMs?: number,
  ): Promise<RateLimitFailureSlotResult>;

  releaseFailureSlot(key: string): Promise<void>;

  resetKey(key: string): Promise<void>;

  ping(): Promise<RateLimitStoreHealth>;

  waitForInitialConnection?(timeoutMs?: number): Promise<void>;

  shutdown(): Promise<void>;
}
