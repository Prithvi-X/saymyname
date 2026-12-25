import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { MatchmakingService } from '../src/modules/games/matchmaking.service';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';

describe('MatchmakingService (Phase 6 feature-flagged Quick Match)', () => {
  it('fails closed with 503 when PLAY_QUICK_MATCH_ENABLED is not true', async () => {
    delete process.env.PLAY_QUICK_MATCH_ENABLED;
    const svc = new MatchmakingService({} as any);
    await assert.rejects(() => svc.joinQueue(A, 'tic_tac_toe'), {
      name: 'ServiceUnavailableException',
    });
  });

  it('pairs two consenting players, enforces mutual confirmation, and skips blocked pairs', async () => {
    process.env.PLAY_QUICK_MATCH_ENABLED = 'true';
    const mockPrisma: any = {
      userBlock: {
        findFirst: async ({ where }: any) => {
          const orList = where?.OR || [];
          const hit = orList.some(
            (clause: any) =>
              (clause.blockerId === A && clause.blockedId === B) ||
              (clause.blockerId === B && clause.blockedId === A),
          );
          return hit ? { id: 'blk-1' } : null;
        },
      },
    };
    const svc = new MatchmakingService(mockPrisma);

    const qA = await svc.joinQueue(A, 'connect_four');
    assert.equal(qA.state, 'queued');

    // Duplicate join is idempotent
    const qADup = await svc.joinQueue(A, 'connect_four');
    assert.equal(qADup.state, 'queued');

    // Blocked player B cannot pair with A
    const qB = await svc.joinQueue(B, 'connect_four');
    assert.equal(qB.state, 'queued');

    // Eligible unblocked player C pairs with A
    const qC = await svc.joinQueue(C, 'connect_four');
    assert.equal(qC.state, 'awaiting_confirmation');
    assert.ok(qC.matchId);

    // One-sided confirmation waits; second confirmation completes
    const c1 = await svc.confirmMatch(A, qC.matchId!);
    assert.equal(c1.state, 'awaiting_confirmation');
    assert.equal(c1.confirmedByMe, true);
    assert.equal(c1.opponentConfirmed, false);

    // Duplicate confirm from A does not self-confirm both sides
    const c1Dup = await svc.confirmMatch(A, qC.matchId!);
    assert.equal(c1Dup.state, 'awaiting_confirmation');

    const c2 = await svc.confirmMatch(C, qC.matchId!);
    assert.equal(c2.state, 'confirmed');

    // Clean cancellation
    await svc.leaveQueue(B);
    assert.equal((await svc.getStatus(B)).state, 'idle');
    delete process.env.PLAY_QUICK_MATCH_ENABLED;
  });
});
