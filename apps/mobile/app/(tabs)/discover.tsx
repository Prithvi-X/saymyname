import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronUp, Compass, Heart, MoreVertical, ShieldCheck, X } from 'lucide-react-native';
import {
  blockProfile,
  fetchDiscoverCandidates,
  reportProfile,
  saveDiscoverySetup,
  sendLike,
  sendPass,
  type DiscoverCandidate,
} from '@/lib/dating-api';
import {
  BottomSheetModal,
  EmptyState,
  PortraitFrame,
  PrimaryButton,
  SegmentedControl,
  SurfaceCard,
} from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme/tokens';

type Gender = 'WOMAN' | 'MAN' | 'NON_BINARY';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.28;
const SWIPE_OUT_DISTANCE = SCREEN_WIDTH * 1.35;

const PROGRAMME_LABELS: Record<string, string> = {
  data_science_applications: 'BS in Data Science',
  electronic_systems: 'BS in Electronic Systems',
  aeronautics_space: 'BS in Aeronautics & Space',
  management_data_science: 'BS in Management & Data Science',
};

function formatProgramme(raw?: string | null): string {
  if (!raw) return '';
  return PROGRAMME_LABELS[raw] || raw.replace(/_/g, ' ');
}

function formatIntention(raw?: string | null): string {
  if (!raw) return '';
  return raw.replace(/_/g, ' ').toLowerCase();
}

