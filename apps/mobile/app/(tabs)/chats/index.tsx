import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { fetchConversations, type ConversationSummary } from '@/lib/dating-api';
import { EmptyState } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function ChatsListScreen() {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadConversations = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchConversations();
      setConversations(data);
    } catch {
      setConversations([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.heading}>Chats</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.conversationId}
          contentContainerStyle={conversations.length === 0 ? styles.emptyContainer : styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadConversations(true)}
              tintColor={colors.accentPrimary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<MessageCircle size={32} color={colors.textMuted} />}
              title="No conversations yet"
              description="Private chats open only after a mutual match."
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => router.push(`/(tabs)/chats/${item.conversationId}`)}
            >
              <View style={styles.avatar}>
                {item.peerPrimaryPhotoUrl ? (
                  <Image
                    source={{ uri: item.peerPrimaryPhotoUrl }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    contentPosition="top"
                  />
                ) : (
                  <Text style={styles.avatarText}>
                    {item.peerDisplayName.slice(0, 2).toUpperCase()}
                  </Text>
                )}
              </View>
              <View style={styles.rowCopy}>
                <Text style={styles.rowName} numberOfLines={1}>
                  {item.peerDisplayName}
                </Text>
                <Text style={styles.rowPreview} numberOfLines={1}>
                  {item.lastMessagePreview || 'Say hello'}
                </Text>
              </View>
              {item.unreadCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.unreadCount}</Text>
                </View>
              ) : null}
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  heading: { fontSize: typography.sizeXl, fontWeight: '700', color: colors.textPrimary },
  center: { flex: 1, justifyContent: 'center' },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  list: { paddingVertical: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: typography.sizeSm, fontWeight: '700', color: colors.textMuted },
  rowCopy: { flex: 1, gap: 2 },
  rowName: { fontSize: typography.sizeBase, fontWeight: '600', color: colors.textPrimary },
  rowPreview: { fontSize: typography.sizeSm, color: colors.textSecondary },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: radius.full,
    backgroundColor: colors.accentPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.white, fontVariant: ['tabular-nums'] },
});
