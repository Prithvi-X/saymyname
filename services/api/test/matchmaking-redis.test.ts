import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import Redis from 'ioredis';
import { MatchmakingService } from '../src/modules/games/matchmaking.service';

describe('MatchmakingService Live Redis Atomic Lua Concurrency', () => {
  it('atomically pairs 20 concurrent users with zero duplicate or self-pairings', async (t) => {
    const redis = new Redis('redis://127.0.0.1:6379', {
      lazyConnect: true,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
    });
    try {
      await redis.connect();
      await redis.ping();
    } catch {
      redis.disconnect();
      t.skip('Local Redis unavailable at 127.0.0.1:6379');
      return;
    }

    process.env.PLAY_QUICK_MATCH_ENABLED = 'true';
    const svc = new MatchmakingService({} as any, redis);
    const players = Array.from({ length: 20 }, (_, i) => `test-qm-${i}-${Date.now()}`);

    try {
      // Cleanup any stale keys
      await redis.del('play:queue:tic_tac_toe');

      const results = await Promise.all(players.map((p) => svc.joinQueue(p, 'tic_tac_toe')));
      const pairedMatchIds = new Map<string, number>();
      let queuedCount = 0;

      for (const r of results) {
        if (r.state === 'awaiting_confirmation' && r.matchId) {
          pairedMatchIds.set(r.matchId, (pairedMatchIds.get(r.matchId) ?? 0) + 1);
        } else if (r.state === 'queued') {
          queuedCount += 1;
        }
      }

      // 20 simultaneous players -> exactly 10 unique pairs (10 queued + 10 paired responses)
      assert.equal(pairedMatchIds.size, 10, `expected 10 unique matches, got ${pairedMatchIds.size}`);
      assert.equal(queuedCount, 10, `expected 10 initial queued responses, got ${queuedCount}`);
      for (const [matchId, count] of pairedMatchIds.entries()) {
        assert.equal(count, 1, `match ${matchId} must be returned to exactly one joiner`);
      }

      // Cleanup test keys
      await redis.del('play:queue:tic_tac_toe');
      for (const matchId of pairedMatchIds.keys()) await redis.del(`play:pending:${matchId}`);
      for (const p of players) await redis.del(`play:acct:${p}`);
    } finally {
      delete process.env.PLAY_QUICK_MATCH_ENABLED;
      await redis.quit().catch(() => undefined);
    }
  });
});
