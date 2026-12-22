import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { Flag, MessageCircle, ShieldAlert, UserX } from 'lucide-react-native';
import {
  blockProfile,
  fetchConversations,
  fetchMatches,
  reportProfile,
  unmatchPeer,
  type ConversationSummary,
  type MatchSummary,
} from '@/lib/dating-api';
import { formatRelativeTime } from '@/lib/formatters';
import { ActionSheet, EmptyState, useToast } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function ChatsListScreen() {
  const router = useRouter();
  const { showToast } = useToast();

  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeMatchMenu, setActiveMatchMenu] = useState<MatchSummary | null>(null);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [matchData, convData] = await Promise.all([
        fetchMatches().catch(() => []),
        fetchConversations().catch(() => []),
      ]);
      setMatches(matchData);
      setConversations(convData);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAll(false);
    }, [loadAll]),
  );

  const openChat = (params: {
    conversationId: string;
    peerName: string;
    peerPhoto?: string | null;
    matchId?: string;
    profileId?: string;
  }) => {
    router.push({
      pathname: '/(tabs)/chats/[conversationId]',
      params: {
        conversationId: params.conversationId,
        peerName: params.peerName,
        ...(params.peerPhoto ? { peerPhoto: params.peerPhoto } : {}),
        ...(params.matchId ? { matchId: params.matchId } : {}),
        ...(params.profileId ? { profileId: params.profileId } : {}),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.heading}>Chats</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.textSecondary} />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.conversationId}
          contentContainerStyle={
            conversations.length === 0 && matches.length === 0 ? styles.emptyContainer : styles.list
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadAll(true)}
              tintColor={colors.textSecondary}
            />
          }
          ListHeaderComponent={
            matches.length > 0 ? (
              <View style={styles.matchesSection}>
                <Text style={styles.sectionLabel}>Matches</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.matchesRail}
                >
                  {matches.map((m) => {
                    const photo = m.peer.photos[0]?.url || null;
                    return (
                      <Pressable
                        key={m.matchId}
                        style={styles.matchAvatarWrap}
                        onPress={() => {
                          if (m.conversationId) {
                            openChat({
                              conversationId: m.conversationId,
                              peerName: m.peer.displayName,
                              peerPhoto: photo,
                              matchId: m.matchId,
                              profileId: m.peer.profileId,
                            });
                          }
                        }}
                        onLongPress={() => setActiveMatchMenu(m)}
                      >
                        <View style={styles.matchRing}>
                          <View style={styles.matchAvatar}>
                            {photo ? (
                              <Image
                                source={{ uri: photo }}
                                style={StyleSheet.absoluteFill}
                                contentFit="cover"
                                contentPosition="top"
                              />
                            ) : (
                              <Text style={styles.avatarText}>
                                {m.peer.displayName.slice(0, 2).toUpperCase()}
                              </Text>
                            )}
                          </View>
                        </View>
                        <Text style={styles.matchName} numberOfLines={1}>
                          {m.peer.displayName.split(' ')[0]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                {conversations.length > 0 ? (
                  <Text style={styles.sectionLabelMessages}>Messages</Text>
                ) : null}
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            matches.length === 0 ? (
              <EmptyState
                icon={<MessageCircle size={32} color={colors.textMuted} />}
                title="No messages yet"
                description="Your mutual matches appear here for 1-tap chat."
              />
            ) : undefined
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              onPress={() =>
                openChat({
                  conversationId: item.conversationId,
                  peerName: item.peerDisplayName,
                  peerPhoto: item.peerPrimaryPhotoUrl,
                  matchId: item.matchId,
                  profileId: item.peerProfileId || undefined,
                })
              }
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
                <View style={styles.rowTop}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {item.peerDisplayName}
                  </Text>
                  {item.lastMessageAt ? (
                    <Text style={styles.timeText}>{formatRelativeTime(item.lastMessageAt)}</Text>
                  ) : null}
                </View>
                <View style={styles.rowBottom}>
                  <Text
                    style={[styles.rowPreview, item.unreadCount > 0 && styles.rowPreviewUnread]}
                    numberOfLines={1}
                  >
                    {item.lastMessagePreview || 'Say hello'}
                  </Text>
                  {item.unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
                </View>
              </View>
            </Pressable>
          )}
        />
      )}

      <ActionSheet
        visible={Boolean(activeMatchMenu)}
        onClose={() => setActiveMatchMenu(null)}
        title={activeMatchMenu?.peer.displayName}
        actions={[
          {
            label: 'Unmatch',
            icon: <UserX size={18} color={colors.textSecondary} />,
            onPress: () => {
              if (!activeMatchMenu) return;
              const target = activeMatchMenu;
              void unmatchPeer(target.matchId).then(
                () => {
                  setMatches((prev) => prev.filter((m) => m.matchId !== target.matchId));
                  setConversations((prev) => prev.filter((c) => c.matchId !== target.matchId));
                  showToast({ message: 'Unmatched', tone: 'default' });
                },
                () => showToast({ message: 'Could not unmatch', tone: 'error' }),
              );
            },
          },
          {
            label: 'Report',
            icon: <Flag size={18} color={colors.textSecondary} />,
            onPress: () => {
              if (!activeMatchMenu) return;
              void reportProfile(
                activeMatchMenu.peer.profileId,
                'inappropriate_content',
                'Reported from Chats rail',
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
              if (!activeMatchMenu) return;
              const target = activeMatchMenu;
              void blockProfile(target.peer.profileId).then(
                () => {
                  setMatches((prev) => prev.filter((m) => m.matchId !== target.matchId));
                  setConversations((prev) => prev.filter((c) => c.matchId !== target.matchId));
                  showToast({ message: 'Blocked', tone: 'default' });
                },
                () => showToast({ message: 'Could not block', tone: 'error' }),
              );
            },
          },
        ]}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  heading: { fontSize: typography.size2xl, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.4 },
  center: { flex: 1, justifyContent: 'center' },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  list: { paddingBottom: spacing.xl },

  matchesSection: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: typography.sizeXs,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    paddingHorizontal: spacing.xl,
  },
  sectionLabelMessages: {
    fontSize: typography.sizeXs,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  matchesRail: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  matchAvatarWrap: {
    width: 68,
    alignItems: 'center',
    gap: 5,
  },
  matchRing: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    padding: 2,
    borderWidth: 1.5,
    borderColor: colors.accentRose,
  },
  matchAvatar: {
    flex: 1,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchName: {
    fontSize: typography.sizeXs,
    color: colors.textPrimary,
    fontWeight: '500',
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  rowPressed: {
    backgroundColor: colors.surface,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: typography.sizeSm, fontWeight: '700', color: colors.textMuted },
  rowCopy: { flex: 1, gap: 3 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  rowName: { fontSize: typography.sizeBase, fontWeight: '600', color: colors.textPrimary, flex: 1 },
  timeText: { fontSize: typography.sizeXs, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  rowPreview: { fontSize: typography.sizeSm, color: colors.textSecondary, flex: 1 },
  rowPreviewUnread: { color: colors.textPrimary, fontWeight: '500' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accentRose },
});
