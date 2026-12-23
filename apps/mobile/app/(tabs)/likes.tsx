import React, { useCallback, useRef, useState } from 'react';
import {
  AppState,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  fetchReceivedLikes,
  likeBackReceived,
  passReceived,
  type ReceivedLikeItem,
} from '@/lib/dating-api';
import { formatProgramme } from '@/lib/formatters';
import { PixelEmptyStateArt, PixelLoadingIdentity } from '@/components/brand';
import {
  BottomSheetModal,
  EmptyState,
  GradientFade,
  PortraitFrame,
  PrimaryButton,
  useToast,
} from '@/components/ui';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

export default function LikesTab() {
  const router = useRouter();
  const { showToast } = useToast();

  const [likes, setLikes] = useState<ReceivedLikeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<ReceivedLikeItem | null>(null);
  const hasLoadedRef = useRef(false);

  const loadLikes = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
    if (mode === 'refresh') setRefreshing(true);
    else if (mode === 'initial' && !hasLoadedRef.current) setLoading(true);
    try {
      const data = await fetchReceivedLikes();
      setLikes(data);
      hasLoadedRef.current = true;
    } catch {
      if (mode === 'initial' && !hasLoadedRef.current) setLikes([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refresh immediately when switching to Likes AND keep live while focused
  useFocusEffect(
    useCallback(() => {
      void loadLikes(hasLoadedRef.current ? 'silent' : 'initial');
      const timer = setInterval(() => {
        if (AppState.currentState === 'active') {
          void loadLikes('silent');
        }
      }, 12000);
      return () => clearInterval(timer);
    }, [loadLikes]),
  );

  const handleMatch = async (item: ReceivedLikeItem) => {
    setSelected(null);
    setLikes((prev) => prev.filter((l) => l.likeId !== item.likeId));
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const res = await likeBackReceived(item.likeId);
      if (res.isMutualMatch) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast({
          message: `Matched with ${item.displayName}`,
          tone: 'match',
          actionLabel: res.conversationId ? 'Chat' : undefined,
          onAction: res.conversationId
            ? () =>
                router.push({
                  pathname: '/(tabs)/chats/[conversationId]',
                  params: {
                    conversationId: res.conversationId!,
                    peerName: item.displayName,
                    ...(item.primaryPhotoUrl ? { peerPhoto: item.primaryPhotoUrl } : {}),
                  },
                })
            : undefined,
          durationMs: 3200,
        });
      }
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Could not match',
        tone: 'error',
      });
      void loadLikes();
    }
  };

  const handlePass = async (item: ReceivedLikeItem) => {
    setSelected(null);
    setLikes((prev) => prev.filter((l) => l.likeId !== item.likeId));
    void Haptics.selectionAsync();
    try {
      await passReceived(item.likeId);
    } catch {
      showToast({ message: 'Could not pass', tone: 'error' });
      void loadLikes();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.heading}>Likes</Text>
        {likes.length > 0 ? <Text style={styles.count}>{likes.length}</Text> : null}
      </View>

      {loading ? (
        <View style={styles.center}>
          <PixelLoadingIdentity size="md" label="Loading likes" />
        </View>
      ) : (
        <FlatList
          data={likes}
          keyExtractor={(item) => item.likeId}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={likes.length === 0 ? styles.emptyContainer : styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadLikes('refresh')}
              tintColor={colors.textSecondary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              art={<PixelEmptyStateArt preset="no-incoming-likes" />}
              title="No likes yet"
              description="When someone likes you, they appear here."
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
              onPress={() => {
                void Haptics.selectionAsync();
                setSelected(item);
              }}
            >
              <View style={styles.tileFrame}>
                <PortraitFrame
                  photos={
                    item.primaryPhotoUrl ? [{ id: item.likeId, url: item.primaryPhotoUrl }] : []
                  }
                  initials={item.displayName}
                  borderRadius={radius.md}
                />
                <GradientFade height={110} />
                <View style={styles.tileLabel}>
                  <Text style={styles.tileName} numberOfLines={1}>
                    {item.displayName}
                    {item.age ? `, ${item.age}` : ''}
                  </Text>
                </View>
              </View>
            </Pressable>
          )}
        />
      )}

      {selected && (
        <BottomSheetModal
          visible
          onClose={() => setSelected(null)}
          title={`${selected.displayName}${selected.age ? `, ${selected.age}` : ''}`}
          subtitle={formatProgramme(selected.programmeFamily) || undefined}
          footer={
            <View style={styles.sheetActions}>
              <PrimaryButton
                label="Pass"
                variant="secondary"
                onPress={() => void handlePass(selected)}
                style={styles.flex}
              />
              <PrimaryButton
                label="Match"
                onPress={() => void handleMatch(selected)}
                style={styles.flex}
              />
            </View>
          }
        >
          <PortraitFrame
            photos={
              selected.primaryPhotoUrl ? [{ id: selected.likeId, url: selected.primaryPhotoUrl }] : []
            }
            initials={selected.displayName}
          />
        </BottomSheetModal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  heading: {
    fontFamily: fonts.bold,
    fontSize: typography.size2xl,
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  count: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeSm,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm + 2 },
  row: { gap: spacing.sm + 2 },
  tile: { flex: 1, maxWidth: '48.8%' },
  tilePressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  tileFrame: {
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    position: 'relative',
  },
  tileLabel: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
  },
  tileName: {
    fontFamily: fonts.semiBold,
    fontSize: typography.sizeBase,
    color: colors.white,
  },
  sheetActions: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
