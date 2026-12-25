import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

function loadTsModule(relPath) {
  const fullPath = resolve(import.meta.dirname, '..', relPath);
  const source = readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled, 'utf8').toString('base64')}`;
  return import(dataUrl);
}

const {
  resolveNotificationTarget,
  setActiveConversationId,
  shouldSuppressForegroundNotification,
  markNotificationResponseHandled,
  resetNotificationRoutingStateForTests,
} = await loadTsModule('src/lib/notification-routing.ts');

const VALID_CONV_ID = '123e4567-e89b-42d3-a456-426614174000';
const VALID_MATCH_ID = '223e4567-e89b-42d3-a456-426614174000';
const VALID_REL_ID = '323e4567-e89b-42d3-a456-426614174000';

test('resolveNotificationTarget allowlists valid UUID conversation routes and sanitizes params', () => {
  const target = resolveNotificationTarget({
    conversationId: VALID_CONV_ID,
    matchId: VALID_MATCH_ID,
    profileId: 'not-a-uuid',
    peerName: 'A'.repeat(120),
    peerPhoto: 'https://cdn.saymyname.in/avatar.jpg',
  });
  assert.equal(target.pathname, '/(tabs)/chats/[conversationId]');
  assert.equal(target.params.conversationId, VALID_CONV_ID);
  assert.equal(target.params.matchId, VALID_MATCH_ID);
  assert.equal(target.params.profileId, undefined);
  assert.equal(target.params.peerName.length, 80);
  assert.equal(target.params.peerPhoto, 'https://cdn.saymyname.in/avatar.jpg');
});

test('resolveNotificationTarget rejects malformed IDs and unsafe URL schemes', () => {
  assert.equal(resolveNotificationTarget({ conversationId: '../../admin' }), null);
  assert.equal(resolveNotificationTarget({ relationshipId: 'invalid-id' }), null);

  const unsafePhoto = resolveNotificationTarget({
    conversationId: VALID_CONV_ID,
    peerPhoto: 'javascript:alert(1)',
  });
  assert.equal(unsafePhoto.params.peerPhoto, undefined);

  const httpPhoto = resolveNotificationTarget({
    conversationId: VALID_CONV_ID,
    peerPhoto: 'http://insecure.example.com/p.jpg',
  });
  assert.equal(httpPhoto.params.peerPhoto, undefined);
});

test('resolveNotificationTarget handles relationshipId and notification type fallbacks', () => {
  assert.deepEqual(resolveNotificationTarget({ relationshipId: VALID_REL_ID }), {
    pathname: '/together/[relationshipId]',
    params: { relationshipId: VALID_REL_ID },
  });
  assert.deepEqual(resolveNotificationTarget({ type: 'new_like' }), {
    pathname: '/(tabs)/likes',
  });
  assert.deepEqual(resolveNotificationTarget({ type: 'new_message' }), {
    pathname: '/(tabs)/chats',
  });
  assert.deepEqual(resolveNotificationTarget({ type: 'call_invite' }), {
    pathname: '/(tabs)/chats',
  });
  assert.equal(resolveNotificationTarget({ type: 'unknown_event' }), null);
  assert.equal(resolveNotificationTarget(null), null);
});

test('foreground suppression only hides banners for the currently open conversation', () => {
  resetNotificationRoutingStateForTests();
  setActiveConversationId(VALID_CONV_ID);
  assert.equal(shouldSuppressForegroundNotification({ conversationId: VALID_CONV_ID }), true);
  assert.equal(shouldSuppressForegroundNotification({ conversationId: VALID_MATCH_ID }), false);
  assert.equal(shouldSuppressForegroundNotification({ type: 'new_like' }), false);

  setActiveConversationId(null);
  assert.equal(shouldSuppressForegroundNotification({ conversationId: VALID_CONV_ID }), false);
});

test('markNotificationResponseHandled deduplicates cold-start notification taps', () => {
  resetNotificationRoutingStateForTests();
  assert.equal(markNotificationResponseHandled('resp-1'), true);
  assert.equal(markNotificationResponseHandled('resp-1'), false);
  assert.equal(markNotificationResponseHandled('resp-2'), true);
});
