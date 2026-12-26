import {
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import Redis from 'ioredis';
import { PrismaService } from '../../prisma/prisma.service';
import { getGameEngine, listPlayGameCatalog } from './engines/game-engine.registry';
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

redis.call('ZREMRANGEBYSCORE', queueKey, '-inf', minValidMs)

local existing = redis.call('GET', acctKey)
if existing and string.sub(existing, 1, 8) == 'pending:' then
  return { 'PENDING', string.sub(existing, 9) }
end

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
      redis.call('ZREM', queueKey, oppId)
    end
  end
end

redis.call('ZADD', queueKey, nowMs, accountId)
redis.call('SET', acctKey, 'queue:' .. gameType, 'PX', queueTtlMs)
return { 'QUEUED' }
`;

@Injectable()
export class MatchmakingService implements OnModuleDestroy {
  private redis: Redis | null = null;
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

  private async runInTx<T>(fn: (tx: any) => Promise<T>): Promise<T> {
    const prismaAny = this.prisma as any;
    if (typeof prismaAny?.$transaction === 'function') {
      return prismaAny.$transaction((tx: any) => fn(tx));
    }
    return fn(prismaAny);
  }

  private hasDurableQuickMatches(): boolean {
    const prismaAny = this.prisma as any;
    return (
      typeof prismaAny?.quickMatchRecord?.create === 'function' &&
      typeof prismaAny?.quickMatchRecord?.findUnique === 'function'
    );
  }

  private async isBlockedPair(accountA: string, accountB: string, db: any = this.prisma): Promise<boolean> {
    if (typeof db?.userBlock?.findFirst !== 'function') return false;
    const block = await db.userBlock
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

  private async ensureCatalogEntry(tx: any, gameType: PlayGameType) {
    const item = listPlayGameCatalog().find((g) => g.gameType === gameType);
    const existing = await tx.gameCatalog.findUnique({ where: { gameKey: gameType } });
    if (existing) return existing;
    return tx.gameCatalog.create({
      data: {
        gameKey: gameType,
        title: item?.title || gameType,
        description: item?.description || gameType,
        minPlayers: 2,
        maxPlayers: 2,
        isActive: true,
      },
    });
  }

  /**
   * Atomically creates exactly one persistent GameSession + GameSessionMember rows
   * + transactional OutboxEvent for a mutually confirmed QuickMatchRecord.
   * Safe to call concurrently or repeatedly by confirmMatch() and the crash reconciler.
   */
  private async materializeSessionForConfirmedMatch(
    matchId: string,
    now: Date = new Date(),
  ): Promise<{ gameSessionId: string | null; status: MatchmakingState }> {
    try {
      return await this.runInTx(async (tx: any) => {
        const record = await tx.quickMatchRecord.findUnique({ where: { id: matchId } });
        if (!record) return { gameSessionId: null, status: 'expired' as const };
        if (record.gameSessionId) {
          return { gameSessionId: record.gameSessionId, status: 'confirmed' as const };
        }
        if (record.status === 'cancelled' || record.status === 'declined' || record.status === 'expired') {
          return { gameSessionId: null, status: record.status as MatchmakingState };
        }
        if (!record.playerOneConfirmedAt || !record.playerTwoConfirmedAt) {
          return { gameSessionId: null, status: 'awaiting_confirmation' as const };
        }
        if (await this.isBlockedPair(record.playerOneId, record.playerTwoId, tx)) {
          await tx.quickMatchRecord.update({
            where: { id: matchId },
            data: { status: 'cancelled' },
          });
          return { gameSessionId: null, status: 'cancelled' as const };
        }

        const gameType = record.gameType as PlayGameType;
        const engine = getGameEngine(gameType);
        const initialState = engine.createInitialState([record.playerOneId, record.playerTwoId]);
        const catalogRow = await this.ensureCatalogEntry(tx, gameType);

        const session = await tx.gameSession.create({
          data: {
            conversationId: null,
            originConversationId: null,
            gameId: catalogRow.id,
            gameType,
            mode: 'quick_match',
            sessionStatus: 'active',
            currentTurnAccountId: initialState.currentTurnAccountId,
            stateVersion: 0,
            currentState: initialState,
            startedAt: now,
            members: {
              create: [
                { accountId: record.playerOneId, role: 'player', score: 0 },
                { accountId: record.playerTwoId, role: 'player', score: 0 },
              ],
            },
          },
        });

        await tx.quickMatchRecord.update({
          where: { id: matchId },
          data: { status: 'active', gameSessionId: session.id },
        });

        if (typeof tx.outboxEvent?.create === 'function') {
          await tx.outboxEvent.create({
            data: {
              aggregateType: 'game_session',
              aggregateId: session.id,
              eventType: 'game.session.started',
              payload: {
                matchId,
                gameSessionId: session.id,
                gameType,
                mode: 'quick_match',
                players: [record.playerOneId, record.playerTwoId],
                currentTurnAccountId: initialState.currentTurnAccountId,
                stateVersion: 0,
              },
              status: 'pending',
              retryCount: 0,
              nextAttemptAt: now,
              processedAt: null,
            },
          });
        }

        return { gameSessionId: session.id, status: 'confirmed' as const };
      });
    } catch (err: any) {
      // Recover cleanly from concurrent P2002 unique race on gameSessionId
      if (err?.code === 'P2002') {
        const latest = await (this.prisma as any).quickMatchRecord
          .findUnique({ where: { id: matchId } })
          .catch(() => null);
        if (latest?.gameSessionId) {
          return { gameSessionId: latest.gameSessionId, status: 'confirmed' };
        }
      }
      throw err;
    }
  }

  /**
   * Crash-recovery reconciler:
   * - Expires stale awaiting_confirmation QuickMatchRecords.
   * - Materializes missing GameSessions for confirmed records lacking gameSessionId.
   * Safe to run repeatedly and concurrently across multiple API instances.
   */
  async reconcileConfirmedMatches(
    limit = 50,
    now: Date = new Date(),
  ): Promise<{ expired: number; recovered: number; cancelled: number }> {
    const stats = { expired: 0, recovered: 0, cancelled: 0 };
    if (!this.hasDurableQuickMatches()) return stats;
    const prismaAny = this.prisma as any;

    if (typeof prismaAny.quickMatchRecord?.updateMany === 'function') {
      const expRes = await prismaAny.quickMatchRecord.updateMany({
        where: {
          status: 'awaiting_confirmation',
          expiresAt: { lte: now },
        },
        data: { status: 'expired' },
      });
      stats.expired = Number(expRes?.count ?? 0);
    }

    if (typeof prismaAny.quickMatchRecord?.findMany === 'function') {
      const stranded = await prismaAny.quickMatchRecord.findMany({
        where: { status: 'confirmed', gameSessionId: null },
        orderBy: { updatedAt: 'asc' },
        take: Math.max(1, Math.min(100, limit)),
      });
      for (const row of stranded || []) {
        const res = await this.materializeSessionForConfirmedMatch(row.id, now);
        if (res.status === 'confirmed' && res.gameSessionId) stats.recovered += 1;
        else if (res.status === 'cancelled') stats.cancelled += 1;
      }
    }

    return stats;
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

  async joinQueue(accountId: string, gameType: PlayGameType): Promise<QuickMatchStatus> {
    this.assertEnabled();
    const now = Date.now();
    const expiresAt = new Date(now + CONFIRM_WINDOW_MS);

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
          return this.formatPendingStatus(accountId, JSON.parse(stored) as PendingQuickMatch);
        }
      }
      if (action === 'PAIRED' && raw[1]) {
        const opponentId = raw[1];
        if (await this.isBlockedPair(accountId, opponentId)) {
          await this.redis.del(acctKey, `play:acct:${opponentId}`);
          await this.redis.zadd(queueKey, now, accountId);
          await this.redis.set(acctKey, `queue:${gameType}`, 'PX', QUEUE_TTL_MS);
          return { state: 'queued', gameType };
        }
        if (this.hasDurableQuickMatches()) {
          try {
            await (this.prisma as any).quickMatchRecord.create({
              data: {
                id: candidateMatchId,
                gameType,
                playerOneId: opponentId,
                playerTwoId: accountId,
                status: 'awaiting_confirmation',
                expiresAt,
              },
            });
          } catch (err) {
            // Roll back Redis locks safely if PostgreSQL persistence fails
            await this.redis.del(acctKey, `play:acct:${opponentId}`).catch(() => undefined);
            throw err;
          }
        }
        const pending: PendingQuickMatch = {
          matchId: candidateMatchId,
          gameType,
          players: [opponentId, accountId],
          confirmedBy: [],
          gameSessionId: null,
          createdAt: now,
          expiresAt: expiresAt.getTime(),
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

    // In-memory queue fallback (for unit tests without Redis)
    this.pruneExpired(now);
    const existingMatchId = this.memAccountMatch.get(accountId);
    if (existingMatchId) {
      const pm = this.memPending.get(existingMatchId);
      if (pm && pm.expiresAt > now) {
        return this.formatPendingStatus(accountId, pm);
      }
    }

    const currentQueue = this.memAccountQueue.get(accountId);
    if (currentQueue === gameType) return { state: 'queued', gameType };
    if (currentQueue && currentQueue !== gameType) await this.leaveQueue(accountId);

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
      if (this.hasDurableQuickMatches()) {
        await (this.prisma as any).quickMatchRecord.create({
          data: {
            id: matchId,
            gameType,
            playerOneId: opponent.accountId,
            playerTwoId: accountId,
            status: 'awaiting_confirmation',
            expiresAt,
          },
        });
      }
      const pending: PendingQuickMatch = {
        matchId,
        gameType,
        players: [opponent.accountId, accountId],
        confirmedBy: [],
        gameSessionId: null,
        createdAt: now,
        expiresAt: expiresAt.getTime(),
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
        if (this.hasDurableQuickMatches()) {
          const rec = await (this.prisma as any).quickMatchRecord.findUnique({
            where: { id: matchId },
          });
          if (rec) return this.formatRecordStatus(accountId, rec);
        }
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
      if (this.hasDurableQuickMatches()) {
        const rec = await (this.prisma as any).quickMatchRecord.findUnique({
          where: { id: matchId },
        });
        if (rec) return this.formatRecordStatus(accountId, rec);
      }
      const pm = this.memPending.get(matchId);
      if (pm) return this.formatPendingStatus(accountId, pm);
    }
    const queue = this.memAccountQueue.get(accountId);
    if (queue) return { state: 'queued', gameType: queue };
    return { state: 'idle' };
  }

  async confirmMatch(accountId: string, matchId: string): Promise<QuickMatchStatus> {
    this.assertEnabled();
    const nowDate = new Date();
    const now = nowDate.getTime();

    if (this.hasDurableQuickMatches()) {
      const prismaAny = this.prisma as any;
      const rec = await prismaAny.quickMatchRecord.findUnique({ where: { id: matchId } });
      if (!rec || (rec.playerOneId !== accountId && rec.playerTwoId !== accountId)) {
        throw new NotFoundException('Proposed match not found or expired.');
      }
      if (rec.gameSessionId) {
        return {
          state: 'confirmed',
          gameType: rec.gameType as PlayGameType,
          matchId,
          gameSessionId: rec.gameSessionId,
          confirmedByMe: true,
          opponentConfirmed: true,
        };
      }
      if (rec.status === 'cancelled' || rec.status === 'declined' || rec.status === 'expired') {
        return { state: rec.status as MatchmakingState, matchId };
      }
      if (new Date(rec.expiresAt).getTime() <= now) {
        await prismaAny.quickMatchRecord.update({
          where: { id: matchId },
          data: { status: 'expired' },
        });
        return { state: 'expired', matchId };
      }
      if (await this.isBlockedPair(rec.playerOneId, rec.playerTwoId)) {
        await prismaAny.quickMatchRecord.update({
          where: { id: matchId },
          data: { status: 'cancelled' },
        });
        return { state: 'cancelled', matchId };
      }

      const isP1 = rec.playerOneId === accountId;
      const updated = await prismaAny.quickMatchRecord.update({
        where: { id: matchId },
        data: {
          ...(isP1 ? { playerOneConfirmedAt: nowDate } : { playerTwoConfirmedAt: nowDate }),
          status:
            (isP1 && rec.playerTwoConfirmedAt) || (!isP1 && rec.playerOneConfirmedAt)
              ? 'confirmed'
              : 'awaiting_confirmation',
        },
      });

      if (updated.playerOneConfirmedAt && updated.playerTwoConfirmedAt) {
        const materialized = await this.materializeSessionForConfirmedMatch(matchId, nowDate);
        if (this.redis) {
          await this.redis
            .del(`play:pending:${matchId}`, `play:acct:${rec.playerOneId}`, `play:acct:${rec.playerTwoId}`)
            .catch(() => undefined);
        }
        return {
          state: materialized.status,
          gameType: rec.gameType as PlayGameType,
          matchId,
          gameSessionId: materialized.gameSessionId,
          confirmedByMe: true,
          opponentConfirmed: true,
        };
      }

      return this.formatRecordStatus(accountId, updated);
    }

    // Fallback when durable quickMatchRecord mock isn't wired (existing unit tests)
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
    if (this.hasDurableQuickMatches()) {
      const prismaAny = this.prisma as any;
      const rec = await prismaAny.quickMatchRecord.findUnique({ where: { id: matchId } });
      if (!rec || (rec.playerOneId !== accountId && rec.playerTwoId !== accountId)) {
        return { state: 'expired' };
      }
      if (!rec.gameSessionId && rec.status === 'awaiting_confirmation') {
        await prismaAny.quickMatchRecord.update({
          where: { id: matchId },
          data: { status: 'declined' },
        });
      }
      if (this.redis) {
        await this.redis
          .del(`play:pending:${matchId}`, `play:acct:${rec.playerOneId}`, `play:acct:${rec.playerTwoId}`)
          .catch(() => undefined);
      }
      return { state: 'cancelled', matchId };
    }

    const pm = this.memPending.get(matchId);
    if (!pm || !pm.players.includes(accountId)) return { state: 'expired' };
    this.memPending.delete(matchId);
    for (const p of pm.players) {
      if (this.memAccountMatch.get(p) === matchId) this.memAccountMatch.delete(p);
    }
    return { state: 'cancelled', matchId };
  }

  private formatRecordStatus(accountId: string, rec: any): QuickMatchStatus {
    const isP1 = rec.playerOneId === accountId;
    const confirmedByMe = Boolean(isP1 ? rec.playerOneConfirmedAt : rec.playerTwoConfirmedAt);
    const opponentConfirmed = Boolean(isP1 ? rec.playerTwoConfirmedAt : rec.playerOneConfirmedAt);
    return {
      state: rec.gameSessionId ? 'confirmed' : (rec.status as MatchmakingState),
      gameType: rec.gameType as PlayGameType,
      matchId: rec.id,
      gameSessionId: rec.gameSessionId ?? null,
      expiresAt: rec.expiresAt ? new Date(rec.expiresAt).toISOString() : undefined,
      confirmedByMe,
      opponentConfirmed,
    };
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
