import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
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
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  Flag,
  Mic,
  MoreHorizontal,
  Send,
  ShieldAlert,
  UserX,
} from 'lucide-react-native';
import { useAuth } from '@/lib/auth-context';
import {
  blockProfile,
  fetchConversationMessages,
  fetchConversations,
  markConversationSeen,
  reportProfile,
  sendChatMessage,
  unmatchPeer,
  type ChatMessage,
} from '@/lib/dating-api';
import { RealtimeClient } from '@/lib/realtime-client';
import { PixelLoadingIdentity } from '@/components/brand';
import { ActionSheet, useToast } from '@/components/ui';
import { chatColors, colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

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

  const [peerName, setPeerName] = useState(params.peerName || '');
  const [peerPhoto, setPeerPhoto] = useState(params.peerPhoto || '');
  const [matchId, setMatchId] = useState(params.matchId || '');
  const [profileId, setProfileId] = useState(params.profileId || '');
  const [menuOpen, setMenuOpen] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [androidKeyboardHeight, setAndroidKeyboardHeight] = useState(0);
  const wsRef = useRef<RealtimeClient | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  // Explicit Android keyboard height tracking so the composer ALWAYS stays above the keyboard
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setAndroidKeyboardHeight(e.endCoordinates.height);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setAndroidKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (peerName && peerPhoto && profileId) return;
    void fetchConversations()
      .then((list) => {
        const hit = list.find((c) => c.conversationId === conversationId);
        if (hit) {
          if (!peerName) setPeerName(hit.peerDisplayName);
          if (!peerPhoto && hit.peerPrimaryPhotoUrl) setPeerPhoto(hit.peerPrimaryPhotoUrl);
          if (!matchId && hit.matchId) setMatchId(hit.matchId);
          if (!profileId && hit.peerProfileId) setProfileId(hit.peerProfileId);
        }
      })
      .catch(() => undefined);
  }, [conversationId, matchId, peerName, peerPhoto, profileId]);

  const acknowledgeSeen = useCallback(
    (list: ChatMessage[]) => {
      if (!conversationId || list.length === 0) return;
      const maxSeq = list.reduce((max, m) => Math.max(max, m.sequenceNo ?? 0), 0);
      if (maxSeq > 0) {
        void markConversationSeen(conversationId, maxSeq).catch(() => undefined);
      }
    },
    [conversationId],
  );

  const loadMessages = useCallback(async () => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const list = await fetchConversationMessages(conversationId);
      setMessages(list);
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

  useEffect(() => {
    if (!conversationId) return;
    const client = new RealtimeClient();
    wsRef.current = client;
    client.subscribeConversation(conversationId);
    const unsub = client.subscribe((msg) => {
      const eventName = msg.event || msg.eventType || '';
      const payload = (msg.data || msg.payload || {}) as Record<string, unknown>;
      if (eventName === 'message.created' && payload.conversationId === conversationId) {
        const seq = typeof payload.sequenceNo === 'number' ? payload.sequenceNo : undefined;
        const incoming: ChatMessage = {
          id: String(payload.id || payload.messageId || Date.now()),
          conversationId,
          senderAccountId: String(payload.senderAccountId || payload.senderId || ''),
          sequenceNo: seq,
          isOwn:
            typeof payload.isOwn === 'boolean'
              ? payload.isOwn
              : (payload.senderAccountId || payload.senderId) === account?.id,
          bodyText: String(payload.bodyText || payload.body || ''),
          messageType: typeof payload.messageType === 'string' ? payload.messageType : 'text',
          createdAt: String(payload.createdAt || new Date().toISOString()),
        };
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          const next = [...prev, incoming];
          if (seq) void markConversationSeen(conversationId, seq).catch(() => undefined);
          return next;
        });
      }
    });
    client.start();
    return () => {
      unsub();
      client.stop();
      wsRef.current = null;
    };
  }, [account?.id, conversationId]);

  const sendText = async (text: string, existingTempId?: string) => {
    if (!text || !conversationId) return;
    const tempId = existingTempId || `temp-${Date.now()}`;
    if (!existingTempId) {
      const optimistic: ChatMessage = {
        id: tempId,
        conversationId,
        senderAccountId: account?.id || '',
        isOwn: true,
        bodyText: text,
        messageType: 'text',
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
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const saved = await sendChatMessage(conversationId, text);
      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
      if (saved.sequenceNo) {
        void markConversationSeen(conversationId, saved.sequenceNo).catch(() => undefined);
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)),
      );
    } finally {
      setSending(false);
    }
  };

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

        <View style={styles.peerRow}>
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
        </View>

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
            data={messages}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={
              messages.length === 0 ? styles.emptyStream : styles.messageList
            }
            onContentSizeChange={() => {
              if (messages.length > 0) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            ListEmptyComponent={
              <View style={styles.quietIntro}>
                <Text style={styles.quietTitle}>Private chat</Text>
                <Text style={styles.quietSub}>No read receipts or call recording.</Text>
              </View>
            }
            renderItem={({ item }) => {
              const isVoiceNote = item.messageType === 'voice_note';
              const trimmedText = (item.bodyText || '').trim();
              if (!isVoiceNote && !trimmedText) {
                return null;
              }
              if (item.messageType === 'system') {
                return (
                  <Text style={styles.systemNote}>{trimmedText}</Text>
                );
              }
              const isMine =
                typeof item.isOwn === 'boolean'
                  ? item.isOwn
                  : item.senderAccountId === account?.id;
              return (
                <Pressable
                  disabled={!item.failed}
                  onPress={() => void sendText(item.bodyText, item.id)}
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
                      <View style={styles.voiceRow}>
                        <Mic size={16} color={colors.textPrimary} />
                        <Text style={styles.bubbleText}>
                          {trimmedText || 'Voice note'}
                        </Text>
                      </View>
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
            }}
          />
        )}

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
          <Pressable
            onPress={() => void sendText(draft.trim())}
            disabled={!draft.trim() || sending}
            style={[styles.sendBtn, (!draft.trim() || sending) && styles.sendBtnDisabled]}
            accessibilityLabel="Send"
          >
            <Send size={17} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <ActionSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={peerName || 'Chat options'}
        actions={[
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
  sendBtnDisabled: { opacity: 0.35 },
});
