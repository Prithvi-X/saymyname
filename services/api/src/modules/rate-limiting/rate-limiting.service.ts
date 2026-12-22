import {
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  DEFAULT_LOGIN_FAILURE_CONFIG,
  RateLimitPolicyDefinition,
  RateLimitPolicyName,
  resolvePolicyDefinition,
} from './rate-limit-policy';
import {
  RateLimitConsumeResult,
  RateLimitStore,
  RateLimitStoreHealth,
} from './rate-limit-store.interface';
import { RateLimitKeyService, normalizeRateLimitEmail } from './rate-limit-key.service';
import { MemoryRateLimitStore } from './stores/memory-rate-limit.store';
import { RedisRateLimitStore } from './stores/redis-rate-limit.store';

export class RateLimitExceededException extends HttpException {
  public readonly retryAfterSec: number;
  public readonly limit: number;
  public readonly remaining: number;
  public readonly resetEpochSec: number;
  public readonly policyName: string;

  constructor(params: {
    message: string;
    retryAfterSec: number;
    limit: number;
    resetEpochSec: number;
    policyName: string;
  }) {
    super(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        error: 'Too Many Requests',
        code: 'RATE_LIMIT_EXCEEDED',
        message: params.message,
        retryAfterSeconds: params.retryAfterSec,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
    this.retryAfterSec = Math.max(1, params.retryAfterSec);
    this.limit = params.limit;
    this.remaining = 0;
    this.resetEpochSec = params.resetEpochSec;
    this.policyName = params.policyName;
  }
}

export interface RateLimitEvaluationContext {
  policyName: RateLimitPolicyName;
  clientIp: string;
  email?: string | null;
  accountId?: string | null;
  params?: Record<string, string | undefined>;
  reviewerId?: string | null;
}

export interface RateLimitHeadersSummary {
  limit: number;
  remaining: number;
  resetEpochSec: number;
}

export interface RateLimitMetricsSnapshot {
  enabled: boolean;
  storeType: 'redis' | 'memory';
  allowedTotal: number;
  blockedTotal: number;
  storeUnavailableTotal: number;
  authFailureBlocksTotal: number;
  byPolicy: Record<string, { allowed: number; blocked: number }>;
}

/**
 * Resolves the configured rate-limit backing store according to environment safety rules:
 * - Production strictly forbids in-memory storage (throws at startup if RATE_LIMIT_STORE=memory).
 * - Production defaults to distributed Redis storage and fails closed (503) if Redis is unavailable/unconfigured.
 * - Development & tests default to Redis only if explicitly selected, otherwise single-node MemoryRateLimitStore.
 */
export function createConfiguredRateLimitStore(env: NodeJS.ProcessEnv = process.env): RateLimitStore {
  const isProd = env.NODE_ENV === 'production';
  const configuredStore = (env.RATE_LIMIT_STORE || '').trim().toLowerCase();
  const redisUrl = (env.RATE_LIMIT_REDIS_URL || env.REDIS_URL || '').trim();

  if (isProd) {
    if (configuredStore === 'memory') {
      throw new Error(
        'RATE_LIMIT_STORE=memory is not permitted in NODE_ENV=production. Configure Redis (RATE_LIMIT_REDIS_URL / REDIS_URL).',
      );
    }
    return new RedisRateLimitStore({ redisUrl: redisUrl || null });
  }

  if (configuredStore === 'redis' || (configuredStore === '' && env.NODE_ENV !== 'test' && redisUrl)) {
    return new RedisRateLimitStore({ redisUrl: redisUrl || null });
  }

  return new MemoryRateLimitStore();
}

@Injectable()
export class RateLimitingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RateLimitingService.name);
  private readonly store: RateLimitStore;
  private readonly enabled: boolean;

  private allowedTotal = 0;
  private blockedTotal = 0;
  private storeUnavailableTotal = 0;
  private authFailureBlocksTotal = 0;
  private readonly byPolicy = new Map<string, { allowed: number; blocked: number }>();

  constructor(
    private readonly keyService: RateLimitKeyService,
    @Optional() store?: RateLimitStore,
  ) {
    this.store = store || createConfiguredRateLimitStore(process.env);
    const isProd = process.env.NODE_ENV === 'production';
    const disabledRequested =
      (process.env.RATE_LIMIT_ENABLED || 'true').trim().toLowerCase() === 'false';
    if (disabledRequested && isProd) {
      throw new Error('Disabling rate limiting via RATE_LIMIT_ENABLED=false is forbidden in production.');
    }
    this.enabled = !disabledRequested;
  }

  async onModuleInit(): Promise<void> {
    if (this.store.waitForInitialConnection) {
      await this.store.waitForInitialConnection(1500);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.store.shutdown();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Evaluates and increments all applicable rule buckets for a policy.
   * Throws 429 RateLimitExceededException if any rule is exceeded, or 503 fail-closed on store outage.
   */
  async enforcePolicy(ctx: RateLimitEvaluationContext): Promise<RateLimitHeadersSummary | null> {
    if (!this.enabled) {
      return null;
    }

    const policy: RateLimitPolicyDefinition = resolvePolicyDefinition(ctx.policyName, process.env);
    const keyEntries = policy.rules
      .map((rule) => {
        const targetId = rule.targetParam ? ctx.params?.[rule.targetParam] : undefined;
        const key = this.keyService.buildScopedKey({
          policyName: policy.name,
          ruleId: rule.id,
          scope: rule.scope,
          clientIp: ctx.clientIp,
          email: ctx.email,
          accountId: ctx.accountId,
          targetId,
          reviewerId: ctx.reviewerId,
        });
        return key ? { rule, key } : null;
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    if (keyEntries.length === 0) {
      return null;
    }

    let results: RateLimitConsumeResult[];
    try {
      results = await Promise.all(
        keyEntries.map((entry) =>
          this.store.consume(entry.key, entry.rule.limit, entry.rule.windowSec),
        ),
      );
    } catch (err) {
      this.storeUnavailableTotal += 1;
      this.logger.error(
        `Rate-limit store failure (fail-closed) policy=${policy.name}: ${
          err instanceof Error ? err.message : 'unknown error'
        }`,
      );
      throw new ServiceUnavailableException(
        'Security rate-limiting service is temporarily unavailable. Please try again shortly.',
      );
    }

    const violatedIndex = results.findIndex((r) => !r.allowed);
    if (violatedIndex !== -1) {
      const violated = results[violatedIndex];
      const violatedRule = keyEntries[violatedIndex].rule;
      this.recordPolicyMetric(policy.name, false);
      this.logger.warn(
        `Rate limit triggered policy=${policy.name} rule=${violatedRule.id} scope=${violatedRule.scope} actor=${this.keyService.maskIpForLog(
          ctx.clientIp,
        )} retryAfterSec=${violated.retryAfterSec}`,
      );
      throw new RateLimitExceededException({
        message: policy.message || 'Too many requests. Please try again later.',
        retryAfterSec: violated.retryAfterSec,
        limit: violated.limit,
        resetEpochSec: violated.resetEpochSec,
        policyName: policy.name,
      });
    }

    this.recordPolicyMetric(policy.name, true);
    // Report tightest remaining quota across evaluated rules
    let tightest = results[0];
    for (const r of results) {
      if (r.remaining < tightest.remaining) {
        tightest = r;
      }
    }
    return {
      limit: tightest.limit,
      remaining: tightest.remaining,
      resetEpochSec: tightest.resetEpochSec,
    };
  }

  /**
   * Atomically reserves login attempt failure slots BEFORE PBKDF2 execution to eliminate
   * concurrent check-then-act (TOCTOU) bursts across both same-IP and cross-IP requests.
   * Rejects identical missing and existing emails at the exact same thresholds (anti-enumeration).
   */
  async acquireLoginAttemptSlots(clientIp: string, rawEmail: string): Promise<void> {
    if (!this.enabled) return;
    const email = normalizeRateLimitEmail(rawEmail);
    if (!email) return;

    const ipEmailKey = this.buildLoginFailureIpEmailKey(clientIp, email);
    const emailKey = this.buildLoginFailureEmailKey(email);

    try {
      const ipEmailSlot = await this.store.tryAcquireFailureSlot(
        ipEmailKey,
        DEFAULT_LOGIN_FAILURE_CONFIG.ipEmailLimit,
        DEFAULT_LOGIN_FAILURE_CONFIG.ipEmailWindowSec,
      );
      if (!ipEmailSlot.allowed) {
        this.authFailureBlocksTotal += 1;
        this.recordPolicyMetric('auth_login_failure_lock', false);
        throw new RateLimitExceededException({
          message: 'Too many failed sign-in attempts. Please wait before trying again.',
          retryAfterSec: ipEmailSlot.retryAfterSec,
          limit: DEFAULT_LOGIN_FAILURE_CONFIG.ipEmailLimit,
          resetEpochSec: ipEmailSlot.resetEpochSec,
          policyName: 'auth_login_failure_lock',
        });
      }

      const emailSlot = await this.store.tryAcquireFailureSlot(
        emailKey,
        DEFAULT_LOGIN_FAILURE_CONFIG.emailGlobalLimit,
        DEFAULT_LOGIN_FAILURE_CONFIG.emailGlobalWindowSec,
      );
      if (!emailSlot.allowed) {
        await this.store.releaseFailureSlot(ipEmailKey).catch(() => null);
        this.authFailureBlocksTotal += 1;
        this.recordPolicyMetric('auth_login_failure_lock', false);
        throw new RateLimitExceededException({
          message: 'Too many failed sign-in attempts. Please wait before trying again.',
          retryAfterSec: emailSlot.retryAfterSec,
          limit: DEFAULT_LOGIN_FAILURE_CONFIG.emailGlobalLimit,
          resetEpochSec: emailSlot.resetEpochSec,
          policyName: 'auth_login_failure_lock',
        });
      }
    } catch (err) {
      if (err instanceof RateLimitExceededException) {
        throw err;
      }
      this.storeUnavailableTotal += 1;
      throw new ServiceUnavailableException(
        'Authentication protection store is temporarily unavailable. Please try again shortly.',
      );
    }
  }

  /**
   * Releases reserved failure slots when password verification succeeds.
   * Clears the caller's IP+email bucket on full login while only decrementing 1 from the global
   * email counter so legitimate logins neither burn global quota nor erase distributed abuse tracking.
   */
  async releaseLoginAttemptSlotsOnValidPassword(
    clientIp: string,
    rawEmail: string,
    resetIpEmailBucket: boolean,
  ): Promise<void> {
    if (!this.enabled) return;
    const email = normalizeRateLimitEmail(rawEmail);
    if (!email) return;

    const ipEmailKey = this.buildLoginFailureIpEmailKey(clientIp, email);
    const emailKey = this.buildLoginFailureEmailKey(email);
    await Promise.all([
      resetIpEmailBucket
        ? this.store.resetKey(ipEmailKey)
        : this.store.releaseFailureSlot(ipEmailKey),
      this.store.releaseFailureSlot(emailKey),
    ]).catch(() => null);
  }

  /**
   * Clears the global email login failure lock after verified single-use password reset completion
   * so targeted cross-IP account DoS cannot persist past self-service recovery.
   */
  async clearEmailLoginLock(rawEmail: string): Promise<void> {
    if (!this.enabled) return;
    const email = normalizeRateLimitEmail(rawEmail);
    if (!email) return;

    const emailKey = this.buildLoginFailureEmailKey(email);
    await this.store.resetKey(emailKey).catch(() => null);
  }

  async checkHealth(): Promise<{
    enabled: boolean;
    store: 'redis' | 'memory';
    ready: boolean;
    status: 'healthy' | 'degraded' | 'unavailable';
  }> {
    if (!this.enabled) {
      return {
        enabled: false,
        store: this.store.storeType,
        ready: true,
        status: 'degraded',
      };
    }
    const storeHealth: RateLimitStoreHealth = await this.store.ping();
    return {
      enabled: true,
      store: storeHealth.storeType,
      ready: storeHealth.ready,
      status: storeHealth.status,
    };
  }

  getMetricsSnapshot(): RateLimitMetricsSnapshot {
    const policyRecord: Record<string, { allowed: number; blocked: number }> = {};
    for (const [k, v] of this.byPolicy.entries()) {
      policyRecord[k] = { ...v };
    }
    return {
      enabled: this.enabled,
      storeType: this.store.storeType,
      allowedTotal: this.allowedTotal,
      blockedTotal: this.blockedTotal,
      storeUnavailableTotal: this.storeUnavailableTotal,
      authFailureBlocksTotal: this.authFailureBlocksTotal,
      byPolicy: policyRecord,
    };
  }

  private buildLoginFailureIpEmailKey(clientIp: string, email: string): string {
    return `smn:rl:v1:auth_login_fail:ipe:${this.keyService.hashIdentifier(
      'login_fail_ipe',
      `${clientIp}|${email}`,
    )}`;
  }

  private buildLoginFailureEmailKey(email: string): string {
    return `smn:rl:v1:auth_login_fail:em:${this.keyService.hashIdentifier(
      'login_fail_em',
      email,
    )}`;
  }

  private recordPolicyMetric(policyName: string, allowed: boolean): void {
    const entry = this.byPolicy.get(policyName) || { allowed: 0, blocked: 0 };
    if (allowed) {
      this.allowedTotal += 1;
      entry.allowed += 1;
    } else {
      this.blockedTotal += 1;
      entry.blocked += 1;
    }
    this.byPolicy.set(policyName, entry);
  }
}
