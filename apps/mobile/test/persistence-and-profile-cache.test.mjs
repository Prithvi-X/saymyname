import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

function loadTsModule(relPath, mocks = {}) {
  const fullPath = resolve(import.meta.dirname, '..', relPath);
  const source = readFileSync(fullPath, 'utf8');
  let transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  for (const [spec, url] of Object.entries(mocks)) {
    transpiled = transpiled.replaceAll(`'${spec}'`, `'${url}'`).replaceAll(`"${spec}"`, `"${url}"`);
  }
  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled, 'utf8').toString('base64')}`;
  return { url: dataUrl, load: () => import(dataUrl) };
}

const persistentMod = loadTsModule('src/lib/persistent-storage.ts');
const { MemoryStorageAdapter } = await persistentMod.load();

const outboxMod = loadTsModule('src/lib/offline-outbox.ts', {
  './persistent-storage': persistentMod.url,
});
const { OfflineOutboxManager } = await outboxMod.load();

const profileCacheMod = loadTsModule('src/lib/profile-cache.ts', {
  './persistent-storage': persistentMod.url,
});
const { PersistentProfileCache } = await profileCacheMod.load();

test('OfflineOutboxManager persists and recovers pending messages, drafts, and cursors across process death', async () => {
  const sharedDisk = new MemoryStorageAdapter();
  const mgr1 = new OfflineOutboxManager({ storage: sharedDisk, nowFn: () => 1000, randomFn: () => 0.5 });
  mgr1.setActiveAccount('acct-1');
  mgr1.saveDraft('acct-1', 'conv-1', 'persisted draft');
  mgr1.setLastSyncedSeq('acct-1', 'conv-1', 42);
  mgr1.enqueueMessage({
    accountId: 'acct-1',
    conversationId: 'conv-1',
    clientAssignedUuid: '11111111-1111-4111-8111-111111111111',
    bodyText: 'survives restart',
  });
  await mgr1.persistAccount('acct-1');

  // Simulate full Android process restart with fresh manager instance reading same disk
  const mgr2 = new OfflineOutboxManager({ storage: sharedDisk, nowFn: () => 2000, randomFn: () => 0.5 });
  mgr2.setActiveAccount('acct-1');
  await mgr2.hydrateAccount('acct-1');

  assert.equal(mgr2.getDraft('acct-1', 'conv-1'), 'persisted draft');
  assert.equal(mgr2.getLastSyncedSeq('acct-1', 'conv-1'), 42);
  const pending = mgr2.getPendingForConversation('acct-1', 'conv-1');
  assert.equal(pending.length, 1);
  assert.equal(pending[0].bodyText, 'survives restart');
  assert.equal(pending[0].state, 'queued');

  // Account B sees nothing
  assert.equal(mgr2.getDraft('acct-2', 'conv-1'), '');
  assert.equal(mgr2.getPendingForConversation('acct-2', 'conv-1').length, 0);
});

test('PersistentProfileCache isolates accounts, strips unapproved fields, tracks staleness, and bounds size', async () => {
  let now = 1000;
  const sharedDisk = new MemoryStorageAdapter();
  const cache1 = new PersistentProfileCache({
    storage: sharedDisk,
    ttlMs: 10_000,
    maxPerAccount: 2,
    nowFn: () => now,
  });

  await cache1.put('acct-a', {
    profileId: 'p-1',
    displayName: 'Ananya',
    age: 21,
    email: 'secret@example.com',
    verificationUrl: 'https://private.example.com/id.pdf',
    interests: ['ML', 'Chess'],
    photos: [
      { id: '1', url: 'https://cdn.saymyname.in/1.jpg' },
      { id: '2', url: 'http://insecure.example.com/2.jpg' },
    ],
  });

  // Simulate restart
  const cache2 = new PersistentProfileCache({
    storage: sharedDisk,
    ttlMs: 10_000,
    maxPerAccount: 2,
    nowFn: () => now,
  });
  await cache2.hydrateAccount('acct-a');

  const hit = cache2.get('acct-a', 'p-1');
  assert.ok(hit);
  assert.equal(hit.isStale, false);
  assert.equal(hit.profile.displayName, 'Ananya');
  assert.equal(hit.profile.email, undefined);
  assert.equal(hit.profile.verificationUrl, undefined);
  assert.equal(hit.profile.photos.length, 1);
  assert.equal(cache2.get('acct-b', 'p-1'), null);

  now += 20_000;
  assert.equal(cache2.get('acct-a', 'p-1').isStale, true);

  // Eviction keeps only 2 newest entries
  await cache2.put('acct-a', { profileId: 'p-2', displayName: 'B', interests: [], photos: [] });
  now += 1;
  await cache2.put('acct-a', { profileId: 'p-3', displayName: 'C', interests: [], photos: [] });
  assert.equal(cache2.get('acct-a', 'p-1'), null);
  assert.ok(cache2.get('acct-a', 'p-2'));
  assert.ok(cache2.get('acct-a', 'p-3'));

  await cache2.clearAccount('acct-a');
  assert.equal(cache2.get('acct-a', 'p-3'), null);
});

test('OfflineOutboxManager recovers interrupted sending ops, drops accepted ops, and survives corrupt snapshots', async () => {
  const sharedDisk = new MemoryStorageAdapter();
  await sharedDisk.setItem(
    'smn:outbox:acct-r',
    JSON.stringify({
      v: 1,
      operations: [
        {
          operationId: 'op-sending',
          accountId: 'acct-r',
          conversationId: 'conv-1',
          clientAssignedUuid: 'op-sending',
          bodyText: 'interrupted',
          state: 'sending',
          retryCount: 2,
          nextRetryAt: 0,
          createdAt: 100,
          lastError: null,
        },
      ],
      drafts: { 'conv-1': 'saved' },
      syncCursors: { 'conv-1': 7 },
    }),
  );

  const mgr = new OfflineOutboxManager({ storage: sharedDisk, nowFn: () => 500, randomFn: () => 0.5 });
  mgr.setActiveAccount('acct-r');
  await mgr.hydrateAccount('acct-r');
  const pending = mgr.getPendingForConversation('acct-r', 'conv-1');
  assert.equal(pending.length, 1);
  assert.equal(pending[0].state, 'queued');
  assert.equal(pending[0].retryCount, 2);

  // Flush marks accepted and removes from persisted snapshot so it never reappears after restart
  const res = await mgr.flushConversation('acct-r', 'conv-1', async () => undefined);
  assert.equal(res.sent, 1);
  await mgr.persistAccount('acct-r');

  const mgrAfter = new OfflineOutboxManager({ storage: sharedDisk, nowFn: () => 600, randomFn: () => 0.5 });
  mgrAfter.setActiveAccount('acct-r');
  await mgrAfter.hydrateAccount('acct-r');
  assert.equal(mgrAfter.getPendingForConversation('acct-r', 'conv-1').length, 0);

  // Truncated/corrupt JSON and unknown schema version never throw
  await sharedDisk.setItem('smn:outbox:acct-bad', '{truncated');
  await sharedDisk.setItem('smn:outbox:acct-v99', JSON.stringify({ v: 99, operations: [] }));
  await mgrAfter.hydrateAccount('acct-bad');
  await mgrAfter.hydrateAccount('acct-v99');
  assert.equal(mgrAfter.getPendingForConversation('acct-bad', 'conv-1').length, 0);
  assert.equal(mgrAfter.getPendingForConversation('acct-v99', 'conv-1').length, 0);
});
