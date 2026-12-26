import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import { MatchmakingService } from '../src/modules/games/matchmaking.service';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';

function createDurablePrismaHarness() {
  const quickMatches = new Map<string, any>();
  const sessions = new Map<string, any>();
  const catalog = new Map<string, any>();
  const outboxEvents: any[] = [];
  let blockedPair: [string, string] | null = [A, B];

  const prisma: any = {
    $transaction: async (fn: any) => fn(prisma),
    userBlock: {
      findFirst: async ({ where }: any) => {
        if (!blockedPair) return null;
        const [x, y] = blockedPair;
        const orList = where?.OR || [];
        const hit = orList.some(
          (cl: any) =>
            (cl.blockerId === x && cl.blockedId === y) ||
            (cl.blockerId === y && cl.blockedId === x),
        );
        return hit ? { id: 'blk-1' } : null;
      },
    },
    gameCatalog: {
      findUnique: async ({ where }: any) => catalog.get(where.gameKey) || null,
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), ...data };
        catalog.set(data.gameKey, row);
        return row;
      },
    },
    gameSession: {
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), ...data };
        sessions.set(row.id, row);
        return row;
      },
    },
    outboxEvent: {
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), ...data };
        outboxEvents.push(row);
        return row;
      },
    },
    quickMatchRecord: {
      create: async ({ data }: any) => {
        const row = {
          status: 'awaiting_confirmation',
          playerOneConfirmedAt: null,
          playerTwoConfirmedAt: null,
          gameSessionId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        quickMatches.set(row.id, row);
        return row;
      },
      findUnique: async ({ where }: any) => quickMatches.get(where.id) || null,
      findMany: async ({ where }: any) =>
        Array.from(quickMatches.values()).filter(
          (r) => r.status === where.status && (where.gameSessionId === null ? !r.gameSessionId : true),
        ),
      update: async ({ where, data }: any) => {
        const row = quickMatches.get(where.id);
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const row of quickMatches.values()) {
          if (
            row.status === where.status &&
            (!where.expiresAt?.lte || new Date(row.expiresAt) <= where.expiresAt.lte)
          ) {
            Object.assign(row, data);
            count += 1;
          }
        }
        return { count };
      },
    },
  };

  return {
    prisma,
    quickMatches,
    sessions,
    outboxEvents,
    setBlockedPair: (pair: [string, string] | null) => {
      blockedPair = pair;
    },
  };
}

describe('MatchmakingService (Phase 6 durable Quick Match + crash recovery)', () => {
  it('fails closed with 503 when PLAY_QUICK_MATCH_ENABLED is not true', async () => {
    delete process.env.PLAY_QUICK_MATCH_ENABLED;
    const svc = new MatchmakingService({} as any);
    await assert.rejects(() => svc.joinQueue(A, 'tic_tac_toe'), {
      name: 'ServiceUnavailableException',
    });
  });

  it('persists QuickMatchRecord, creates exactly one GameSession + OutboxEvent on dual confirm, and is idempotent', async () => {
    process.env.PLAY_QUICK_MATCH_ENABLED = 'true';
    const { prisma, sessions, outboxEvents } = createDurablePrismaHarness();
    const svc = new MatchmakingService(prisma);

    await svc.joinQueue(A, 'connect_four');
    await svc.joinQueue(B, 'connect_four'); // blocked with A
    const paired = await svc.joinQueue(C, 'connect_four');
    assert.equal(paired.state, 'awaiting_confirmation');
    assert.ok(paired.matchId);

    const c1 = await svc.confirmMatch(A, paired.matchId!);
    assert.equal(c1.state, 'awaiting_confirmation');
    assert.equal(sessions.size, 0);

    const c2 = await svc.confirmMatch(C, paired.matchId!);
    assert.equal(c2.state, 'confirmed');
    assert.ok(c2.gameSessionId);
    assert.equal(sessions.size, 1);
    assert.equal(outboxEvents.length, 1);
    assert.equal(outboxEvents[0].eventType, 'game.session.started');

    // Repeated confirms return exact same GameSession ID without creating duplicates
    const dupA = await svc.confirmMatch(A, paired.matchId!);
    const dupC = await svc.confirmMatch(C, paired.matchId!);
    assert.equal(dupA.gameSessionId, c2.gameSessionId);
    assert.equal(dupC.gameSessionId, c2.gameSessionId);
    assert.equal(sessions.size, 1);
    assert.equal(outboxEvents.length, 1);

    delete process.env.PLAY_QUICK_MATCH_ENABLED;
  });

  it('reconciler recovers crashed confirmed match without GameSession and expires stale invites safely', async () => {
    process.env.PLAY_QUICK_MATCH_ENABLED = 'true';
    const { prisma, quickMatches, sessions, outboxEvents, setBlockedPair } =
      createDurablePrismaHarness();
    setBlockedPair(null);
    const svc = new MatchmakingService(prisma);

    // Simulate crash right after both users confirmed, before GameSession creation
    const strandedId = crypto.randomUUID();
    quickMatches.set(strandedId, {
      id: strandedId,
      gameType: 'tic_tac_toe',
      playerOneId: A,
      playerTwoId: C,
      status: 'confirmed',
      playerOneConfirmedAt: new Date(),
      playerTwoConfirmedAt: new Date(),
      gameSessionId: null,
      expiresAt: new Date(Date.now() + 20_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Expired awaiting_confirmation row
    const expiredId = crypto.randomUUID();
    quickMatches.set(expiredId, {
      id: expiredId,
      gameType: 'tic_tac_toe',
      playerOneId: B,
      playerTwoId: C,
      status: 'awaiting_confirmation',
      playerOneConfirmedAt: null,
      playerTwoConfirmedAt: null,
      gameSessionId: null,
      expiresAt: new Date(Date.now() - 5_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const r1 = await svc.reconcileConfirmedMatches(50, new Date());
    assert.equal(r1.recovered, 1);
    assert.equal(r1.expired, 1);
    assert.equal(sessions.size, 1);
    assert.equal(outboxEvents.length, 1);
    assert.equal(quickMatches.get(strandedId).status, 'active');
    assert.ok(quickMatches.get(strandedId).gameSessionId);
    assert.equal(quickMatches.get(expiredId).status, 'expired');

    // Rerun is strictly idempotent
    const r2 = await svc.reconcileConfirmedMatches(50, new Date());
    assert.equal(r2.recovered, 0);
    assert.equal(sessions.size, 1);

    delete process.env.PLAY_QUICK_MATCH_ENABLED;
  });
});
