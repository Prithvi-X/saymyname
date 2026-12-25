import {
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import Redis from 'ioredis';
import { PrismaService } from '../../prisma/prisma.service';
import type { PlayGameType } from './engines/game-engine.types';

export type MatchmakingState =
  | 'idle'
  | 'queued'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'cancelled'
  | 'expired';

export interface PendingQuickMatch {
  matchId: string;
  gameType: PlayGameType;
  players: [string, string];
  confirmedBy: string[];
  gameSessionId?: string | null;
  expiresAt: number;
  createdAt: number;
}

export interface QuickMatchStatus {
  state: MatchmakingState;
  gameType?: PlayGameType;
  matchId?: string;
  gameSessionId?: string | null;
  expiresAt?: string;
  confirmedByMe?: boolean;
  opponentConfirmed?: boolean;
}

const QUEUE_TTL_MS = 120_000;
const CONFIRM_WINDOW_MS = 20_000;

/**
 * Atomic Redis Lua pairing script:
 * KEYS[1] = queue ZSET (play:queue:<gameType>)
 * KEYS[2] = joiner account lock (play:acct:<accountId>)
 * ARGV[1] = joiner accountId
 * ARGV[2] = nowMs
 * ARGV[3] = minValidJoinedAtMs (nowMs - QUEUE_TTL_MS)
 * ARGV[4] = gameType
 * ARGV[5] = queueTtlMs
 * ARGV[6] = matchId
 * ARGV[7] = confirmWindowMs
 *
 * Returns:
 *   { "QUEUED" } if joiner was added to queue (or already queued)
 *   { "PAIRED", opponentId } if atomically paired & both locks transitioned to pending match
 *   { "PENDING", existingMatchId } if joiner already has an active pending match
 */
const ATOMIC_PAIR_LUA = `
local queueKey = KEYS[1]
local acctKey = KEYS[2]
local accountId = ARGV[1]
local nowMs = tonumber(ARGV[2])
local minValidMs = tonumber(ARGV[3])
local gameType = ARGV[4]
local queueTtlMs = tonumber(ARGV[5])
local matchId = ARGV[6]
local confirmWindowMs = tonumber(ARGV[7])

-- 1. Drop expired entries from queue head
redis.call('ZREMRANGEBYSCORE', queueKey, '-inf', minValidMs)

-- 2. Check if joiner already has an active pending match
local existing = redis.call('GET', acctKey)
if existing and string.sub(existing, 1, 8) == 'pending:' then
  return { 'PENDING', string.sub(existing, 9) }
end

-- 3. Pop oldest eligible opponent (never self)
local candidates = redis.call('ZRANGE', queueKey, 0, 20)
for _, oppId in ipairs(candidates) do
  if oppId ~= accountId then
    local oppLock = redis.call('GET', 'play:acct:' .. oppId)
    if oppLock == 'queue:' .. gameType then
      redis.call('ZREM', queueKey, oppId)
      redis.call('ZREM', queueKey, accountId)
      redis.call('SET', 'play:acct:' .. oppId, 'pending:' .. matchId, 'PX', confirmWindowMs)
      redis.call('SET', acctKey, 'pending:' .. matchId, 'PX', confirmWindowMs)
      return { 'PAIRED', oppId }
    else
      -- Stale queue entry whose account lock expired/changed
      redis.call('ZREM', queueKey, oppId)
    end
  end
end

-- 4. No opponent available -> enqueue joiner idempotently
redis.call('ZADD', queueKey, nowMs, accountId)
redis.call('SET', acctKey, 'queue:' .. gameType, 'PX', queueTtlMs)
return { 'QUEUED' }
`;

@Injectable()
export class MatchmakingService implements OnModuleDestroy {
  private redis: Redis | null = null;
  // In-memory fallback strictly for unit tests when Redis URL is absent
  private memQueues = new Map<PlayGameType, { accountId: string; joinedAt: number }[]>();
  private memAccountQueue = new Map<string, PlayGameType>();
  private memPending = new Map<string, PendingQuickMatch>();
  private memAccountMatch = new Map<string, string>();

  constructor(private readonly prisma: PrismaService, redisClient?: Redis) {
    if (redisClient) {
      this.redis = redisClient;
    } else {
      const url = (process.env.REDIS_URL || '').trim();
      if (url) {
        this.redis = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 2 });
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis) {
      await this.redis.quit().catch(() => undefined);
    }
  }

  private assertEnabled(): void {
    if (process.env.PLAY_QUICK_MATCH_ENABLED !== 'true') {
      throw new ServiceUnavailableException({
        code: 'PLAY_QUICK_MATCH_DISABLED',
        message: 'Quick Match is currently disabled behind its feature flag.',
      });
    }
  }

  private async isBlockedPair(accountA: string, accountB: string): Promise<boolean> {
    const prismaAny = this.prisma as any;
    if (typeof prismaAny?.userBlock?.findFirst !== 'function') return false;
    const block = await prismaAny.userBlock
      .findFirst({
        where: {
          OR: [
            { blockerId: accountA, blockedId: accountB },
            { blockerId: accountB, blockedId: accountA },
          ],
        },
        select: { id: true },
      })
      .catch(() => null);
    return Boolean(block);
  }

  private pruneExpired(now: number): void {
    for (const [gameType, list] of this.memQueues.entries()) {
      this.memQueues.set(
        gameType,
        list.filter((e) => now - e.joinedAt < QUEUE_TTL_MS),
      );
    }
    for (const [matchId, pending] of this.memPending.entries()) {
      if (pending.expiresAt <= now) {
        for (const p of pending.players) {
          if (this.memAccountMatch.get(p) === matchId) this.memAccountMatch.delete(p);
        }
        this.memPending.delete(matchId);
      }
    }
  }

  /**
   * Opt-in join for a game-specific matchmaking queue.
   * Uses atomic Redis Lua pairing when Redis is configured so concurrent API
   * instances can never double-pair or self-pair a player.
   */
  async joinQueue(accountId: string, gameType: PlayGameType): Promise<QuickMatchStatus> {
    this.assertEnabled();
    const now = Date.now();

    if (this.redis) {
      const queueKey = `play:queue:${gameType}`;
      const acctKey = `play:acct:${accountId}`;
      const candidateMatchId = crypto.randomUUID();
      const raw = (await this.redis.eval(
        ATOMIC_PAIR_LUA,
        2,
        queueKey,
        acctKey,
        accountId,
        String(now),
        String(now - QUEUE_TTL_MS),
        gameType,
        String(QUEUE_TTL_MS),
        candidateMatchId,
        String(CONFIRM_WINDOW_MS),
      )) as string[];

      const action = raw?.[0];
      if (action === 'PENDING' && raw[1]) {
        const stored = await this.redis.get(`play:pending:${raw[1]}`);
        if (stored) {
          const pm = JSON.parse(stored) as PendingQuickMatch;
          return this.formatPendingStatus(accountId, pm);
        }
      }
      if (action === 'PAIRED' && raw[1]) {
        const opponentId = raw[1];
        // Re-check bidirectional blocks right after atomic pop; re-enqueue both safely if blocked
        if (await this.isBlockedPair(accountId, opponentId)) {
          await this.redis.del(acctKey, `play:acct:${opponentId}`);
          await this.redis.zadd(queueKey, now, accountId);
          await this.redis.set(acctKey, `queue:${gameType}`, 'PX', QUEUE_TTL_MS);
          return { state: 'queued', gameType };
        }
        const pending: PendingQuickMatch = {
          matchId: candidateMatchId,
          gameType,
          players: [opponentId, accountId],
          confirmedBy: [],
          gameSessionId: null,
          createdAt: now,
          expiresAt: now + CONFIRM_WINDOW_MS,
        };
        await this.redis.set(
          `play:pending:${candidateMatchId}`,
          JSON.stringify(pending),
          'PX',
          CONFIRM_WINDOW_MS,
        );
        return this.formatPendingStatus(accountId, pending);
      }
      return { state: 'queued', gameType };
    }

    // In-memory fallback (unit tests without Redis)
    this.pruneExpired(now);
    const existingMatchId = this.memAccountMatch.get(accountId);
    if (existingMatchId) {
      const pm = this.memPending.get(existingMatchId);
      if (pm && pm.expiresAt > now) {
        return this.formatPendingStatus(accountId, pm);
      }
    }

    const currentQueue = this.memAccountQueue.get(accountId);
    if (currentQueue === gameType) {
      return { state: 'queued', gameType };
    }
    if (currentQueue && currentQueue !== gameType) {
      await this.leaveQueue(accountId);
    }

    const queue = this.memQueues.get(gameType) ?? [];
    let opponentIndex = -1;
    for (let i = 0; i < queue.length; i += 1) {
      const candidate = queue[i];
      if (candidate.accountId === accountId) continue;
      if (this.memAccountMatch.has(candidate.accountId)) continue;
      if (await this.isBlockedPair(accountId, candidate.accountId)) continue;
      opponentIndex = i;
      break;
    }

    if (opponentIndex >= 0) {
      const [opponent] = queue.splice(opponentIndex, 1);
      this.memQueues.set(gameType, queue);
      this.memAccountQueue.delete(opponent.accountId);

      const matchId = crypto.randomUUID();
      const pending: PendingQuickMatch = {
        matchId,
        gameType,
        players: [opponent.accountId, accountId],
        confirmedBy: [],
        gameSessionId: null,
        createdAt: now,
        expiresAt: now + CONFIRM_WINDOW_MS,
      };
      this.memPending.set(matchId, pending);
      this.memAccountMatch.set(opponent.accountId, matchId);
      this.memAccountMatch.set(accountId, matchId);
      return this.formatPendingStatus(accountId, pending);
    }

    queue.push({ accountId, joinedAt: now });
    this.memQueues.set(gameType, queue);
    this.memAccountQueue.set(accountId, gameType);
    return { state: 'queued', gameType };
  }

  async leaveQueue(accountId: string): Promise<QuickMatchStatus> {
    if (this.redis) {
      const lock = await this.redis.get(`play:acct:${accountId}`);
      if (lock && lock.startsWith('queue:')) {
        const gameType = lock.slice(6);
        await this.redis.zrem(`play:queue:${gameType}`, accountId);
        await this.redis.del(`play:acct:${accountId}`);
      }
      return { state: 'cancelled' };
    }

    const gameType = this.memAccountQueue.get(accountId);
    if (gameType) {
      const queue = this.memQueues.get(gameType) ?? [];
      this.memQueues.set(
        gameType,
        queue.filter((e) => e.accountId !== accountId),
      );
      this.memAccountQueue.delete(accountId);
    }
    return { state: 'cancelled' };
  }

  async getStatus(accountId: string): Promise<QuickMatchStatus> {
    this.assertEnabled();
    if (this.redis) {
      const lock = await this.redis.get(`play:acct:${accountId}`);
      if (!lock) return { state: 'idle' };
      if (lock.startsWith('queue:')) {
        return { state: 'queued', gameType: lock.slice(6) as PlayGameType };
      }
      if (lock.startsWith('pending:')) {
        const matchId = lock.slice(8);
        const stored = await this.redis.get(`play:pending:${matchId}`);
        if (stored) {
          return this.formatPendingStatus(accountId, JSON.parse(stored) as PendingQuickMatch);
        }
      }
      return { state: 'idle' };
    }

    const now = Date.now();
    this.pruneExpired(now);
    const matchId = this.memAccountMatch.get(accountId);
    if (matchId) {
      const pm = this.memPending.get(matchId);
      if (pm) return this.formatPendingStatus(accountId, pm);
    }
    const queue = this.memAccountQueue.get(accountId);
    if (queue) return { state: 'queued', gameType: queue };
    return { state: 'idle' };
  }

  async confirmMatch(accountId: string, matchId: string): Promise<QuickMatchStatus> {
    this.assertEnabled();
    const now = Date.now();

    if (this.redis) {
      const key = `play:pending:${matchId}`;
      const raw = await this.redis.get(key);
      if (!raw) throw new NotFoundException('Proposed match not found or expired.');
      const pm = JSON.parse(raw) as PendingQuickMatch;
      if (!pm.players.includes(accountId)) {
        throw new NotFoundException('Proposed match not found or expired.');
      }
      if (pm.gameSessionId) {
        return {
          state: 'confirmed',
          gameType: pm.gameType,
          matchId,
          gameSessionId: pm.gameSessionId,
          confirmedByMe: true,
          opponentConfirmed: true,
        };
      }
      if (!pm.confirmedBy.includes(accountId)) {
        pm.confirmedBy.push(accountId);
      }
      if (pm.confirmedBy.length >= 2) {
        if (await this.isBlockedPair(pm.players[0], pm.players[1])) {
          await this.redis.del(key, `play:acct:${pm.players[0]}`, `play:acct:${pm.players[1]}`);
          return { state: 'cancelled', matchId };
        }
        pm.gameSessionId = pm.gameSessionId || matchId;
        await this.redis.set(key, JSON.stringify(pm), 'PX', 60_000);
        await this.redis.del(`play:acct:${pm.players[0]}`, `play:acct:${pm.players[1]}`);
        return {
          state: 'confirmed',
          gameType: pm.gameType,
          matchId,
          gameSessionId: pm.gameSessionId,
          confirmedByMe: true,
          opponentConfirmed: true,
        };
      }
      await this.redis.set(key, JSON.stringify(pm), 'PX', Math.max(1000, pm.expiresAt - now));
      return this.formatPendingStatus(accountId, pm);
    }

    this.pruneExpired(now);
    const pm = this.memPending.get(matchId);
    if (!pm || !pm.players.includes(accountId)) {
      throw new NotFoundException('Proposed match not found or expired.');
    }
    if (!pm.confirmedBy.includes(accountId)) {
      pm.confirmedBy.push(accountId);
    }
    if (pm.confirmedBy.length >= 2) {
      this.memPending.delete(matchId);
      for (const p of pm.players) this.memAccountMatch.delete(p);
      return {
        state: 'confirmed',
        gameType: pm.gameType,
        matchId,
        confirmedByMe: true,
        opponentConfirmed: true,
      };
    }
    return this.formatPendingStatus(accountId, pm);
  }

  async declineMatch(accountId: string, matchId: string): Promise<QuickMatchStatus> {
    this.assertEnabled();
    if (this.redis) {
      const key = `play:pending:${matchId}`;
      const raw = await this.redis.get(key);
      if (!raw) return { state: 'expired' };
      const pm = JSON.parse(raw) as PendingQuickMatch;
      if (!pm.players.includes(accountId)) return { state: 'expired' };
      await this.redis.del(key, `play:acct:${pm.players[0]}`, `play:acct:${pm.players[1]}`);
      return { state: 'cancelled', matchId };
    }

    const pm = this.memPending.get(matchId);
    if (!pm || !pm.players.includes(accountId)) {
      return { state: 'expired' };
    }
    this.memPending.delete(matchId);
    for (const p of pm.players) {
      if (this.memAccountMatch.get(p) === matchId) this.memAccountMatch.delete(p);
    }
    return { state: 'cancelled', matchId };
  }

  private formatPendingStatus(accountId: string, pm: PendingQuickMatch): QuickMatchStatus {
    const opp = pm.players.find((p) => p !== accountId);
    return {
      state: 'awaiting_confirmation',
      gameType: pm.gameType,
      matchId: pm.matchId,
      gameSessionId: pm.gameSessionId ?? null,
      expiresAt: new Date(pm.expiresAt).toISOString(),
      confirmedByMe: pm.confirmedBy.includes(accountId),
      opponentConfirmed: Boolean(opp && pm.confirmedBy.includes(opp)),
    };
  }
}
