import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { MAX_TEXT_MESSAGE_LENGTH, VOICE_NOTE_MAX_DURATION_SEC } from '@saymyname/validation';
import {
  buildChatHrefForMatch,
  filterMatchesByQuery,
  getUnmatchDialogContent,
  removeMatchById,
  selectActiveMatch,
} from '../lib/matches-state.ts';
import {
  applyMessageToConversationsList,
  extractSafeUrlsAndSegments,
  filterConversationsByQuery,
  formatVoiceDuration,
  markMessagesDeliveredUpTo,
  mergeChronologicalMessages,
  selectSupportedAudioRecordingMime,
  sortConversationsDeterministically,
} from '../lib/chats-state.ts';
import {
  deriveCallPhaseFromSession,
  formatCallDuration,
  getCallingNoticeText,
  mapCallTerminalPhase,
} from '../lib/calling-state.ts';

const require = createRequire(import.meta.url);

function loadTsxModule<T = Record<string, unknown>>(relPathFromWeb: string): T {
  const fullPath = path.resolve(process.cwd(), relPathFromWeb);
  const loadedModules = new Map<string, Record<string, unknown>>();

  function compileAndLoad(filePath: string): Record<string, unknown> {
    if (loadedModules.has(filePath)) {
      return loadedModules.get(filePath)!;
    }

    const source = fs.readFileSync(filePath, 'utf8');
    const transpiled = ts.transpileModule(source, {
      fileName: filePath,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.React,
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2022,
      },
    });

    const mod = { exports: {} as Record<string, unknown> };
    loadedModules.set(filePath, mod.exports);

    const localRequire = (specifier: string) => {
      if (specifier.startsWith('.')) {
        const base = path.resolve(path.dirname(filePath), specifier);
        const candidates = [
          `${base}.ts`,
          `${base}.tsx`,
          path.join(base, 'index.ts'),
          path.join(base, 'index.tsx'),
          base,
        ];
        for (const candidate of candidates) {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            return compileAndLoad(candidate);
          }
        }
      }
      return require(specifier);
    };

    const fn = new Function('require', 'module', 'exports', transpiled.outputText);
    fn(localRequire, mod, mod.exports);
    loadedModules.set(filePath, mod.exports);
    return mod.exports;
  }

  return compileAndLoad(fullPath) as T;
}

const { AudioCallOverlay } = loadTsxModule<{
  AudioCallOverlay: React.FC<Record<string, unknown>>;
}>('components/AudioCallOverlay.tsx');

const { VoiceNotePlayer } = loadTsxModule<{
  VoiceNotePlayer: React.FC<Record<string, unknown>>;
}>('components/VoiceNotePlayer.tsx');

const { ThreadHeader } = loadTsxModule<{
  ThreadHeader: React.FC<Record<string, unknown>>;
}>('components/chats/ThreadHeader.tsx');

const { VoiceRecorderPanel } = loadTsxModule<{
  VoiceRecorderPanel: React.FC<Record<string, unknown>>;
}>('components/chats/VoiceRecorderPanel.tsx');

test('Matches helpers preserve active selection, search filtering, unmatch copy, and chat deep links', () => {
  const sampleMatches = [
    {
      id: 'm-1',
      conversationId: 'c-1',
      matchedAtIso: '2026-11-28T10:00:00.000Z',
      candidate: {
        profileId: 'p-1',
        displayName: 'Ananya Rao',
        age: 22,
        ageVisible: true,
        programmeFamily: 'data_science_applications',
        locationCity: 'Bengaluru',
        photos: [],
      },
    },
    {
      id: 'm-2',
      conversationId: 'c-2',
      matchedAtIso: '2026-11-27T10:00:00.000Z',
      candidate: {
        profileId: 'p-2',
        displayName: 'Kabir Sengupta',
        age: 24,
        ageVisible: true,
        programmeFamily: 'electronic_systems',
        locationCity: 'Kolkata',
        photos: [],
      },
    },
  ] as any[];

  assert.equal(selectActiveMatch(sampleMatches, 'm-2')?.id, 'm-2');
  assert.equal(selectActiveMatch(sampleMatches, 'missing')?.id, 'm-1');
  assert.equal(filterMatchesByQuery(sampleMatches, 'kolkata').length, 1);
  assert.equal(removeMatchById(sampleMatches, 'm-1').length, 1);
  assert.equal(
    buildChatHrefForMatch({ id: 'm-1', conversationId: 'c-1' }),
    '/chats?matchId=m-1&conversationId=c-1',
  );
  const copy = getUnmatchDialogContent('Ananya Rao');
  assert.match(copy.explanation, /not be automatically blocked/i);
});

