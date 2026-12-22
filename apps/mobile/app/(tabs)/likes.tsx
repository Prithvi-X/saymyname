import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  FlatList,
  PanResponder,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Heart } from 'lucide-react-native';
import {
  fetchReceivedLikes,
  likeBackReceived,
  passReceived,
  type ReceivedLikeItem,
} from '@/lib/dating-api';
import { EmptyState, PortraitFrame, PrimaryButton, SurfaceCard } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme/tokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const LIKE_SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;

function SwipeableLikeCard({
  item,
  onMatch,
  onPass,
}: {
  item: ReceivedLikeItem;
  onMatch: (item: ReceivedLikeItem) => void;
  onPass: (item: ReceivedLikeItem) => void;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const locked = useRef(false);

  const animateOut = useCallback(
    (direction: 'right' | 'left') => {
      if (locked.current) return;
      locked.current = true;
      void Haptics.impactAsync(
        direction === 'right'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light,
      );
      Animated.timing(translateX, {
        toValue: direction === 'right' ? SCREEN_WIDTH * 1.2 : -SCREEN_WIDTH * 1.2,
        duration: 180,
        useNativeDriver: true,
      }).start(() => {
        if (direction === 'right') onMatch(item);
        else onPass(item);
      });
    },
    [item, onMatch, onPass, translateX],
  );

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !locked.current && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => {
          translateX.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx > LIKE_SWIPE_THRESHOLD || g.vx > 0.7) animateOut('right');
          else if (g.dx < -LIKE_SWIPE_THRESHOLD || g.vx < -0.7) animateOut('left');
          else {
            Animated.spring(translateX, {
              toValue: 0,
              friction: 6,
              tension: 65,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateX, {
            toValue: 0,
            friction: 6,
            tension: 65,
            useNativeDriver: true,
          }).start();
        },
      }),
    [animateOut, translateX],
  );

  const rotate = translateX.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  const matchOpacity = translateX.interpolate({
    inputRange: [20, LIKE_SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const passOpacity = translateX.interpolate({
    inputRange: [-LIKE_SWIPE_THRESHOLD, -20],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      {...pan.panHandlers}
      style={{ transform: [{ translateX }, { rotate }] }}
    >
      <SurfaceCard padding="none">
        <View style={styles.portraitWrap}>
          <PortraitFrame
            photos={item.primaryPhotoUrl ? [{ id: item.likeId, url: item.primaryPhotoUrl }] : []}
            initials={item.displayName}
            borderRadius={0}
          />
          <Animated.View style={[styles.stamp, styles.stampMatch, { opacity: matchOpacity }]}>
            <Text style={styles.stampMatchText}>MATCH</Text>
          </Animated.View>
          <Animated.View style={[styles.stamp, styles.stampPass, { opacity: passOpacity }]}>
            <Text style={styles.stampPassText}>PASS</Text>
          </Animated.View>
        </View>
        <View style={styles.metaBlock}>
          <Text style={styles.name}>
            {item.displayName}
            {item.age ? `, ${item.age}` : ''}
          </Text>
          {item.programmeFamily ? (
            <Text style={styles.sub}>{item.programmeFamily.replace(/_/g, ' ')}</Text>
          ) : null}
          <Text style={styles.hint}>Swipe right to match · Swipe left to pass</Text>
          <View style={styles.actions}>
            <PrimaryButton
              label="Pass"
              variant="secondary"
              onPress={() => animateOut('left')}
              style={styles.flex}
            />
            <PrimaryButton
              label="Match"
              onPress={() => animateOut('right')}
              style={styles.flex}
            />
          </View>
        </View>
      </SurfaceCard>
    </Animated.View>
  );
}

export default function LikesTab() {
  const router = useRouter();
  const [likes, setLikes] = useState<ReceivedLikeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadLikes = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchReceivedLikes();
      setLikes(data);
    } catch {
      setLikes([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadLikes();
  }, [loadLikes]);

  const handleLikeBack = useCallback(
    async (item: ReceivedLikeItem) => {
      setLikes((prev) => prev.filter((l) => l.likeId !== item.likeId));
      try {
        const res = await likeBackReceived(item.likeId);
        if (res.isMutualMatch) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          Alert.alert("It's a match", `You matched with ${item.displayName}.`, [
            res.conversationId
              ? {
                  text: 'Open Chat',
                  onPress: () => router.push(`/(tabs)/chats/${res.conversationId}`),
                }
              : { text: 'OK' },
            { text: 'Keep browsing', style: 'cancel' },
          ]);
        }
      } catch (err) {
        Alert.alert('Could not like back', err instanceof Error ? err.message : 'Please try again.');
        void loadLikes();
      }
    },
    [loadLikes, router],
  );

  const handlePass = useCallback(
    async (item: ReceivedLikeItem) => {
      setLikes((prev) => prev.filter((l) => l.likeId !== item.likeId));
      try {
        await passReceived(item.likeId);
      } catch (err) {
        Alert.alert('Could not pass', err instanceof Error ? err.message : 'Please try again.');
        void loadLikes();
      }
    },
    [loadLikes],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.heading}>Likes</Text>
        <Text style={styles.count}>{likes.length}</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : (
        <FlatList
          data={likes}
          keyExtractor={(item) => item.likeId}
          contentContainerStyle={likes.length === 0 ? styles.emptyContainer : styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadLikes(true)}
              tintColor={colors.accentPrimary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Heart size={32} color={colors.textMuted} />}
              title="No new likes yet"
              description="When someone likes your profile, swipe right to match back."
            />
          }
          renderItem={({ item }) => (
            <SwipeableLikeCard
              item={item}
              onMatch={(target) => void handleLikeBack(target)}
              onPass={(target) => void handlePass(target)}
            />
          )}
        />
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
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  heading: { fontSize: typography.sizeXl, fontWeight: '700', color: colors.textPrimary },
  count: { fontSize: typography.sizeSm, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  center: { flex: 1, justifyContent: 'center' },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  list: { padding: spacing.lg, gap: spacing.lg },
  portraitWrap: { position: 'relative' },
  stamp: {
    position: 'absolute',
    top: 24,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 3,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(11, 13, 16, 0.45)',
  },
  stampMatch: { left: 16, borderColor: colors.accentRose, transform: [{ rotate: '-12deg' }] },
  stampMatchText: { fontSize: 22, fontWeight: '800', color: colors.accentRose, letterSpacing: 1.5 },
  stampPass: { right: 16, borderColor: colors.danger, transform: [{ rotate: '12deg' }] },
  stampPassText: { fontSize: 22, fontWeight: '800', color: colors.danger, letterSpacing: 1.5 },
  metaBlock: { padding: spacing.lg, gap: spacing.xs + 2 },
  name: { fontSize: typography.sizeLg, fontWeight: '600', color: colors.textPrimary },
  sub: { fontSize: typography.sizeSm, color: colors.textSecondary },
  hint: { fontSize: typography.sizeXs, color: colors.textMuted, marginTop: 2 },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  flex: { flex: 1 },
});
