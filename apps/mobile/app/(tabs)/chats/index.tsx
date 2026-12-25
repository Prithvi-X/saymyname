import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  FlatList,
  Platform,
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
import { Flag, ShieldAlert, UserX } from 'lucide-react-native';
import { useBadges } from '@/lib/badges-context';
import {
  blockProfile,
  fetchConversations,
  fetchMatches,
  reportProfile,
  unmatchPeer,
  type ConversationSummary,
  type MatchSummary,
} from '@/lib/dating-api';
import { fetchMyProfile } from '@/lib/member-api';
import { formatRelativeTime } from '@/lib/formatters';
import { PixelEmptyStateArt, PixelLoadingIdentity } from '@/components/brand';
import { ActionSheet, EmptyState, SegmentedControl, useToast } from '@/components/ui';
import { colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

type ChatFilter = 'recent' | 'unread' | 'nearby';

function normalizePlace(v?: string | null): string {
  return (v || '').trim().toLowerCase();
}

export default function ChatsListScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { refreshBadges } = useBadges();

  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<ChatFilter>('recent');
  const [viewerLocation, setViewerLocation] = useState<{ city: string; state: string }>({
    city: '',
    state: '',
  });
  const [activeMatchMenu, setActiveMatchMenu] = useState<MatchSummary | null>(null);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    void fetchMyProfile()
      .then((me) => {
        setViewerLocation({
          city: normalizePlace(me.locationCity),
          state: normalizePlace(me.locationState),
        });
      })
      .catch(() => undefined);
  }, []);

  const displayedConversations = useMemo(() => {
    if (filter === 'unread') {
      return conversations.filter((c) => c.unreadCount > 0);
    }
    if (filter === 'nearby') {
      const score = (c: ConversationSummary) => {
        const pc = normalizePlace(c.peerCity);
        const ps = normalizePlace(c.peerState);
        if (viewerLocation.city && pc && pc === viewerLocation.city) return 2;
        if (viewerLocation.state && ps && ps === viewerLocation.state) return 1;
        return 0;
      };
      return [...conversations].sort((a, b) => {
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
        return (
          new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime()
        );
      });
    }
    return conversations;
  }, [conversations, filter, viewerLocation]);

  const loadAll = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
    if (mode === 'refresh') setRefreshing(true);
    else if (mode === 'initial' && !hasLoadedRef.current) setLoading(true);
    try {
      const [matchData, convData] = await Promise.all([
        fetchMatches().catch(() => null),
        fetchConversations().catch(() => null),
      ]);
      if (matchData) setMatches(matchData);
      if (convData) setConversations(convData);
      hasLoadedRef.current = true;
      void refreshBadges();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshBadges]);

  useFocusEffect(
    useCallback(() => {
      void loadAll(hasLoadedRef.current ? 'silent' : 'initial');
      const timer = setInterval(() => {
        if (AppState.currentState === 'active') {
          void loadAll('silent');
        }
      }, 10000);
      return () => clearInterval(timer);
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

      {!loading && conversations.length > 0 ? (
        <View style={styles.filterWrap}>
          <SegmentedControl<ChatFilter>
            options={[
              { value: 'recent', label: 'Recent' },
              { value: 'unread', label: 'Unread' },
              { value: 'nearby', label: 'Nearby' },
            ]}
            value={filter}
            onChange={setFilter}
          />
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <PixelLoadingIdentity size="md" label="Loading conversations" />
        </View>
      ) : (
        <FlatList
          data={displayedConversations}
          keyExtractor={(item) => item.conversationId}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          contentContainerStyle={
            displayedConversations.length === 0 && matches.length === 0
              ? styles.emptyContainer
              : styles.list
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadAll('refresh')}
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
                                recyclingKey={m.matchId}
                                cachePolicy="memory-disk"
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
            filter === 'unread' ? (
              <EmptyState
                art={<PixelEmptyStateArt preset="no-conversations" />}
                title="All caught up"
                description="No unread messages right now."
              />
            ) : matches.length === 0 ? (
              <EmptyState
                art={<PixelEmptyStateArt preset="no-conversations" />}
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
                    recyclingKey={item.conversationId}
                    cachePolicy="memory-disk"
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
                  {item.unreadCount > 0 ? (
                    <View
                      style={styles.unreadDotsRow}
                      accessibilityLabel={`${item.unreadCount} unread message${item.unreadCount === 1 ? '' : 's'}`}
                    >
                      <View style={styles.unreadDot} />
                      {item.unreadCount >= 2 ? <View style={styles.unreadDot} /> : null}
                      {item.unreadCount >= 3 ? (
                        <View style={[styles.unreadDot, styles.unreadDotMore]} />
                      ) : null}
                    </View>
                  ) : null}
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
  heading: { fontFamily: fonts.bold, fontSize: typography.size2xl, color: colors.textPrimary, letterSpacing: -0.4 },
  filterWrap: { paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  list: { paddingBottom: spacing.xl },

  matchesSection: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  sectionLabel: {
    fontFamily: fonts.semiBold,
    fontSize: typography.sizeXs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    paddingHorizontal: spacing.xl,
  },
  sectionLabelMessages: {
    fontFamily: fonts.semiBold,
    fontSize: typography.sizeXs,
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
    borderColor: signalColors.signalRose,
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
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textPrimary,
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
  avatarText: { fontFamily: fonts.bold, fontSize: typography.sizeSm, color: colors.textMuted },
  rowCopy: { flex: 1, gap: 3 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  rowName: { fontFamily: fonts.semiBold, fontSize: typography.sizeBase, color: colors.textPrimary, flex: 1 },
  timeText: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  rowPreview: { fontFamily: fonts.regular, fontSize: typography.sizeSm, color: colors.textSecondary, flex: 1 },
  rowPreviewUnread: { fontFamily: fonts.medium, color: colors.textPrimary },
  unreadDotsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  unreadDot: { width: 7, height: 7, borderRadius: 1.5, backgroundColor: colors.accentRose },
  unreadDotMore: { backgroundColor: signalColors.signalCyan },
});