test('Chats helpers enforce safe URL parsing, chronological dedupe, delivery transitions, and audio mime detection', () => {
  const segments = extractSafeUrlsAndSegments('Notes at https://study.iitm.ac.in and javascript:alert(1)');
  assert.equal(segments.some((s) => s.type === 'link' && s.href?.startsWith('https://')), true);
  assert.equal(segments.some((s) => s.type === 'link' && s.href?.startsWith('javascript:')), false);

  const merged = mergeChronologicalMessages(
    [
      {
        id: 'pending-u1',
        conversationId: 'c-1',
        sequenceNo: 999999,
        senderId: 'self',
        senderName: 'You',
        messageType: 'text',
        text: 'Hello',
        createdAt: '10:00',
        createdAtIso: '2026-12-01T10:00:00.000Z',
        isOwn: true,
        deliveryState: 'sent',
        clientAssignedUuid: 'u1',
        localStatus: 'sending',
      },
    ],
    [
      {
        id: 'msg-10',
        conversationId: 'c-1',
        sequenceNo: 10,
        senderId: 'self',
        senderName: 'You',
        messageType: 'text',
        text: 'Hello',
        createdAt: '10:00',
        createdAtIso: '2026-12-01T10:00:01.000Z',
        isOwn: true,
        deliveryState: 'sent',
        clientAssignedUuid: 'u1',
      },
    ],
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, 'msg-10');

  const delivered = markMessagesDeliveredUpTo(merged, 10);
  assert.equal(delivered[0].deliveryState, 'delivered');

  assert.equal(formatVoiceDuration(60), '1:00');
  assert.equal(MAX_TEXT_MESSAGE_LENGTH, 1100);
  assert.equal(VOICE_NOTE_MAX_DURATION_SEC, 60);
  assert.equal(
    selectSupportedAudioRecordingMime((m) => m === 'audio/webm;codecs=opus')?.extension,
    'webm',
  );
  assert.equal(selectSupportedAudioRecordingMime(() => false), null);

  const sorted = sortConversationsDeterministically([
    {
      conversationId: 'c-older',
      matchId: 'm-older',
      matchedAt: '2026-11-20T10:00:00.000Z',
      lastMessageAt: '2026-11-21T10:00:00.000Z',
      unreadCount: 0,
      latestSequenceNo: 1,
      ownLastReadSeq: 1,
      lastMessage: null,
      profile: { profileId: 'p-1', displayName: 'Older', age: 21, ageVisible: true, programmeFamily: 'data_science_applications', photos: [] },
    } as any,
    {
      conversationId: 'c-newer',
      matchId: 'm-newer',
      matchedAt: '2026-11-20T10:00:00.000Z',
      lastMessageAt: '2026-12-01T10:00:00.000Z',
      unreadCount: 1,
      latestSequenceNo: 2,
      ownLastReadSeq: 1,
      lastMessage: null,
      profile: { profileId: 'p-2', displayName: 'Newer', age: 22, ageVisible: true, programmeFamily: 'electronic_systems', photos: [] },
    } as any,
  ]);
  assert.equal(sorted[0].conversationId, 'c-newer');
  assert.equal(filterConversationsByQuery(sorted, 'electronic').length, 1);

  const updatedInbox = applyMessageToConversationsList(sorted, 'c-older', merged[0], { clearUnread: true });
  assert.equal(updatedInbox.find((c) => c.conversationId === 'c-older')?.lastMessage?.previewText, 'Hello');
});

