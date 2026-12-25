import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Flag,
  Gamepad2,
  HeartHandshake,
  Lock,
  Mic,
  MoreHorizontal,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Send,
  ShieldAlert,
  User,
  UserX,
} from 'lucide-react-native';
import { ApiError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { useBadges } from '@/lib/badges-context';
import {
  endAudioCall,
  getActiveConversationCall,
  getConversationCallHistory,
  inviteAudioCall,
  isNonTerminalCallStatus,
  type CallSessionRecord,
} from '@/lib/calling-api';

function isFreshIncomingInvite(
  call: CallSessionRecord | null | undefined,
  myAccountId?: string | null,
): boolean {
  if (!call?.id || !myAccountId || call.receiverId !== myAccountId) return false;
  const status = (call.callStatus || '').toLowerCase();
  if (status !== 'inviting' && status !== 'invited' && status !== 'ringing') {
    return false;
  }
  if (call.expiresAt && new Date(call.expiresAt).getTime() <= Date.now()) {
    return false;
  }
  return true;
}
import {
  blockProfile,
  fetchConversationHistory,
  fetchConversationMessages,
  fetchConversations,
  fetchMatchDetail,
  markConversationSeen,
  reportProfile,
  sendChatMessage,
  unmatchPeer,
  type ChatMessage,
  type DiscoverCandidate,
} from '@/lib/dating-api';
import { setActiveConversationId } from '@/lib/notification-routing';
import { classifySendError, offlineOutbox } from '@/lib/offline-outbox';
import {
  createPlayInvitation,
  fetchMyPlaySessions,
  requestPlayRematch,
  respondPlayInvitation,
  type PlayGameType,
  type PlayInvitationRecord,
  type PlaySessionRecord,
} from '@/lib/games-api';
import { GameInvitationCard } from '@/components/play/GameInvitationCard';
import { RealtimeClient } from '@/lib/realtime-client';
import { useKeyboardHeight } from '@/lib/use-keyboard-height';
import { uploadAndSendVoiceNote } from '@/lib/voice-notes';
import { PixelLoadingIdentity } from '@/components/brand';
import { AudioCallSheet, isLiveKitNativeAvailable, type CallDirection } from '@/components/AudioCallSheet';
import { ProfileDetailSheet } from '@/components/ProfileDetailSheet';
import { TogetherSheet } from '@/components/TogetherSheet';
import { VoiceNoteBubble } from '@/components/VoiceNoteBubble';
import { VoiceRecorderBar } from '@/components/VoiceRecorderBar';
import { ActionSheet, useToast } from '@/components/ui';
import { chatColors, colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

function generateClientUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function formatCallDuration(seconds?: number): string {
  const safe = Math.max(0, Math.floor(seconds ?? 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

type TimelineItem =
  | { kind: 'message'; id: string; timestampMs: number; message: ChatMessage }
  | { kind: 'call'; id: string; timestampMs: number; call: CallSessionRecord };

function describeCallEvent(
  call: CallSessionRecord,
  myAccountId?: string,
): { label: string; isMissed: boolean; isOutgoing: boolean } {
  const isOutgoing = Boolean(myAccountId && call.callerId === myAccountId);
  const status = (call.callStatus || '').toLowerCase();
  const reason = (call.endedReason || '').toLowerCase();
  const duration = Number(call.durationSeconds ?? 0);

  if (status === 'missed') {
    return {
      label: isOutgoing ? 'No answer · Audio call' : 'Missed audio call',
      isMissed: true,
      isOutgoing,
    };
  }
  if (status === 'rejected' || status === 'declined') {
    return {
      label: isOutgoing ? 'Audio call declined' : 'Declined audio call',
      isMissed: true,
      isOutgoing,
    };
  }
  if (reason === 'caller_cancelled') {
    return {
      label: isOutgoing ? 'Audio call cancelled' : 'Missed audio call',
      isMissed: !isOutgoing,
      isOutgoing,
    };
  }
  if (status === 'failed') {
    return {
      label: 'Audio call failed',
      isMissed: true,
      isOutgoing,
    };
  }
  if (duration > 0) {
    return {
      label: `${isOutgoing ? 'Outgoing' : 'Incoming'} audio call · ${formatCallDuration(duration)}`,
      isMissed: false,
      isOutgoing,
    };
  }
  return {
    label: `${isOutgoing ? 'Outgoing' : 'Incoming'} audio call`,
    isMissed: false,
    isOutgoing,
  };
}

function mergeMessages(serverList: ChatMessage[], currentList: ChatMessage[]): ChatMessage[] {
  const serverIds = new Set(serverList.map((m) => m.id));
  const serverUuids = new Set(
    serverList.map((m) => m.clientAssignedUuid).filter((u): u is string => Boolean(u)),
  );
  const localUnsynced = currentList.filter(
    (m) =>
      (m.pending || m.failed) &&
      !serverIds.has(m.id) &&
      !(m.clientAssignedUuid && serverUuids.has(m.clientAssignedUuid)),
  );

  const sortedServer = [...serverList].sort((a, b) => {
    if (typeof a.sequenceNo === 'number' && typeof b.sequenceNo === 'number') {
      return a.sequenceNo - b.sequenceNo;
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  return [...sortedServer, ...localUnsynced];
}

const TimelineRow = React.memo(function TimelineRow({
  entry,
  myAccountId,
  onRetry,
}: {
  entry: TimelineItem;
  myAccountId?: string;
  onRetry: (bodyText: string, id: string) => void;
}) {
  if (entry.kind === 'call') {
    const desc = describeCallEvent(entry.call, myAccountId);
    const CallIcon = desc.isMissed
      ? PhoneMissed
      : desc.isOutgoing
        ? PhoneOutgoing
        : PhoneIncoming;
    const iconColor = desc.isMissed ? colors.danger : signalColors.accentBlueText;
    return (
      <View style={styles.callChipWrap}>
        <View style={styles.callChip}>
          <CallIcon size={12} color={iconColor} />
          <Text style={[styles.callChipText, desc.isMissed && styles.callChipMissed]}>
            {desc.label}
          </Text>
        </View>
      </View>
    );
  }
  const item = entry.message;
  const isVoiceNote = item.messageType === 'voice_note';
  const trimmedText = (item.bodyText || '').trim();
  if (!isVoiceNote && !trimmedText) {
    return null;
  }
  if (item.messageType === 'system') {
    return <Text style={styles.systemNote}>{trimmedText}</Text>;
  }
  const isMine =
    typeof item.isOwn === 'boolean'
      ? item.isOwn
      : item.senderAccountId === myAccountId;
  return (
    <Pressable
      disabled={!item.failed}
      onPress={() => onRetry(item.bodyText, item.id)}
      style={[styles.bubbleWrap, isMine ? styles.bubbleRight : styles.bubbleLeft]}
    >
      <View
        style={[
          styles.bubble,
          isMine ? styles.bubbleMine : styles.bubbleTheirs,
          item.failed && styles.bubbleFailed,
        ]}
      >
        {isVoiceNote ? (
          <VoiceNoteBubble
            mediaId={item.mediaId}
            durationSeconds={item.durationSeconds}
            isMine={isMine}
          />
        ) : (
          <Text style={styles.bubbleText}>{trimmedText}</Text>
        )}
      </View>
      {item.failed ? (
        <Text style={styles.retryText}>Tap to retry</Text>
      ) : item.pending ? (
        <Text style={styles.statusText}>Sending…</Text>
      ) : null}
    </Pressable>
  );
});

export default function ConversationScreen() {
  const params = useLocalSearchParams<{
    conversationId: string;
    peerName?: string;
    peerPhoto?: string;
    matchId?: string;
    profileId?: string;
  }>();
  const { conversationId } = params;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { account } = useAuth();
  const { showToast } = useToast();
  const { refreshBadges } = useBadges();
  const keyboardHeight = useKeyboardHeight();

  const [peerName, setPeerName] = useState(params.peerName || '');
  const [peerPhoto, setPeerPhoto] = useState(params.peerPhoto || '');
  const [matchId, setMatchId] = useState(params.matchId || '');
  const [profileId, setProfileId] = useState(params.profileId || '');
  const [peerProfile, setPeerProfile] = useState<DiscoverCandidate | null>(null);
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [togetherOpen, setTogetherOpen] = useState(false);
  const [playPickerOpen, setPlayPickerOpen] = useState(false);
  const [playInvites, setPlayInvites] = useState<PlayInvitationRecord[]>([]);
  const [playSessions, setPlaySessions] = useState<PlaySessionRecord[]>([]);
  const [playBusy, setPlayBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [callState, setCallState] = useState<{
    visible: boolean;
    callId: string | null;
    direction: CallDirection;
    initialStatus?: string | null;
    token?: string | null;
    livekitUrl?: string | null;
  }>({ visible: false, callId: null, direction: 'outgoing' });
  const [startingCall, setStartingCall] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [callHistory, setCallHistory] = useState<CallSessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(() =>
    account?.id && conversationId ? offlineOutbox.getDraft(account.id, conversationId) : '',
  );
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const androidKeyboardHeight = Platform.OS === 'android' ? keyboardHeight : 0;
  const wsRef = useRef<RealtimeClient | null>(null);
  const listRef = useRef<FlatList<TimelineItem>>(null);
  const isNearBottomRef = useRef(true);
  const didInitialScrollRef = useRef(false);
  const lastSyncedSeqRef = useRef<number>(
    account?.id && conversationId ? offlineOutbox.getLastSyncedSeq(account.id, conversationId) : 0,
  );
  const syncInFlightRef = useRef(false);
  const syncQueuedRef = useRef(false);

  // Track active conversation to suppress redundant foreground push banners
  useEffect(() => {
    if (!conversationId) return;
    setActiveConversationId(conversationId);
    return () => setActiveConversationId(null);
  }, [conversationId]);

  // Persist unsent drafts scoped to (accountId, conversationId)
  useEffect(() => {
    if (!account?.id || !conversationId) return;
    offlineOutbox.saveDraft(account.id, conversationId, draft);
  }, [account?.id, conversationId, draft]);
  const dismissedCallIdsRef = useRef<Set<string>>(new Set());
  const activeCallIdRef = useRef<string | null>(null);
  activeCallIdRef.current = callState.callId;
  const sendTextRef = useRef<(text: string, retryId?: string) => Promise<void>>(async () => undefined);

  useEffect(() => {
    if (androidKeyboardHeight <= 0) return;
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(timer);
  }, [androidKeyboardHeight]);

  const openPeerProfile = useCallback(async () => {
    setProfileSheetOpen(true);
    if (peerProfile && peerProfile.bio !== undefined && peerProfile.prompts.length > 0) {
      return;
    }
    if (matchId) {
      const full = await fetchMatchDetail(matchId);
      if (full) {
        setPeerProfile(full);
        return;
      }
    }
    try {
      const list = await fetchConversations();
      const hit = list.find((c) => c.conversationId === conversationId);
      if (hit?.peerProfile) {
        setPeerProfile(hit.peerProfile);
      }
    } catch {
      // Keep any cached profile info visible
    }
  }, [conversationId, matchId, peerProfile]);

  useEffect(() => {
    if (peerName && peerPhoto && profileId && peerProfile) return;
    void fetchConversations()
      .then((list) => {
        const hit = list.find((c) => c.conversationId === conversationId);
        if (hit) {
          if (!peerName) setPeerName(hit.peerDisplayName);
          if (!peerPhoto && hit.peerPrimaryPhotoUrl) setPeerPhoto(hit.peerPrimaryPhotoUrl);
          if (!matchId && hit.matchId) setMatchId(hit.matchId);
          if (!profileId && hit.peerProfileId) setProfileId(hit.peerProfileId);
          if (!peerProfile && hit.peerProfile) setPeerProfile(hit.peerProfile);
        }
      })
      .catch(() => undefined);
  }, [conversationId, matchId, peerName, peerPhoto, peerProfile, profileId]);

  const acknowledgeSeen = useCallback(
    (list: ChatMessage[]) => {
      if (!conversationId || list.length === 0) return;
      const maxSeq = list.reduce((max, m) => Math.max(max, m.sequenceNo ?? 0), 0);
      if (maxSeq > 0) {
        void markConversationSeen(conversationId, maxSeq)
          .then(() => refreshBadges())
          .catch(() => undefined);
      }
    },
    [conversationId, refreshBadges],
  );

  const syncMessages = useCallback(async () => {
    if (!conversationId) return;
    if (syncInFlightRef.current) {
      syncQueuedRef.current = true;
      return;
    }
    syncInFlightRef.current = true;
    try {
      const afterSeq = lastSyncedSeqRef.current > 0 ? lastSyncedSeqRef.current : undefined;
      const history = await fetchConversationHistory(
        conversationId,
        afterSeq !== undefined ? { afterSeq, limit: 50 } : undefined,
      );
      if (history.messages.length > 0) {
        const maxSeq = history.messages.reduce(
          (max, m) => Math.max(max, m.sequenceNo ?? 0),
          lastSyncedSeqRef.current,
        );
        lastSyncedSeqRef.current = Math.max(maxSeq, history.latestSequenceNo || 0);
        if (account?.id) {
          offlineOutbox.setLastSyncedSeq(account.id, conversationId, lastSyncedSeqRef.current);
        }
        setMessages((prev) => {
          if (afterSeq !== undefined) {
            const existingIds = new Set(prev.map((m) => m.id));
            const existingUuids = new Set(
              prev.map((m) => m.clientAssignedUuid).filter((u): u is string => Boolean(u)),
            );
            const incoming = history.messages.filter(
              (m) =>
                !existingIds.has(m.id) &&
                !(m.clientAssignedUuid && existingUuids.has(m.clientAssignedUuid)),
            );
            if (incoming.length === 0) return prev;
            const merged = [...prev.filter((m) => !(m.clientAssignedUuid && history.messages.some((h) => h.clientAssignedUuid === m.clientAssignedUuid))), ...incoming];
            return merged.sort((a, b) => {
              if (typeof a.sequenceNo === 'number' && typeof b.sequenceNo === 'number') {
                return a.sequenceNo - b.sequenceNo;
              }
              return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            });
          }
          return mergeMessages(history.messages, prev);
        });
        acknowledgeSeen(history.messages);
      } else if (history.latestSequenceNo > lastSyncedSeqRef.current) {
        lastSyncedSeqRef.current = history.latestSequenceNo;
      }
    } catch {
      // Keep existing messages visible on transient sync errors
    } finally {
      syncInFlightRef.current = false;
      if (syncQueuedRef.current) {
        syncQueuedRef.current = false;
        void syncMessages();
      }
    }
  }, [account?.id, acknowledgeSeen, conversationId]);

  const loadPlayState = useCallback(async () => {
    if (!conversationId) return;
    try {
      const res = await fetchMyPlaySessions();
      setPlayInvites(
        (res.pendingInvitations || []).filter((i) => i.conversationId === conversationId),
      );
      setPlaySessions(
        [...(res.activeSessions || []), ...(res.recentSessions || [])]
          .filter((s) => s.conversationId === conversationId || s.originConversationId === conversationId)
          .slice(0, 2),
      );
    } catch {
      // Keep previous Play cards on transient error
    }
  }, [conversationId]);

  useEffect(() => {
    void loadPlayState();
  }, [loadPlayState]);

  const handleSendPlayInvite = useCallback(
    async (gameType: PlayGameType) => {
      if (!conversationId || playBusy) return;
      setPlayPickerOpen(false);
      setPlayBusy(true);
      try {
        await createPlayInvitation(conversationId, gameType);
        showToast({ message: 'Game invite sent!', tone: 'success' });
        await loadPlayState();
      } catch (err) {
        showToast({
          message: err instanceof Error ? err.message : 'Could not send invite.',
          tone: 'error',
        });
      } finally {
        setPlayBusy(false);
      }
    },
    [conversationId, loadPlayState, playBusy, showToast],
  );

  const loadCallHistory = useCallback(async () => {
    if (!conversationId) return;
    const calls = await getConversationCallHistory(conversationId);
    setCallHistory(calls);
  }, [conversationId]);

  const loadMessages = useCallback(async () => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const [list, calls] = await Promise.all([
        fetchConversationMessages(conversationId),
        getConversationCallHistory(conversationId),
      ]);
      setMessages((prev) => mergeMessages(list, prev));
      const maxLoadedSeq = list.reduce((max, m) => Math.max(max, m.sequenceNo ?? 0), 0);
      if (maxLoadedSeq > lastSyncedSeqRef.current) {
        lastSyncedSeqRef.current = maxLoadedSeq;
        if (account?.id) {
          offlineOutbox.setLastSyncedSeq(account.id, conversationId, maxLoadedSeq);
        }
      }
      setCallHistory(calls);
      acknowledgeSeen(list);
    } catch {
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [acknowledgeSeen, conversationId]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  // Refresh history whenever returning from background so missed messages and calls appear immediately
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncMessages();
        void loadCallHistory();
      }
    });
    return () => sub.remove();
  }, [loadCallHistory, syncMessages]);

  const openExistingCallSession = useCallback(
    async (convId: string) => {
      const existing = await getActiveConversationCall(convId);
      if (!existing?.id || !isNonTerminalCallStatus(existing.callStatus)) {
        return false;
      }
      if (dismissedCallIdsRef.current.has(existing.id)) {
        return false;
      }
      if (!isFreshIncomingInvite(existing, account?.id)) {
        return false;
      }
      setCallState({
        visible: true,
        callId: existing.id,
        direction: 'incoming',
        initialStatus: existing.callStatus,
      });
      return true;
    },
    [account?.id],
  );

  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    void getActiveConversationCall(conversationId).then((existing) => {
      if (!active || !existing?.id || !isFreshIncomingInvite(existing, account?.id)) return;
      if (dismissedCallIdsRef.current.has(existing.id)) return;
      setCallState({
        visible: true,
        callId: existing.id,
        direction: 'incoming',
        initialStatus: existing.callStatus,
      });
    });
    return () => {
      active = false;
    };
  }, [account?.id, conversationId]);

  const handleStartAudioCall = useCallback(async () => {
    if (!conversationId || startingCall || recording) return;
    if (!isLiveKitNativeAvailable()) {
      showToast({
        message: 'Audio calls require the installed SayMyName app (EAS APK build).',
        tone: 'info',
        durationMs: 3200,
      });
      return;
    }
    setStartingCall(true);
    try {
      const res = await inviteAudioCall(conversationId);
      setCallState({
        visible: true,
        callId: res.callSession.id,
        direction: 'outgoing',
        initialStatus: res.callSession.callStatus,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const existing = await getActiveConversationCall(conversationId);
        if (existing?.id && isFreshIncomingInvite(existing, account?.id)) {
          setCallState({
            visible: true,
            callId: existing.id,
            direction: 'incoming',
            initialStatus: existing.callStatus,
          });
          return;
        }
        // Clear stale/zombie call session and retry once seamlessly
        if (existing?.id) {
          await endAudioCall(existing.id);
          try {
            const retried = await inviteAudioCall(conversationId);
            setCallState({
              visible: true,
              callId: retried.callSession.id,
              direction: 'outgoing',
              initialStatus: retried.callSession.callStatus,
            });
            return;
          } catch (retryErr) {
            showToast({
              message: retryErr instanceof Error ? retryErr.message : 'Could not start audio call',
              tone: 'error',
            });
            return;
          }
        }
      }
      showToast({
        message: err instanceof Error ? err.message : 'Could not start audio call',
        tone: 'error',
      });
    } finally {
      setStartingCall(false);
    }
  }, [account?.id, conversationId, recording, showToast, startingCall]);

  useEffect(() => {
    if (!conversationId) return;
    const client = new RealtimeClient();
    wsRef.current = client;
    client.subscribeConversation(conversationId);
    const unsub = client.subscribe((msg) => {
      const eventName = msg.event || msg.eventType || '';
      const payload = (msg.data || msg.payload || {}) as Record<string, unknown>;
      // Backend message.created WS payload intentionally omits bodyText and isOwn for privacy.
      // Always sync from /history so ownership (left vs right), bodyText, and sequenceNo match PostgreSQL.
      if (eventName === 'message.created' && payload.conversationId === conversationId) {
        void syncMessages();
      } else if (
        eventName === 'call.invited' &&
        payload.conversationId === conversationId &&
        typeof payload.callSessionId === 'string'
      ) {
        void openExistingCallSession(conversationId);
      } else if (
        eventName === 'call.accepted' &&
        payload.conversationId === conversationId &&
        typeof payload.callSessionId === 'string'
      ) {
        setCallState((prev) =>
          prev.visible && prev.callId === payload.callSessionId
            ? { ...prev, initialStatus: 'accepted' }
            : prev,
        );
      } else if (
        eventName === 'call.ended' &&
        payload.conversationId === conversationId &&
        typeof payload.callSessionId === 'string'
      ) {
        setCallState((prev) =>
          prev.visible && prev.callId === payload.callSessionId
            ? { visible: false, callId: null, direction: 'outgoing' }
            : prev,
        );
        void loadCallHistory();
      } else if (
        (eventName === 'game.invitation.received' ||
          eventName === 'game.session.started' ||
          eventName === 'game.state.updated' ||
          eventName === 'game.session.completed') &&
        payload.conversationId === conversationId
      ) {
        void loadPlayState();
      }
    });
    const unsubReconnect = client.onReconnect(() => {
      void syncMessages();
      void loadCallHistory();
      void loadPlayState();
    });
    client.start();
    return () => {
      unsub();
      unsubReconnect();
      client.stop();
      wsRef.current = null;
    };
  }, [conversationId, loadCallHistory, loadPlayState, openExistingCallSession, syncMessages]);

  const sendText = async (text: string, existingTempId?: string) => {
    if (!text || !conversationId) return;
    const existing = existingTempId
      ? messages.find((m) => m.id === existingTempId)
      : undefined;
    const clientUuid = existing?.clientAssignedUuid || generateClientUuid();
    const tempId = existingTempId || `temp-${clientUuid}`;
    if (!existingTempId) {
      const optimistic: ChatMessage = {
        id: tempId,
        conversationId,
        senderAccountId: account?.id || '',
        isOwn: true,
        bodyText: text,
        messageType: 'text',
        clientAssignedUuid: clientUuid,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      setMessages((prev) => [...prev, optimistic]);
      setDraft('');
    } else {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, pending: true, failed: false } : m)),
      );
    }

    setSending(true);
    try {
      const saved = await sendChatMessage(conversationId, text, clientUuid);
      setMessages((prev) => {
        const replaced = prev.map((m) => (m.id === tempId ? saved : m));
        // Deduplicate in case a concurrent WS /history sync already fetched saved.id
        const seen = new Set<string>();
        return replaced.filter((m) => {
          if (seen.has(m.id)) return false;
          seen.add(m.id);
          return true;
        });
      });
      if (saved.sequenceNo) {
        lastSyncedSeqRef.current = Math.max(lastSyncedSeqRef.current, saved.sequenceNo);
        if (account?.id) {
          offlineOutbox.setLastSyncedSeq(account.id, conversationId, saved.sequenceNo);
        }
        void markConversationSeen(conversationId, saved.sequenceNo).catch(() => undefined);
      }
    } catch (err) {
      const decision = classifySendError(err);
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)),
      );
      if (!decision.retryable) {
        showToast({
          message: err instanceof Error ? err.message : 'Message could not be sent.',
          tone: 'error',
        });
      }
    } finally {
      setSending(false);
    }
  };

  const handleSendVoiceNote = useCallback(
    async (localUri: string, durationSeconds: number) => {
      setRecording(false);
      if (!conversationId) return;
      const clientUuid = generateClientUuid();
      const tempId = `temp-voice-${clientUuid}`;
      const optimistic: ChatMessage = {
        id: tempId,
        conversationId,
        senderAccountId: account?.id || '',
        isOwn: true,
        bodyText: '',
        messageType: 'voice_note',
        durationSeconds,
        clientAssignedUuid: clientUuid,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      setMessages((prev) => [...prev, optimistic]);
      setSending(true);
      try {
        const saved = await uploadAndSendVoiceNote({
          conversationId,
          localUri,
          durationSeconds,
          clientAssignedUuid: clientUuid,
        });
        setMessages((prev) => {
          const replaced = prev.map((m) => (m.id === tempId ? saved : m));
          const seen = new Set<string>();
          return replaced.filter((m) => {
            if (seen.has(m.id)) return false;
            seen.add(m.id);
            return true;
          });
        });
        if (saved.sequenceNo) {
          void markConversationSeen(conversationId, saved.sequenceNo)
            .then(() => refreshBadges())
            .catch(() => undefined);
        }
      } catch (err) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        showToast({
          message: err instanceof Error ? err.message : 'Could not send voice note',
          tone: 'error',
        });
      } finally {
        setSending(false);
      }
    },
    [account?.id, conversationId, refreshBadges, showToast],
  );

  const handleRecorderCancel = useCallback(() => {
    setRecording(false);
  }, []);

  const handleRecorderError = useCallback(
    (msg: string) => {
      showToast({ message: msg, tone: 'error' });
    },
    [showToast],
  );

  sendTextRef.current = sendText;

  const handleRetryMessage = useCallback((bodyText: string, id: string) => {
    isNearBottomRef.current = true;
    void sendTextRef.current(bodyText, id);
  }, []);

  const renderTimelineItem = useCallback(
    ({ item: entry }: { item: TimelineItem }) => (
      <TimelineRow
        entry={entry}
        myAccountId={account?.id}
        onRetry={handleRetryMessage}
      />
    ),
    [account?.id, handleRetryMessage],
  );

  const handleCallClose = useCallback(
    (reason?: string) => {
      if (activeCallIdRef.current) {
        dismissedCallIdsRef.current.add(activeCallIdRef.current);
      }
      setCallState({ visible: false, callId: null, direction: 'outgoing' });
      void loadCallHistory();
      if (reason) {
        showToast({ message: reason, tone: 'default', durationMs: 1800 });
      }
    },
    [loadCallHistory, showToast],
  );

  const timelineItems: TimelineItem[] = React.useMemo(() => {
    const items: TimelineItem[] = [];
    for (const message of messages) {
      items.push({
        kind: 'message',
        id: `msg-${message.id}`,
        timestampMs: new Date(message.createdAt).getTime() || 0,
        message,
      });
    }
    for (const call of callHistory) {
      const ts = call.endedAt || call.startedAt || call.expiresAt || '';
      items.push({
        kind: 'call',
        id: `call-${call.id}`,
        timestampMs: ts ? new Date(ts).getTime() || 0 : 0,
        call,
      });
    }
    items.sort((a, b) => a.timestampMs - b.timestampMs);
    return items;
  }, [callHistory, messages]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.iconBtn}
          accessibilityLabel="Back"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          style={styles.peerRow}
          onPress={() => void openPeerProfile()}
          accessibilityRole="button"
          accessibilityLabel={`View ${peerName || 'match'}'s profile`}
        >
          <View style={styles.peerAvatar}>
            {peerPhoto ? (
              <Image
                source={{ uri: peerPhoto }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                contentPosition="top"
              />
            ) : (
              <Text style={styles.peerInitials}>
                {(peerName || 'M').slice(0, 2).toUpperCase()}
              </Text>
            )}
          </View>
          <Text style={styles.peerName} numberOfLines={1}>
            {peerName || 'Match'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setPlayPickerOpen(true)}
          disabled={playBusy || recording}
          style={[styles.iconBtn, (playBusy || recording) && styles.sendBtnDisabled]}
          accessibilityLabel="Challenge to a game"
        >
          <Gamepad2 size={20} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => void handleStartAudioCall()}
          disabled={startingCall || recording}
          style={[styles.iconBtn, (startingCall || recording) && styles.sendBtnDisabled]}
          accessibilityLabel="Start audio call"
        >
          <Phone size={20} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => setMenuOpen(true)}
          style={styles.iconBtn}
          accessibilityLabel="Chat options"
        >
          <MoreHorizontal size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={[
          styles.flex,
          Platform.OS === 'android' && androidKeyboardHeight > 0
            ? { paddingBottom: androidKeyboardHeight }
            : null,
        ]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {loading ? (
          <View style={styles.center}>
            <PixelLoadingIdentity size="md" label="Loading messages" />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={timelineItems}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={16}
            maxToRenderPerBatch={12}
            windowSize={9}
            removeClippedSubviews={Platform.OS === 'android'}
            scrollEventThrottle={16}
            onScroll={(e) => {
              const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
              isNearBottomRef.current =
                contentOffset.y + layoutMeasurement.height >= contentSize.height - 96;
            }}
            contentContainerStyle={
              timelineItems.length === 0 ? styles.emptyStream : styles.messageList
            }
            onContentSizeChange={() => {
              if (timelineItems.length === 0) return;
              if (!didInitialScrollRef.current || isNearBottomRef.current) {
                didInitialScrollRef.current = true;
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            ListHeaderComponent={
              timelineItems.length > 0 ? (
                <View style={styles.privacyChipWrap}>
                  <View style={styles.privacyChip}>
                    <Lock size={11} color={signalColors.accentBlueText} />
                    <Text style={styles.privacyChipText}>
                      Private chat · No call recording or read receipts
                    </Text>
                  </View>
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={styles.quietIntro}>
                <Text style={styles.quietTitle}>Private chat</Text>
                <Text style={styles.quietSub}>No read receipts or call recording.</Text>
              </View>
            }
            renderItem={renderTimelineItem}
          />
        )}

        {playInvites.slice(0, 2).map((inv) => (
          <GameInvitationCard
            key={`inv-${inv.id}`}
            gameType={inv.gameType}
            status={inv.status}
            isIncoming={inv.inviteeAccountId === account?.id}
            busy={playBusy}
            onAccept={() => {
              setPlayBusy(true);
              void respondPlayInvitation(inv.id, 'accept')
                .then((res) => {
                  if (res.session?.id) router.push(`/play/${res.session.id}` as never);
                  return loadPlayState();
                })
                .catch(() => showToast({ message: 'Could not accept invite.', tone: 'error' }))
                .finally(() => setPlayBusy(false));
            }}
            onDecline={() => {
              setPlayBusy(true);
              void respondPlayInvitation(inv.id, 'decline')
                .then(() => loadPlayState())
                .finally(() => setPlayBusy(false));
            }}
            onCancel={() => {
              setPlayBusy(true);
              void respondPlayInvitation(inv.id, 'cancel')
                .then(() => loadPlayState())
                .finally(() => setPlayBusy(false));
            }}
          />
        ))}
        {playSessions.slice(0, 1).map((sess) => {
          const resultLabel =
            sess.result === 'draw'
              ? 'Draw'
              : sess.winnerAccountId === account?.id
                ? 'You won!'
                : sess.result === 'forfeited'
                  ? 'Game ended'
                  : 'You lost';
          return (
            <GameInvitationCard
              key={`sess-${sess.id}`}
              gameType={sess.gameType}
              status={sess.sessionStatus === 'active' ? 'active' : 'completed'}
              isIncoming={false}
              resultLabel={resultLabel}
              busy={playBusy}
              onOpenSession={() => router.push(`/play/${sess.id}` as never)}
              onRematch={() => {
                setPlayBusy(true);
                void requestPlayRematch(sess.id, sess.gameType)
                  .then(() => {
                    showToast({ message: 'Rematch invite sent!', tone: 'success' });
                    return loadPlayState();
                  })
                  .catch(() => showToast({ message: 'Could not request rematch.', tone: 'error' }))
                  .finally(() => setPlayBusy(false));
              }}
            />
          );
        })}

        <View
          style={[
            styles.composer,
            {
              paddingBottom:
                androidKeyboardHeight > 0
                  ? spacing.sm
                  : Math.max(insets.bottom, spacing.sm),
            },
          ]}
        >
          {recording ? (
            <VoiceRecorderBar
              onSend={handleSendVoiceNote}
              onCancel={handleRecorderCancel}
              onError={handleRecorderError}
            />
          ) : (
            <>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Message…"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                multiline
                maxLength={1000}
                onFocus={() => setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120)}
              />
              {draft.trim() ? (
                <Pressable
                  onPress={() => void sendText(draft.trim())}
                  disabled={sending}
                  style={[styles.sendBtn, sending && styles.sendBtnDisabled]}
                  accessibilityLabel="Send"
                >
                  <Send size={17} color={colors.white} />
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => setRecording(true)}
                  disabled={sending}
                  style={[styles.micBtn, sending && styles.sendBtnDisabled]}
                  accessibilityLabel="Record voice note"
                >
                  <Mic size={19} color={colors.textPrimary} />
                </Pressable>
              )}
            </>
          )}
        </View>
      </KeyboardAvoidingView>

      <AudioCallSheet
        visible={callState.visible}
        callId={callState.callId}
        direction={callState.direction}
        peerName={peerName || 'Match'}
        peerPhoto={peerPhoto || null}
        initialStatus={callState.initialStatus}
        initialToken={callState.token}
        initialLivekitUrl={callState.livekitUrl}
        onClose={handleCallClose}
      />

      <ActionSheet
        visible={playPickerOpen}
        onClose={() => setPlayPickerOpen(false)}
        title="Challenge to a game"
        actions={[
          { label: 'Tic Tac Toe · ~2 min', onPress: () => void handleSendPlayInvite('tic_tac_toe') },
          { label: 'Connect Four · ~4 min', onPress: () => void handleSendPlayInvite('connect_four') },
          { label: 'Dots & Boxes · ~5 min', onPress: () => void handleSendPlayInvite('dots_and_boxes') },
        ]}
      />

      <ProfileDetailSheet
        visible={profileSheetOpen}
        onClose={() => setProfileSheetOpen(false)}
        profile={peerProfile}
        onSafetyPress={() => {
          setProfileSheetOpen(false);
          setMenuOpen(true);
        }}
      />

      <TogetherSheet
        visible={togetherOpen}
        onClose={() => setTogetherOpen(false)}
        conversationId={conversationId}
        matchId={matchId || null}
        peerName={peerName || 'Match'}
      />

      <ActionSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={peerName || 'Chat options'}
        actions={[
          {
            label: 'Together (Games & Dates)',
            icon: <HeartHandshake size={18} color={colors.accentRose} />,
            onPress: () => setTogetherOpen(true),
          },
          {
            label: 'View Profile',
            icon: <User size={18} color={colors.textSecondary} />,
            onPress: () => void openPeerProfile(),
          },
          ...(matchId
            ? [
                {
                  label: 'Unmatch',
                  icon: <UserX size={18} color={colors.textSecondary} />,
                  onPress: () => {
                    void unmatchPeer(matchId).then(
                      () => {
                        showToast({ message: 'Unmatched', tone: 'default' });
                        router.replace('/(tabs)/chats');
                      },
                      () => showToast({ message: 'Could not unmatch', tone: 'error' }),
                    );
                  },
                },
              ]
            : []),
          ...(profileId
            ? [
                {
                  label: 'Report',
                  icon: <Flag size={18} color={colors.textSecondary} />,
                  onPress: () => {
                    void reportProfile(
                      profileId,
                      'inappropriate_content',
                      'Reported from Chat',
                    ).then(
                      () => showToast({ message: 'Report sent', tone: 'success' }),
                      () => showToast({ message: 'Could not report', tone: 'error' }),
                    );
                  },
                },
                {
                  label: 'Block',
                  destructive: true,
                  icon: <ShieldAlert size={18} color={colors.danger} />,
                  onPress: () => {
                    void blockProfile(profileId).then(
                      () => {
                        showToast({ message: 'Blocked', tone: 'default' });
                        router.replace('/(tabs)/chats');
                      },
                      () => showToast({ message: 'Could not block', tone: 'error' }),
                    );
                  },
                },
              ]
            : []),
        ]}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  peerRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.xs,
  },
  peerAvatar: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerInitials: { fontFamily: fonts.bold, fontSize: 11, color: colors.textMuted },
  peerName: { fontFamily: fonts.semiBold, fontSize: typography.sizeBase, color: colors.textPrimary, flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyStream: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  quietIntro: { alignItems: 'center', gap: 4 },
  quietTitle: { fontFamily: fonts.semiBold, fontSize: typography.sizeBase, color: colors.textSecondary },
  quietSub: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: colors.textMuted },
  privacyChipWrap: { alignItems: 'center', paddingBottom: spacing.sm },
  callChipWrap: { alignItems: 'center', paddingVertical: 4 },
  callChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  callChipText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  callChipMissed: {
    color: colors.danger,
  },
  privacyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.sm,
    backgroundColor: signalColors.night,
    borderWidth: 1,
    borderColor: signalColors.edge,
  },
  privacyChipText: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: signalColors.ash,
  },
  messageList: { padding: spacing.lg, gap: spacing.sm },
  systemNote: {
    alignSelf: 'center',
    fontFamily: fonts.regular,
    fontSize: typography.sizeXs,
    color: colors.textMuted,
    paddingVertical: spacing.xs,
    textAlign: 'center',
  },
  bubbleWrap: { maxWidth: '78%' },
  bubbleLeft: { alignSelf: 'flex-start' },
  bubbleRight: { alignSelf: 'flex-end' },
  bubble: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  bubbleMine: {
    backgroundColor: chatColors.bubbleMineBg,
    borderColor: chatColors.bubbleMineBorder,
  },
  bubbleTheirs: {
    backgroundColor: chatColors.bubbleTheirsBg,
    borderColor: chatColors.bubbleTheirsBorder,
  },
  bubbleFailed: { opacity: 0.65, borderWidth: 1, borderColor: colors.danger },
  bubbleText: { fontFamily: fonts.regular, fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: 21 },
  voiceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  statusText: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 2, textAlign: 'right' },
  retryText: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger, marginTop: 2, textAlign: 'right' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    backgroundColor: colors.canvas,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
    color: colors.textPrimary,
    fontFamily: fonts.regular,
    fontSize: typography.sizeBase,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: signalColors.interactiveBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.35 },
});
