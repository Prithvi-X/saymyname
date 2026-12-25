import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import { GamesService } from '../src/modules/games/games.service';

const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';
const OUTSIDER = '33333333-3333-4333-8333-333333333333';
const CONV_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function createGamesHarness() {
  const catalog = new Map<string, any>();
  const invitations = new Map<string, any>();
  const sessions = new Map<string, any>();
  const members: any[] = [];
  const moves: any[] = [];
  const events: any[] = [];

  const prisma: any = {
    $transaction: async (fn: any) => fn(prisma),
    gameCatalog: {
      findUnique: async ({ where }: any) => catalog.get(where.gameKey) || null,
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), ...data };
        catalog.set(data.gameKey, row);
        return row;
      },
    },
    gameInvitation: {
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        invitations.set(row.id, row);
        return row;
      },
      findUnique: async ({ where }: any) => invitations.get(where.id) || null,
      update: async ({ where, data }: any) => {
        const row = invitations.get(where.id);
        Object.assign(row, data);
        return row;
      },
      findMany: async () => Array.from(invitations.values()),
    },
    gameSession: {
      create: async ({ data }: any) => {
        const { members: nested, ...rest } = data;
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...rest };
        sessions.set(row.id, row);
        for (const m of nested?.create || []) {
          members.push({ sessionId: row.id, joinedAt: new Date(), ...m });
        }
        return { ...row, members: members.filter((m) => m.sessionId === row.id) };
      },
      findUnique: async ({ where }: any) => {
        const row = sessions.get(where.id);
        if (!row) return null;
        return { ...row, members: members.filter((m) => m.sessionId === row.id) };
      },
      update: async ({ where, data }: any) => {
        const row = sessions.get(where.id);
        Object.assign(row, data);
        return { ...row, members: members.filter((m) => m.sessionId === row.id) };
      },
    },
    gameSessionMember: {
      findMany: async ({ where }: any) =>
        members
          .filter((m) => m.accountId === where.accountId)
          .map((m) => ({
            ...m,
            session: {
              ...sessions.get(m.sessionId),
              members: members.filter((x) => x.sessionId === m.sessionId),
            },
          })),
    },
    gameMove: {
      findUnique: async ({ where }: any) => {
        const k = where.gameSessionId_clientMoveId;
        return (
          moves.find((m) => m.gameSessionId === k.gameSessionId && m.clientMoveId === k.clientMoveId) ||
          null
        );
      },
      findMany: async ({ where }: any) =>
        moves
          .filter(
            (m) => m.gameSessionId === where.gameSessionId && m.sequence > (where.sequence?.gt ?? -1),
          )
          .sort((a, b) => a.sequence - b.sequence),
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), ...data };
        moves.push(row);
        return row;
      },
    },
  };

  const matchAuth: any = {
    assertAuthorizedForConversation: async (accountId: string) => ({
      partnerAccountId: accountId === P1 ? P2 : P1,
    }),
  };

  const realtimeBus: any = {
    publishConversationEvent: (_c: string, event: string, payload: any) => {
      events.push({ event, payload });
    },
  };

  return {
    service: new GamesService(prisma, matchAuth, realtimeBus),
    events,
    moves,
  };
}

describe('GamesService (Phase 2-3 authoritative Tic Tac Toe lifecycle)', () => {
  it('completes invite -> accept -> idempotent move -> win -> resync -> rematch', async () => {
    const { service, moves, events } = createGamesHarness();

    const invite = await service.createInvitation(P1, {
      gameType: 'tic_tac_toe',
      conversationId: CONV_ID,
    });
    assert.equal(invite.status, 'pending');

    // Sender cannot self-accept; outsider cannot respond
    await assert.rejects(() =>
      service.respondToInvitation(P1, invite.id, { action: 'accept' }),
    );
    await assert.rejects(() =>
      service.respondToInvitation(OUTSIDER, invite.id, { action: 'accept' }),
    );

    const accepted = await service.respondToInvitation(P2, invite.id, { action: 'accept' });
    assert.equal(accepted.invitation.status, 'accepted');
    const sessionId = accepted.session.id;

    // Outsider cannot read snapshot or move
    await assert.rejects(() => service.getSessionSnapshot(OUTSIDER, sessionId));
    await assert.rejects(() =>
      service.submitMove(OUTSIDER, sessionId, {
        clientMoveId: 'bad-move',
        expectedStateVersion: 0,
        move: { index: 0 },
      }),
    );

    // Move 1 by P1
    const m1 = await service.submitMove(P1, sessionId, {
      clientMoveId: 'mv-1',
      expectedStateVersion: 0,
      move: { index: 0 },
    });
    assert.equal(m1.duplicate, false);
    assert.equal(m1.session.stateVersion, 1);

    // Duplicate retry with same clientMoveId is idempotent (no second row)
    const m1Dup = await service.submitMove(P1, sessionId, {
      clientMoveId: 'mv-1',
      expectedStateVersion: 0,
      move: { index: 0 },
    });
    assert.equal(m1Dup.duplicate, true);
    assert.equal(moves.length, 1);

    // Stale expectedStateVersion rejected
    await assert.rejects(() =>
      service.submitMove(P2, sessionId, {
        clientMoveId: 'mv-stale',
        expectedStateVersion: 0,
        move: { index: 3 },
      }),
    );

    // Finish game (P1 wins top row 0,1,2)
    await service.submitMove(P2, sessionId, { clientMoveId: 'mv-2', expectedStateVersion: 1, move: { index: 3 } });
    await service.submitMove(P1, sessionId, { clientMoveId: 'mv-3', expectedStateVersion: 2, move: { index: 1 } });
    await service.submitMove(P2, sessionId, { clientMoveId: 'mv-4', expectedStateVersion: 3, move: { index: 4 } });
    const win = await service.submitMove(P1, sessionId, { clientMoveId: 'mv-5', expectedStateVersion: 4, move: { index: 2 } });

    assert.equal(win.session.sessionStatus, 'completed');
    assert.equal(win.session.result, 'won');
    assert.equal(win.session.winnerAccountId, P1);

    // Missed-move resync after sequence 2 returns sequences 3,4,5
    const resync = await service.getSessionSnapshot(P2, sessionId, 2);
    assert.deepEqual(resync.missedMoves.map((m: any) => m.sequence), [3, 4, 5]);

    // Rematch creates a fresh pending invitation linked to origin conversation
    const rematch = await service.requestRematch(P2, sessionId);
    assert.equal(rematch.status, 'pending');
    assert.equal(rematch.conversationId, CONV_ID);
    assert.ok(events.some((e) => e.event === 'game.session.completed'));
  });

  it('respects decline and leave/forfeit semantics', async () => {
    const { service } = createGamesHarness();
    const inv1 = await service.createInvitation(P1, { gameType: 'tic_tac_toe', conversationId: CONV_ID });
    const declined = await service.respondToInvitation(P2, inv1.id, { action: 'decline' });
    assert.equal(declined.invitation.status, 'declined');

    const inv2 = await service.createInvitation(P1, { gameType: 'tic_tac_toe', conversationId: CONV_ID });
    const acc = await service.respondToInvitation(P2, inv2.id, { action: 'accept' });
    const left = await service.leaveSession(P1, acc.session.id);
    assert.equal(left.session.sessionStatus, 'completed');
    assert.equal(left.session.result, 'forfeited');
    assert.equal(left.session.winnerAccountId, P2);
  });
});