test('Calling overlay & Voice note player render Pixel Signal surfaces with clear consent and no recording copy', () => {
  const callBannerHtml = renderToStaticMarkup(
    React.createElement(AudioCallOverlay, {
      phase: 'incoming_ringing',
      partnerName: 'Ananya Rao',
      partnerInitials: 'AR',
      elapsedSeconds: 0,
      isMuted: false,
      onAccept: () => {},
      onDecline: () => {},
      onCancelOutgoing: () => {},
      onToggleMute: () => {},
      onEndCall: () => {},
      onDismiss: () => {},
    }),
  );
  assert.match(callBannerHtml, /data-ui-theme="pixel-signal"/);
  assert.match(callBannerHtml, /Audio-only/);
  assert.match(callBannerHtml, /No recording/);
  assert.match(callBannerHtml, /Accept Audio/);

  assert.equal(formatCallDuration(125), '2:05');
  assert.equal(
    deriveCallPhaseFromSession(
      { id: 'c1', conversationId: 'conv-1', callerId: 'u2', receiverId: 'u1', callStatus: 'ringing', livekitRoomId: 'r1' },
      'u1',
    ),
    'incoming_ringing',
  );
  assert.equal(mapCallTerminalPhase('match_inactive', 'ended'), 'revoked');
  assert.match(getCallingNoticeText('connected', 'Ananya Rao').subtitle, /Not recorded/);

  const voiceHtml = renderToStaticMarkup(
    React.createElement(VoiceNotePlayer, {
      mediaId: 'media-123',
      durationSeconds: 18,
      isOwn: true,
    }),
  );
  assert.match(voiceHtml, /data-ui-theme="pixel-signal"/);
  assert.match(voiceHtml, /voice-note-player/);
  assert.match(voiceHtml, /0:18/);

  const recorderHtml = renderToStaticMarkup(
    React.createElement(VoiceRecorderPanel, {
      voiceStage: 'permission_prompt',
      recordingSeconds: 0,
      recordedBlob: null,
      recordedPreviewUrl: null,
      voiceError: null,
      onDiscard: () => {},
      onStartRecording: () => {},
      onStopForPreview: () => {},
      onUploadAndSend: () => {},
    }),
  );
  assert.match(recorderHtml, /max 60s/);
  assert.match(recorderHtml, /Allow Mic/);

  const headerHtml = renderToStaticMarkup(
    React.createElement(ThreadHeader, {
      partner: {
        profileId: 'p1',
        displayName: 'Ananya Rao',
        age: 22,
        ageVisible: true,
        programmeFamily: 'data_science_applications',
        photos: [],
      },
      callDisabled: false,
      realtimeStatus: 'connected',
      togetherRelationshipStatus: { isActive: true, proposalStatus: null, proposedById: null, space: null },
      togetherGameSessions: [],
      togetherVirtualDates: [],
      onBackToList: () => {},
      onOpenModal: () => {},
      onReportConversation: () => {},
    }),
  );
  assert.match(headerHtml, /Ananya Rao, 22/);
  assert.match(headerHtml, /Together/);
  assert.match(headerHtml, /open-chat-safety-menu-btn/);
  assert.equal(/[→←➜➝⟶]/.test(headerHtml), false);
});

test('Phase 8 migrated sources uphold Pixel Signal hygiene, zero fake presence, and Phase 9 boundary', () => {
  const phase8Files = [
    'app/(app)/matches/page.tsx',
    'app/(app)/chats/page.tsx',
    'components/AudioCallOverlay.tsx',
    'components/VoiceNotePlayer.tsx',
    'components/TogetherModals.tsx',
    'components/chats/ConversationListPane.tsx',
    'components/chats/ThreadHeader.tsx',
    'components/chats/MessageStreamItem.tsx',
    'components/chats/VoiceRecorderPanel.tsx',
    'components/chats/ChatSafetyAndProfileDialogs.tsx',
  ];

  for (const rel of phase8Files) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(src.includes('__dev'), false, `${rel} must not reference __dev routes`);
    assert.equal(/[→←➜➝⟶]/.test(src), false, `${rel} must not contain decorative arrows`);
    assert.equal(
      /\b(?:bg-iris|text-chalk|bg-ember|bg-coal|bg-stage|bg-iron|border-edge|SparklesIcon|smn-bubble-own)\b/.test(src),
      false,
      `${rel} must use Pixel Signal surfaces rather than legacy Mineral Night utilities`,
    );
    assert.equal(
      /last seen|is typing|online now|read receipt enabled/i.test(src),
      false,
      `${rel} must not introduce surveillance or fake online presence copy`,
    );
  }

  const togetherSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/TogetherModals.tsx'), 'utf8');
  assert.match(togetherSrc, /Exit Relationship Mode Independently/);
  assert.match(togetherSrc, /confirm-relationship-leave-btn/);
});
