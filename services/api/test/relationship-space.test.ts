import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as crypto from 'crypto';
import { ForbiddenException, BadRequestException } from '@nestjs/common';
import { RelationshipSpaceService } from '../src/modules/together/relationship-space.service';

function makeInMemorySpacePrisma() {
  const spaces = new Map<string, any>();
  const countdowns = new Map<string, any>();
  const prompts = new Map<string, any>();
  const memories: any[] = [];
  const bucketItems: any[] = [];
  const notes: any[] = [];

  const prisma: any = {
    relationshipSpace: {
      findUnique: async ({ where }: any) => spaces.get(where.id) ?? null,
    },
    relationshipCountdown: {
      findUnique: async ({ where }: any) => countdowns.get(where.relationshipId) ?? null,
      upsert: async ({ where, create, update }: any) => {
        const cur = countdowns.get(where.relationshipId);
        const next = cur ? { ...cur, ...update } : { ...create };
        countdowns.set(where.relationshipId, next);
        return next;
      },
    },
    dailyPromptResponse: {
      findMany: async ({ where }: any) =>
        Array.from(prompts.values()).filter(
          (r) => r.relationshipId === where.relationshipId && r.utcDayKey === where.utcDayKey,
        ),
      findUnique: async ({ where }: any) => {
        const k = where.relationshipId_utcDayKey_userId;
        return prompts.get(`${k.relationshipId}:${k.utcDayKey}:${k.userId}`) ?? null;
      },
      upsert: async ({ where, create, update }: any) => {
        const k = where.relationshipId_utcDayKey_userId;
        const key = `${k.relationshipId}:${k.utcDayKey}:${k.userId}`;
        const cur = prompts.get(key);
        const next = cur ? { ...cur, ...update } : { id: crypto.randomUUID(), ...create };
        prompts.set(key, next);
        return next;
      },
    },
    relationshipMemory: {
      findMany: async ({ where }: any) =>
        memories.filter((m) => m.relationshipId === where.relationshipId && !m.deletedAt),
      findUnique: async ({ where }: any) => memories.find((m) => m.id === where.id) ?? null,
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), deletedAt: null, ...data };
        memories.push(row);
        return row;
      },
      update: async ({ where, data }: any) => {
        const row = memories.find((m) => m.id === where.id);
        Object.assign(row, data);
        return row;
      },
    },
    relationshipBucketItem: {
      findMany: async ({ where }: any) =>
        bucketItems.filter((b) => b.relationshipId === where.relationshipId),
      findUnique: async ({ where }: any) => bucketItems.find((b) => b.id === where.id) ?? null,
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        bucketItems.push(row);
        return row;
      },
      update: async ({ where, data }: any) => {
        const row = bucketItems.find((b) => b.id === where.id);
        Object.assign(row, data);
        return row;
      },
      delete: async ({ where }: any) => {
        const idx = bucketItems.findIndex((b) => b.id === where.id);
        if (idx >= 0) bucketItems.splice(idx, 1);
      },
    },
    scheduledNote: {
      findMany: async ({ where }: any) =>
        notes.filter((n) => n.relationshipId === where.relationshipId),
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), openedAt: null, ...data };
        notes.push(row);
        return row;
      },
    },
  };

  return { prisma, spaces };
}

