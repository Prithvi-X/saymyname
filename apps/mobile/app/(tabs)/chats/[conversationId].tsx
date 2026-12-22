import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, Send } from 'lucide-react-native';
import { useAuth } from '@/lib/auth-context';
import {
  fetchConversationMessages,
  sendChatMessage,
  type ChatMessage,
} from '@/lib/dating-api';
import { RealtimeClient } from '@/lib/realtime-client';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function ConversationScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const router = useRouter();
  const { account } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const wsRef = useRef<RealtimeClient | null>(null);

  const loadMessages = useCallback(async () => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const list = await fetchConversationMessages(conversationId);
      setMessages(list);
    } catch {
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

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
        const incoming: ChatMessage = {
          id: String(payload.id || payload.messageId || Date.now()),
          conversationId,
          senderAccountId: String(payload.senderAccountId || payload.senderId || ''),
          isOwn:
            typeof payload.isOwn === 'boolean'
              ? payload.isOwn
              : (payload.senderAccountId || payload.senderId) === account?.id,
          bodyText: String(payload.bodyText || payload.body || ''),
          createdAt: String(payload.createdAt || new Date().toISOString()),
        };
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
        );
      }
    });
    client.start();
    return () => {
      unsub();
      client.stop();
      wsRef.current = null;
    };
  }, [conversationId]);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || !conversationId || sending) return;
    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      conversationId,
      senderAccountId: account?.id || '',
      isOwn: true,
      bodyText: text,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setDraft('');
    setMessages((prev) => [...prev, optimistic]);
    setSending(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const saved = await sendChatMessage(conversationId, text);
      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back to chats"
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Chat</Text>
      </View>

      <View style={styles.privacyBar}>
        <Text style={styles.privacyText}>
          Private chat · No call recording or read receipts
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.accentPrimary} />
          </View>
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messageList}
            renderItem={({ item }) => {
              const isMine =
                typeof item.isOwn === 'boolean'
                  ? item.isOwn
                  : item.senderAccountId === account?.id;
              return (
                <View style={[styles.bubbleWrap, isMine ? styles.bubbleRight : styles.bubbleLeft]}>
                  <View
                    style={[
                      styles.bubble,
                      isMine ? styles.bubbleMine : styles.bubbleTheirs,
                      item.failed && styles.bubbleFailed,
                    ]}
                  >
                    <Text style={styles.bubbleText}>{item.bodyText}</Text>
                  </View>
                  {item.failed ? (
                    <Text style={styles.statusText}>Failed to send</Text>
                  ) : item.pending ? (
                    <Text style={styles.statusText}>Sending…</Text>
                  ) : null}
                </View>
              );
            }}
          />
        )}

        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message..."
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            multiline
            maxLength={1000}
          />
          <Pressable
            onPress={() => void handleSend()}
            disabled={!draft.trim() || sending}
            style={[styles.sendBtn, (!draft.trim() || sending) && styles.sendBtnDisabled]}
            accessibilityRole="button"
            accessibilityLabel="Send message"
          >
            <Send size={18} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: typography.sizeLg, fontWeight: '600', color: colors.textPrimary },
  privacyBar: {
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    alignItems: 'center',
  },
  privacyText: { fontSize: typography.sizeXs, color: colors.textMuted },
  center: { flex: 1, justifyContent: 'center' },
  messageList: { padding: spacing.lg, paddingTop: spacing.lg, gap: spacing.sm },
  bubbleWrap: { maxWidth: '80%' },
  bubbleLeft: { alignSelf: 'flex-start' },
  bubbleRight: { alignSelf: 'flex-end' },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
  },
  bubbleMine: { backgroundColor: colors.accentPrimary },
  bubbleTheirs: { backgroundColor: colors.surfaceElevated },
  bubbleFailed: { opacity: 0.6, borderWidth: 1, borderColor: colors.danger },
  bubbleText: { fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: 21 },
  statusText: { fontSize: 11, color: colors.textMuted, marginTop: 2, textAlign: 'right' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceInput,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    color: colors.textPrimary,
    fontSize: typography.sizeBase,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accentPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
});
