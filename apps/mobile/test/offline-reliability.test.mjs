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
const { NetworkStateManager } = await loadTsModule('src/lib/network-state.ts').load();
const {
  OfflineOutboxManager,
  classifySendError,
  computeBackoffMs,
} = await loadTsModule('src/lib/offline-outbox.ts', {
  './persistent-storage': persistentMod.url,
}).load();

test('NetworkStateManager distinguishes offline, limited, reconnecting, and online without auth headers', async () => {
  const seenHeaders = [];
  let mode = '503';
  const fetchFn = async (_url, init) => {
    seenHeaders.push(init?.headers || {});
    if (mode === 'throw') throw new Error('network down');
    if (mode === '503') return { ok: false, status: 503 };
    return { ok: true, status: 200 };
  };

  const mgr = new NetworkStateManager({
    healthUrl: 'https://api.saymyname.in/api/v1/health',
    fetchFn,
    debounceMs: 0,
  });

  const events = [];
  mgr.subscribe((snap) => events.push(snap.status));

  assert.equal(await mgr.probeApiReachability(), 'limited');
  assert.equal(seenHeaders[0].Authorization, undefined);

  mode = 'throw';
  assert.equal(await mgr.probeApiReachability(), 'offline');

  mode = 'ok';
  mgr.reportTransportConnected(true);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(mgr.getSnapshot().status, 'online');
  assert.ok(events.includes('limited'));
  assert.ok(events.includes('offline'));
  assert.ok(events.includes('online'));
  mgr.dispose();
});

test('classifySendError retries transient failures and rejects permanent 4xx errors', () => {
  assert.equal(classifySendError(new Error('timeout')).retryable, true);
  assert.equal(classifySendError({ status: 503 }).retryable, true);
  assert.equal(classifySendError({ status: 408 }).retryable, true);
  const rl = classifySendError({ status: 429, retryAfterSeconds: 5 });
  assert.equal(rl.retryable, true);
  assert.equal(rl.retryAfterMs, 5000);

  assert.equal(classifySendError({ status: 400 }).retryable, false);
  assert.equal(classifySendError({ status: 401 }).retryable, false);
  assert.equal(classifySendError({ status: 403 }).retryable, false);
  assert.equal(classifySendError({ status: 404 }).retryable, false);
  assert.equal(classifySendError({ status: 409 }).retryable, false);
});

test('computeBackoffMs applies jitter and respects cap & Retry-After minimum', () => {
  const low = computeBackoffMs(1, () => 0);
  const high = computeBackoffMs(1, () => 1);
  assert.ok(low < high);
  assert.equal(computeBackoffMs(20, () => 1), 60_000);
  assert.equal(computeBackoffMs(0, () => 0, 10_000), 10_000);
});

test('OfflineOutboxManager enforces strict account isolation, drafts, cursors, and logout cleanup', async () => {
  let now = 1000;
  const outbox = new OfflineOutboxManager({ nowFn: () => now, randomFn: () => 0.5 });

  outbox.setActiveAccount('acct-a');
  outbox.saveDraft('acct-a', 'conv-1', 'hello from A');
  outbox.setLastSyncedSeq('acct-a', 'conv-1', 12);
  outbox.setLastSyncedSeq('acct-a', 'conv-1', 5); // must never regress
  assert.equal(outbox.getLastSyncedSeq('acct-a', 'conv-1'), 12);
  assert.equal(outbox.getDraft('acct-b', 'conv-1'), '');

  outbox.enqueueMessage({
    accountId: 'acct-a',
    conversationId: 'conv-1',
    clientAssignedUuid: '11111111-1111-4111-8111-111111111111',
    bodyText: 'first',
  });
  // Idempotent re-enqueue returns existing operation
  const dup = outbox.enqueueMessage({
    accountId: 'acct-a',
    conversationId: 'conv-1',
    clientAssignedUuid: '11111111-1111-4111-8111-111111111111',
    bodyText: 'first',
  });
  assert.equal(dup.operationId, '11111111-1111-4111-8111-111111111111');
  assert.throws(() =>
    outbox.enqueueMessage({
      accountId: 'acct-b',
      conversationId: 'conv-1',
      clientAssignedUuid: '11111111-1111-4111-8111-111111111111',
      bodyText: 'hijack',
    }),
  );

  // Account B cannot flush Account A's queue
  assert.equal(outbox.getPendingForConversation('acct-b', 'conv-1').length, 0);
  const wrongAcct = await outbox.flushConversation('acct-b', 'conv-1', async () => {
    throw new Error('must not run');
  });
  assert.equal(wrongAcct.sent, 0);

  // Clear Account A on sign-out removes drafts, cursors, and pending ops
  outbox.clearAccount('acct-a');
  assert.equal(outbox.getDraft('acct-a', 'conv-1'), '');
  assert.equal(outbox.getLastSyncedSeq('acct-a', 'conv-1'), 0);
  assert.equal(outbox.getPendingForConversation('acct-a', 'conv-1').length, 0);
});

test('OfflineOutboxManager preserves FIFO ordering and stops on permanent failure', async () => {
  let now = 1000;
  const outbox = new OfflineOutboxManager({ nowFn: () => now, randomFn: () => 0.5 });
  outbox.setActiveAccount('acct-1');

  outbox.enqueueMessage({
    accountId: 'acct-1',
    conversationId: 'conv-1',
    clientAssignedUuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    bodyText: 'msg-1',
  });
  now += 10;
  outbox.enqueueMessage({
    accountId: 'acct-1',
    conversationId: 'conv-1',
    clientAssignedUuid: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    bodyText: 'msg-2',
  });

  const attempted = [];
  const res1 = await outbox.flushConversation('acct-1', 'conv-1', async (op) => {
    attempted.push(op.bodyText);
    if (op.bodyText === 'msg-1') throw new Error('offline');
  });
  assert.deepEqual(attempted, ['msg-1']); // msg-2 must NOT overtake deferred msg-1
  assert.equal(res1.deferred, 1);

  // Advance clock past backoff; permanent 403 marks msg-1 failed and allows msg-2 to proceed
  now += 120_000;
  const res2 = await outbox.flushConversation('acct-1', 'conv-1', async (op) => {
    if (op.bodyText === 'msg-1') throw { status: 403 };
  });
  assert.equal(res2.failed, 1);
  assert.equal(res2.sent, 1);

  // Manual requeue preserves original clientAssignedUuid
  assert.equal(outbox.requeueFailed('acct-1', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), true);
  const sentOnRetry = [];
  const res3 = await outbox.flushConversation('acct-1', 'conv-1', async (op) => {
    sentOnRetry.push(op.clientAssignedUuid);
  });
  assert.equal(res3.sent, 1);
  assert.deepEqual(sentOnRetry, ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa']);
});