export default function DiscoverTab() {
  const router = useRouter();
  const [candidates, setCandidates] = useState<DiscoverCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [matchBanner, setMatchBanner] = useState<{
    name: string;
    conversationId?: string | null;
  } | null>(null);

  const [setupGender, setSetupGender] = useState<Gender>('WOMAN');
  const [setupInterested, setSetupInterested] = useState<Gender[]>(['MAN']);
  const [savingSetup, setSavingSetup] = useState(false);

  const position = useRef(new Animated.ValueXY()).current;
  const actingRef = useRef(false);
  const candidatesRef = useRef<DiscoverCandidate[]>([]);
  candidatesRef.current = candidates;

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const feed = await fetchDiscoverCandidates();
      if (feed.state === 'DISCOVERY_PROFILE_INCOMPLETE') {
        setNeedsSetup(true);
        setCandidates([]);
      } else {
        setNeedsSetup(false);
        setCandidates(feed.candidates);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Discover right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCandidates();
  }, [loadCandidates]);

  // Prefetch next 3 candidate photos for instant zero-flicker deck transitions
  useEffect(() => {
    const urls = candidates
      .slice(1, 4)
      .flatMap((c) => c.photos.slice(0, 2).map((p) => p.url))
      .filter(Boolean);
    if (urls.length > 0) {
      void Image.prefetch(urls).catch(() => undefined);
    }
  }, [candidates]);

  const resetPosition = useCallback(() => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      friction: 6,
      tension: 65,
      useNativeDriver: true,
    }).start();
  }, [position]);

  const commitSwipe = useCallback(
    (direction: 'like' | 'pass') => {
      const current = candidatesRef.current[0];
      if (!current || actingRef.current) return;
      actingRef.current = true;
      setProfileOpen(false);

      if (direction === 'like') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      const toX = direction === 'like' ? SWIPE_OUT_DISTANCE : -SWIPE_OUT_DISTANCE;
      Animated.timing(position, {
        toValue: { x: toX, y: 24 },
        duration: 210,
        useNativeDriver: true,
      }).start(() => {
        position.setValue({ x: 0, y: 0 });
        setCandidates((prev) => prev.slice(1));
        actingRef.current = false;

        if (direction === 'like') {
          void sendLike(current.profileId).then(
            (res) => {
              if (res?.isMutualMatch) {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setMatchBanner({
                  name: current.displayName,
                  conversationId: res.conversationId,
                });
              }
            },
            (err: unknown) => {
              Alert.alert('Could not send like', err instanceof Error ? err.message : 'Try again.');
            },
          );
        } else {
          void sendPass(current.profileId).catch((err: unknown) => {
            Alert.alert('Could not pass', err instanceof Error ? err.message : 'Try again.');
          });
        }
      });
    },
    [position],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          !actingRef.current &&
          (Math.abs(gesture.dx) > 10 || (gesture.dy < -14 && Math.abs(gesture.dy) > Math.abs(gesture.dx))),
        onPanResponderMove: (_, gesture) => {
          if (Math.abs(gesture.dx) >= Math.abs(gesture.dy)) {
            position.setValue({ x: gesture.dx, y: gesture.dy * 0.25 });
          } else if (gesture.dy < 0) {
            position.setValue({ x: 0, y: Math.max(gesture.dy * 0.45, -120) });
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx > SWIPE_THRESHOLD || gesture.vx > 0.75) {
            commitSwipe('like');
          } else if (gesture.dx < -SWIPE_THRESHOLD || gesture.vx < -0.75) {
            commitSwipe('pass');
          } else if (gesture.dy < -75 || gesture.vy < -0.7) {
            resetPosition();
            void Haptics.selectionAsync();
            setProfileOpen(true);
          } else {
            resetPosition();
          }
        },
        onPanResponderTerminate: () => {
          resetPosition();
        },
      }),
    [commitSwipe, position, resetPosition],
  );

  const current = candidates[0] ?? null;
  const nextCard = candidates[1] ?? null;

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-14deg', '0deg', '14deg'],
    extrapolate: 'clamp',
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [20, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const passOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, -20],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const infoOpacity = position.y.interpolate({
    inputRange: [-90, -25],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const nextScale = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: [1, 0.94, 1],
    extrapolate: 'clamp',
  });

  const handleSafetyMenu = () => {
    if (!current) return;
    Alert.alert(current.displayName, 'Safety options', [
      {
        text: 'Report profile',
        onPress: () => {
          void reportProfile(current.profileId, 'inappropriate_content', 'Reported from Discover').then(
            () => {
              Alert.alert('Reported', 'Thank you. Our team will review this profile.');
              commitSwipe('pass');
            },
            (err: unknown) => {
              Alert.alert('Report failed', err instanceof Error ? err.message : 'Try again.');
            },
          );
        },
      },
      {
        text: 'Block',
        style: 'destructive',
        onPress: () => {
          void blockProfile(current.profileId).then(
            () => {
              position.setValue({ x: 0, y: 0 });
              setCandidates((prev) => prev.slice(1));
            },
            (err: unknown) => {
              Alert.alert('Block failed', err instanceof Error ? err.message : 'Try again.');
            },
          );
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const toggleInterested = (g: Gender) => {
    setSetupInterested((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g],
    );
  };

  const handleSaveSetup = async () => {
    if (setupInterested.length === 0) {
      Alert.alert('Select at least one option', 'Choose who you would like to see in Discover.');
      return;
    }
    setSavingSetup(true);
    try {
      await saveDiscoverySetup({ gender: setupGender, interestedIn: setupInterested });
      await loadCandidates();
    } catch (err) {
      Alert.alert('Could not save preferences', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSavingSetup(false);
    }
  };

  const metadataLine = current
    ? [
        formatProgramme(current.programmeFamily),
        current.termOrYear,
        [current.locationCity, current.locationState].filter(Boolean).join(', '),
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.heading}>Discover</Text>
        {current ? (
          <Pressable
            onPress={handleSafetyMenu}
            style={styles.topIconBtn}
            accessibilityRole="button"
            accessibilityLabel="Safety options"
          >
            <MoreVertical size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : needsSetup ? (
        <ScrollView contentContainerStyle={styles.setupWrap}>
          <SurfaceCard padding="lg" style={styles.setupCard}>
            <Text style={styles.setupTitle}>Finish matching setup</Text>
            <Text style={styles.setupBody}>
              Only people who also want to see you will appear in Discover.
            </Text>
            <View style={styles.group}>
              <Text style={styles.groupLabel}>I am</Text>
              <SegmentedControl<Gender>
                options={[
                  { value: 'WOMAN', label: 'Woman' },
                  { value: 'MAN', label: 'Man' },
                  { value: 'NON_BINARY', label: 'Non-binary' },
                ]}
                value={setupGender}
                onChange={setSetupGender}
              />
            </View>
            <View style={styles.group}>
              <Text style={styles.groupLabel}>Show me</Text>
              <View style={styles.chipRow}>
                {(['WOMAN', 'MAN', 'NON_BINARY'] as Gender[]).map((g) => {
                  const selected = setupInterested.includes(g);
                  const label = g === 'WOMAN' ? 'Women' : g === 'MAN' ? 'Men' : 'Non-binary';
                  return (
                    <Pressable
                      key={g}
                      onPress={() => toggleInterested(g)}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <PrimaryButton label="Start Discovering" onPress={handleSaveSetup} loading={savingSetup} />
          </SurfaceCard>
        </ScrollView>
      ) : error ? (
        <View style={styles.center}>
          <EmptyState
            icon={<Compass size={32} color={colors.textMuted} />}
            title="Could not load Discover"
            description={error}
            actionLabel="Retry"
            onAction={() => void loadCandidates()}
          />
        </View>
      ) : !current ? (
        <View style={styles.center}>
          <EmptyState
            icon={<Compass size={32} color={colors.textMuted} />}
            title="You are all caught up"
            description="No more verified profiles match your filters right now. Check back soon."
            actionLabel="Refresh"
            onAction={() => void loadCandidates()}
          />
        </View>
      ) : (
        <View style={styles.deckArea}>
          <View style={styles.deckStack}>
            {/* Next card peeking underneath */}
            {nextCard ? (
              <Animated.View
                key={nextCard.profileId}
                style={[styles.cardLayer, { transform: [{ scale: nextScale }] }]}
                pointerEvents="none"
              >
                <View style={styles.deckCard}>
                  <PortraitFrame
                    photos={nextCard.photos}
                    initials={nextCard.displayName}
                    borderRadius={radius.lg}
                    style={styles.fullPortrait}
                  />
                  <View style={styles.bottomOverlay}>
                    <Text style={styles.overlayName} numberOfLines={1}>
                      {nextCard.displayName}
                      {nextCard.age ? `, ${nextCard.age}` : ''}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            ) : null}

            {/* Active swipeable card */}
            <Animated.View
              key={current.profileId}
              {...panResponder.panHandlers}
              style={[
                styles.cardLayer,
                {
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                    { rotate },
                  ],
                },
              ]}
            >
              <View style={styles.deckCard}>
                <PortraitFrame
                  photos={current.photos}
                  initials={current.displayName}
                  borderRadius={radius.lg}
                  style={styles.fullPortrait}
                />

                {/* LIKE / PASS stamps while dragging */}
                <Animated.View style={[styles.stamp, styles.stampLike, { opacity: likeOpacity }]}>
                  <Text style={styles.stampLikeText}>LIKE</Text>
                </Animated.View>
                <Animated.View style={[styles.stamp, styles.stampPass, { opacity: passOpacity }]}>
                  <Text style={styles.stampPassText}>PASS</Text>
                </Animated.View>
                <Animated.View style={[styles.stamp, styles.stampInfo, { opacity: infoOpacity }]}>
                  <Text style={styles.stampInfoText}>DETAILS ↑</Text>
                </Animated.View>

                {/* Crisp info overlay anchored cleanly at bottom of card */}
                <Pressable
                  style={styles.bottomOverlay}
                  onPress={() => setProfileOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="View full profile"
                >
                  <View style={styles.overlayTopRow}>
                    <View style={styles.overlayNameWrap}>
                      <Text style={styles.overlayName} numberOfLines={1}>
                        {current.displayName}
                        {current.age ? `, ${current.age}` : ''}
                      </Text>
                      <ShieldCheck size={18} color={colors.success} />
                    </View>
                    <View style={styles.expandChip}>
                      <ChevronUp size={18} color={colors.white} />
                    </View>
                  </View>

                  {metadataLine ? (
                    <Text style={styles.overlayMeta} numberOfLines={1}>
                      {metadataLine}
                    </Text>
                  ) : null}

                  {current.intention ? (
                    <Text style={styles.overlaySub} numberOfLines={1}>
                      Looking for {formatIntention(current.intention)}
                    </Text>
                  ) : null}
                </Pressable>
              </View>
            </Animated.View>
          </View>

          {/* Floating circular action bar (Pass · View Full Profile · Like) */}
          <View style={styles.floatingBar}>
            <Pressable
              onPress={() => commitSwipe('pass')}
              style={({ pressed }) => [styles.circleBtn, styles.passCircle, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Pass"
            >
              <X size={28} color={colors.danger} />
            </Pressable>

            <Pressable
              onPress={() => setProfileOpen(true)}
              style={({ pressed }) => [styles.smallCircleBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="View full profile"
            >
              <ChevronUp size={20} color={colors.textPrimary} />
            </Pressable>

            <Pressable
              onPress={() => commitSwipe('like')}
              style={({ pressed }) => [styles.circleBtn, styles.likeCircle, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Like"
            >
              <Heart size={28} color={colors.accentRose} fill={colors.accentRose} />
            </Pressable>
          </View>
        </View>
      )}

      {/* Full Profile Modal Sheet */}
      {current && (
        <BottomSheetModal
          visible={profileOpen}
          onClose={() => setProfileOpen(false)}
          title={`${current.displayName}${current.age ? `, ${current.age}` : ''}`}
          subtitle={metadataLine || undefined}
          footer={
            <View style={styles.modalFooter}>
              <Pressable onPress={handleSafetyMenu} style={styles.footerMuted}>
                <Text style={styles.footerMutedText}>Report / Block</Text>
              </Pressable>
              <View style={styles.footerActions}>
                <PrimaryButton label="Pass" variant="secondary" onPress={() => commitSwipe('pass')} />
                <PrimaryButton label="Like" onPress={() => commitSwipe('like')} />
              </View>
            </View>
          }
        >
          <PortraitFrame photos={current.photos} initials={current.displayName} />
          {current.intention ? (
            <Text style={styles.intentionLine}>
              Looking for {formatIntention(current.intention)}
            </Text>
          ) : null}
          {current.bio ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>
              <Text style={styles.bio}>{current.bio}</Text>
            </View>
          ) : null}
          {current.prompts.map((p, idx) => (
            <View key={p.id || String(idx)} style={styles.promptBlock}>
              <Text style={styles.promptQuestion}>{p.question}</Text>
              <Text style={styles.promptAnswer}>{p.answer}</Text>
            </View>
          ))}
          {current.interests.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Interests</Text>
              <View style={styles.chipRow}>
                {current.interests.map((tag) => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </BottomSheetModal>
      )}

      {/* Match Celebration Sheet */}
      <BottomSheetModal
        visible={Boolean(matchBanner)}
        onClose={() => setMatchBanner(null)}
        title="It's a match"
        subtitle={`You and ${matchBanner?.name ?? ''} liked each other.`}
      >
        <Text style={styles.bio}>
          You can now send a private message. Calls, games, and dates always stay opt-in.
        </Text>
        <View style={styles.matchButtons}>
          {matchBanner?.conversationId ? (
            <PrimaryButton
              label="Send a Message"
              onPress={() => {
                const convId = matchBanner.conversationId;
                setMatchBanner(null);
                if (convId) router.push(`/(tabs)/chats/${convId}`);
              }}
            />
          ) : null}
          <PrimaryButton
            label="Keep Swiping"
            variant="secondary"
            onPress={() => setMatchBanner(null)}
          />
        </View>
      </BottomSheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  heading: { fontSize: typography.sizeXl, fontWeight: '700', color: colors.textPrimary },
  topIconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, justifyContent: 'center' },

  deckArea: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    justifyContent: 'space-between',
  },
  deckStack: {
    flex: 1,
    position: 'relative',
  },
  cardLayer: {
    ...StyleSheet.absoluteFill,
  },
  deckCard: {
    flex: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  fullPortrait: {
    flex: 1,
    aspectRatio: undefined,
  },
  stamp: {
    position: 'absolute',
    top: 38,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 3,
    borderRadius: radius.sm,
  },
  stampLike: {
    left: 20,
    borderColor: colors.accentRose,
    transform: [{ rotate: '-14deg' }],
    backgroundColor: 'rgba(11, 13, 16, 0.35)',
  },
  stampLikeText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.accentRose,
    letterSpacing: 2,
  },
  stampPass: {
    right: 20,
    borderColor: colors.danger,
    transform: [{ rotate: '14deg' }],
    backgroundColor: 'rgba(11, 13, 16, 0.35)',
  },
  stampPassText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.danger,
    letterSpacing: 2,
  },
  stampInfo: {
    alignSelf: 'center',
    top: undefined,
    bottom: 150,
    left: undefined,
    borderColor: colors.accentPrimary,
    backgroundColor: 'rgba(11, 13, 16, 0.55)',
  },
  stampInfoText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 1.5,
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing.lg,
    backgroundColor: 'rgba(11, 13, 16, 0.72)',
    gap: 3,
  },
  overlayTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  overlayNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    flex: 1,
  },
  overlayName: {
    fontSize: typography.size2xl,
    fontWeight: '700',
    color: colors.white,
  },
  overlayMeta: {
    fontSize: typography.sizeSm,
    color: colors.textPrimary,
    opacity: 0.9,
  },
  overlaySub: {
    fontSize: typography.sizeXs,
    color: colors.textSecondary,
  },
  expandChip: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  floatingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingTop: spacing.md,
  },
  circleBtn: {
    width: 62,
    height: 62,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  passCircle: {
    backgroundColor: colors.surface,
    borderColor: 'rgba(232, 113, 113, 0.45)',
  },
  likeCircle: {
    backgroundColor: colors.surface,
    borderColor: 'rgba(232, 122, 159, 0.55)',
  },
  smallCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.93 }],
    opacity: 0.85,
  },

  section: { gap: spacing.sm },
  sectionTitle: { fontSize: typography.sizeSm, fontWeight: '600', color: colors.textSecondary },
  intentionLine: { fontSize: typography.sizeSm, color: colors.textSecondary },
  bio: { fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: typography.lineHeightBase },
  promptBlock: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  promptQuestion: { fontSize: typography.sizeXs, color: colors.textMuted, fontWeight: '500' },
  promptAnswer: { fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: 22 },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  footerMuted: { paddingVertical: spacing.sm },
  footerMutedText: { fontSize: typography.sizeXs, color: colors.textMuted },
  footerActions: { flexDirection: 'row', gap: spacing.sm },
  matchButtons: { gap: spacing.md },
  setupWrap: { padding: spacing.xl, flexGrow: 1, justifyContent: 'center' },
  setupCard: { gap: spacing.lg },
  setupTitle: { fontSize: typography.sizeXl, fontWeight: '700', color: colors.textPrimary },
  setupBody: { fontSize: typography.sizeSm, color: colors.textSecondary, lineHeight: typography.lineHeightSm },
  group: { gap: spacing.sm },
  groupLabel: { fontSize: typography.sizeSm, fontWeight: '500', color: colors.textSecondary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  tagText: { fontSize: typography.sizeXs, color: colors.textSecondary },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
  },
  chipSelected: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceElevated,
  },
  chipText: { fontSize: typography.sizeSm, color: colors.textSecondary },
  chipTextSelected: { color: colors.textPrimary, fontWeight: '600' },
});