describe('Phase 8 Together Relationship Mode Companion Space', () => {
  it('enforces BOLA protection (403 for non-members and disbanded spaces)', async () => {
    const db = makeInMemorySpacePrisma();
    db.spaces.set('rel-1', {
      id: 'rel-1',
      status: 'active',
      activatedAt: new Date(),
      match: { status: 'active', userLowId: 'alice', userHighId: 'bob' },
    });
    const svc = new RelationshipSpaceService(db.prisma);

    await assert.rejects(
      () => svc.getSpaceOverview('rel-1', 'stranger'),
      (err: unknown) => err instanceof ForbiddenException,
    );

    // Unilateral exit immediately revokes access
    db.spaces.get('rel-1').status = 'ended';
    await assert.rejects(
      () => svc.getSpaceOverview('rel-1', 'alice'),
      (err: unknown) => err instanceof ForbiddenException,
    );
  });

  it('locks Daily Prompt partner answer until both partners submit', async () => {
    const db = makeInMemorySpacePrisma();
    db.spaces.set('rel-1', {
      id: 'rel-1',
      status: 'active',
      activatedAt: new Date(),
      match: { status: 'active', userLowId: 'alice', userHighId: 'bob' },
    });
    const svc = new RelationshipSpaceService(db.prisma);
    const now = new Date('2026-12-22T10:00:00Z');

    // Alice answers first — partnerAnswer is null & unlocked is false
    const aliceSubmit = await svc.submitDailyPrompt('rel-1', 'alice', 'Filter coffee!', now);
    assert.equal(aliceSubmit.unlocked, false);
    assert.equal(aliceSubmit.partnerAnswer, null);

    // Bob checks overview before answering — Alice's answer MUST remain hidden
    const bobView = await svc.getSpaceOverview('rel-1', 'bob', now);
    assert.equal(bobView.dailyPrompt.partnerAnswered, true);
    assert.equal(bobView.dailyPrompt.partnerAnswer, null);
    assert.equal(bobView.dailyPrompt.unlocked, false);

    // Bob submits — both answers unlock simultaneously
    const bobSubmit = await svc.submitDailyPrompt('rel-1', 'bob', 'Chai always!', now);
    assert.equal(bobSubmit.unlocked, true);
    assert.equal(bobSubmit.partnerAnswer, 'Filter coffee!');
  });

  it('strictly omits ScheduledNote body for recipient before unlockAt', async () => {
    const db = makeInMemorySpacePrisma();
    db.spaces.set('rel-1', {
      id: 'rel-1',
      status: 'active',
      activatedAt: new Date(),
      match: { status: 'active', userLowId: 'alice', userHighId: 'bob' },
    });
    const svc = new RelationshipSpaceService(db.prisma);
    const now = new Date('2026-12-22T10:00:00Z');
    const future = new Date('2026-12-25T00:00:00Z');

    // Rejects past unlockAt
    await assert.rejects(
      () =>
        svc.createScheduledNote(
          'rel-1',
          'alice',
          { title: 'Too early', body: 'hi', unlockAt: '2026-12-20T00:00:00Z' },
          now,
        ),
      (err: unknown) => err instanceof BadRequestException,
    );

    await svc.createScheduledNote(
      'rel-1',
      'alice',
      { title: 'Open on Dec 25', body: 'Secret warm letter', unlockAt: future.toISOString() },
      now,
    );

    // Recipient before unlockAt sees null body
    const bobBefore = await svc.listScheduledNotes('rel-1', 'bob', now);
    assert.equal(bobBefore[0].isUnlocked, false);
    assert.equal(bobBefore[0].body, null);

    // Author can see their own note
    const aliceBefore = await svc.listScheduledNotes('rel-1', 'alice', now);
    assert.equal(aliceBefore[0].body, 'Secret warm letter');

    // Recipient on/after unlockAt reads body
    const bobAfter = await svc.listScheduledNotes('rel-1', 'bob', future);
    assert.equal(bobAfter[0].isUnlocked, true);
    assert.equal(bobAfter[0].body, 'Secret warm letter');
  });

  it('enforces author-only delete on memories and supports countdown & bucket list', async () => {
    const db = makeInMemorySpacePrisma();
    db.spaces.set('rel-1', {
      id: 'rel-1',
      status: 'active',
      activatedAt: new Date(),
      match: { status: 'active', userLowId: 'alice', userHighId: 'bob' },
    });
    const svc = new RelationshipSpaceService(db.prisma);

    const mem = await svc.addMemory('rel-1', 'alice', {
      title: 'First audio call',
      memoryDate: '2026-12-20',
    });
    await assert.rejects(
      () => svc.deleteMemory('rel-1', mem.id, 'bob'),
      (err: unknown) => err instanceof ForbiddenException,
    );
    await svc.deleteMemory('rel-1', mem.id, 'alice');

    await svc.upsertCountdown('rel-1', 'alice', {
      title: 'Meeting in Chennai for Paradox',
      targetDate: '2027-05-15T00:00:00Z',
    });
    const item = await svc.addBucketItem('rel-1', 'bob', 'Watch a movie on call');
    const toggled = await svc.toggleBucketItem('rel-1', item.id, 'alice');
    assert.equal(toggled.isCompleted, true);
  });
});
