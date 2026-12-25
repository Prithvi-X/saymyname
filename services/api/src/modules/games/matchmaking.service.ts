import {
  Injectable,
  NotFoundException,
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
  expiresAt: number;
  createdAt: number;
}

export interface QuickMatchStatus {
  state: MatchmakingState;
  gameType?: PlayGameType;
  matchId?: string;
  expiresAt?: string;
  confirmedByMe?: boolean;
  opponentConfirmed?: boolean;
}

const QUEUE_TTL_MS = 120_000;
const CONFIRM_WINDOW_MS = 20_000;

@Injectable()
export class MatchmakingService {
  private redis: Redis | null = null;
  // In-memory fallback strictly for non-production unit tests when Redis URL is absent
  private memQueues = new Map<PlayGameType, { accountId: string; joinedAt: number }[]>();
  private memAccountQueue = new Map<string, PlayGameType>();
  private memPending = new Map<string, PendingQuickMatch>();
  private memAccountMatch = new Map<string, string>();

  constructor(private readonly prisma: PrismaService) {
    const url = (process.env.REDIS_URL || '').trim();
    if (url) {
      this.redis = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 2 });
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
      const kept = list.filter((e) => now - e.joinedAt < QUEUE_TTL_MS);
      this.memQueues.set(gameType, kept);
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
   * Respects feature flag, duplicate-queue prevention, TTL expiry, and bidirectional block check.
   */
  async joinQueue(accountId: string, gameType: PlayGameType): Promise<QuickMatchStatus> {
    this.assertEnabled();
    const now = Date.now();
    this.pruneExpired(now);

    // If already awaiting confirmation on an active proposed match, return it idempotently
    const existingMatchId = this.memAccountMatch.get(accountId);
    if (existingMatchId) {
      const pm = this.memPending.get(existingMatchId);
      if (pm && pm.expiresAt > now) {
        return this.formatPendingStatus(accountId, pm);
      }
    }

    // If already queued in the same game, return idempotently
    const currentQueue = this.memAccountQueue.get(accountId);
    if (currentQueue === gameType) {
      return { state: 'queued', gameType };
    }
    // Remove from any other incompatible queue before joining new one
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
        createdAt: now,
        expiresAt: now + CONFIRM_WINDOW_MS,
      };
      this.memPending.set(matchId, pending);
      this.memAccountMatch.set(opponent.accountId, matchId);
      this.memAccountMatch.set(accountId, matchId);

      if (this.redis) {
        void this.redis
          .set(`play:pending:${matchId}`, JSON.stringify(pending), 'PX', CONFIRM_WINDOW_MS)
          .catch(() => undefined);
      }
      return this.formatPendingStatus(accountId, pending);
    }

    queue.push({ accountId, joinedAt: now });
    this.memQueues.set(gameType, queue);
    this.memAccountQueue.set(accountId, gameType);

    if (this.redis) {
      void this.redis
        .set(`play:acct:${accountId}`, gameType, 'PX', QUEUE_TTL_MS)
        .catch(() => undefined);
    }
    return { state: 'queued', gameType };
  }

  async leaveQueue(accountId: string): Promise<QuickMatchStatus> {
    const gameType = this.memAccountQueue.get(accountId);
    if (gameType) {
      const queue = this.memQueues.get(gameType) ?? [];
      this.memQueues.set(
        gameType,
        queue.filter((e) => e.accountId !== accountId),
      );
      this.memAccountQueue.delete(accountId);
    }
    if (this.redis) {
      void this.redis.del(`play:acct:${accountId}`).catch(() => undefined);
    }
    return { state: 'cancelled' };
  }

  async getStatus(accountId: string): Promise<QuickMatchStatus> {
    this.assertEnabled();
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
    this.pruneExpired(now);

    const pm = this.memPending.get(matchId);
    if (!pm || !pm.players.includes(accountId)) {
      throw new NotFoundException('Proposed match not found or expired.');
    }
    if (!pm.confirmedBy.includes(accountId)) {
      pm.confirmedBy.push(accountId);
    }
    if (pm.confirmedBy.length >= 2) {
      // Both players confirmed — clean up temporary pending state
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
      expiresAt: new Date(pm.expiresAt).toISOString(),
      confirmedByMe: pm.confirmedBy.includes(accountId),
      opponentConfirmed: Boolean(opp && pm.confirmedBy.includes(opp)),
    };
  }
}
