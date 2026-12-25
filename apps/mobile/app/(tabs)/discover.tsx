import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ChevronUp,
  Flag,
  Heart,
  MoreHorizontal,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react-native';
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
  formatFullLocation,
  formatIntention,
  formatLevel,
  formatProgramme,
  formatShortLocation,
} from '@/lib/formatters';
import {
  ConnectionSignalArt,
  PixelEmptyStateArt,
  PixelLoadingIdentity,
  PixelSignalLockup,
  PixelSignalMark,
} from '@/components/brand';
import {
  ActionSheet,
  BottomSheetModal,
  EmptyState,
  GradientFade,
  InterestIcon,
  PortraitFrame,
  PrimaryButton,
  SegmentedControl,
  SurfaceCard,
  VerifiedSeal,
  useToast,
} from '@/components/ui';
import { colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

type Gender = 'WOMAN' | 'MAN' | 'NON_BINARY';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.26;
const SWIPE_OUT_DISTANCE = SCREEN_WIDTH * 1.35;

export default function DiscoverTab() {
  const router = useRouter();
  const { showToast } = useToast();

  const [candidates, setCandidates] = useState<DiscoverCandidate[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [lastPassed, setLastPassed] = useState<DiscoverCandidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [matchBanner, setMatchBanner] = useState<{
    name: string;
    conversationId?: string | null;
  } | null>(null);

  const [setupGender, setSetupGender] = useState<Gender>('WOMAN');
  const [setupInterested, setSetupInterested] = useState<Gender[]>(['MAN']);
  const [savingSetup, setSavingSetup] = useState(false);

  const position = useRef(new Animated.ValueXY()).current;
  const heartBurst = useRef(new Animated.Value(0)).current;
  const actingRef = useRef(false);
  const lastTapRef = useRef(0);
  const doubleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefetchedUrlsRef = useRef<Set<string>>(new Set());
  const nextCursorRef = useRef<string | null>(null);
  const loadingMoreRef = useRef(false);
  const cardWidthRef = useRef(SCREEN_WIDTH - 20);
  const cardHeightRef = useRef(500);
  const candidatesRef = useRef<DiscoverCandidate[]>([]);
  candidatesRef.current = candidates;
  const photoIndexRef = useRef(0);
  photoIndexRef.current = photoIndex;

  const loadCandidates = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const feed = await fetchDiscoverCandidates();
      if (feed.state === 'DISCOVERY_PROFILE_INCOMPLETE') {
        setNeedsSetup(true);
        setCandidates([]);
        nextCursorRef.current = null;
      } else {
        setNeedsSetup(false);
        setCandidates(feed.candidates);
        setPhotoIndex(0);
        nextCursorRef.current = feed.nextCursor ?? null;
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Unable to load Discover.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const loadMoreIfNeeded = useCallback(async () => {
    if (
      loadingMoreRef.current ||
      !nextCursorRef.current ||
      candidatesRef.current.length > 3
    ) {
      return;
    }
    loadingMoreRef.current = true;
    try {
      const feed = await fetchDiscoverCandidates(nextCursorRef.current);
      nextCursorRef.current = feed.nextCursor ?? null;
      if (feed.candidates.length > 0) {
        setCandidates((prev) => {
          const seen = new Set(prev.map((c) => c.profileId));
          const fresh = feed.candidates.filter((c) => !seen.has(c.profileId));
          return fresh.length > 0 ? [...prev, ...fresh] : prev;
        });
      }
    } catch {
      // Keep current deck intact on background pagination error
    } finally {
      loadingMoreRef.current = false;
    }
  }, []);

  useEffect(() => {
    void loadCandidates();
  }, [loadCandidates]);

  // Reload silently when returning to Discover if the deck was empty (so new bots appear immediately)
  useFocusEffect(
    useCallback(() => {
      if (!loading && candidatesRef.current.length === 0 && !needsSetup) {
        void loadCandidates(true);
      }
    }, [loadCandidates, loading, needsSetup]),
  );

  // Prefetch next 3 candidate photos for zero-flicker swiping (deduplicated to avoid redundant cache checks)
  useEffect(() => {
    const freshUrls = candidates
      .slice(1, 4)
      .flatMap((c) => c.photos.slice(0, 2).map((p) => p.url))
      .filter((url): url is string => Boolean(url) && !prefetchedUrlsRef.current.has(url));
    if (freshUrls.length > 0) {
      if (prefetchedUrlsRef.current.size > 120) {
        prefetchedUrlsRef.current.clear();
      }
      freshUrls.forEach((url) => prefetchedUrlsRef.current.add(url));
      void Image.prefetch(freshUrls, 'memory-disk').catch(() => undefined);
    }
  }, [candidates]);

  useEffect(() => {
    return () => {
      if (doubleTapTimerRef.current) {
        clearTimeout(doubleTapTimerRef.current);
        doubleTapTimerRef.current = null;
      }
    };
  }, []);

  const resetPosition = useCallback(() => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      friction: 6,
      tension: 65,
      useNativeDriver: true,
    }).start();
  }, [position]);

  const triggerHeartBurst = useCallback(() => {
    heartBurst.setValue(0);
    Animated.sequence([
      Animated.spring(heartBurst, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(heartBurst, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [heartBurst]);

  const commitSwipe = useCallback(
    (direction: 'like' | 'pass') => {
      const active = candidatesRef.current[0];
      if (!active || actingRef.current) return;
      actingRef.current = true;
      setProfileOpen(false);

      if (direction === 'like') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      const toX = direction === 'like' ? SWIPE_OUT_DISTANCE : -SWIPE_OUT_DISTANCE;
      Animated.timing(position, {
        toValue: { x: toX, y: 18 },
        duration: 190,
        useNativeDriver: true,
      }).start(() => {
        setPhotoIndex(0);
        setCandidates((prev) => prev.slice(1));
        requestAnimationFrame(() => {
          position.setValue({ x: 0, y: 0 });
          actingRef.current = false;
          void loadMoreIfNeeded();
        });

        if (direction === 'like') {
          setLastPassed(null);
          void sendLike(active.profileId).then(
            (res) => {
              if (res?.isMutualMatch) {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setMatchBanner({
                  name: active.displayName,
                  conversationId: res.conversationId,
                });
              }
            },
            (err: unknown) => {
              showToast({
                message: err instanceof Error ? err.message : 'Could not send like',
                tone: 'error',
              });
            },
          );
        } else {
          setLastPassed(active);
          void sendPass(active.profileId).catch(() => {
            showToast({ message: 'Could not pass right now', tone: 'error' });
          });
        }
      });
    },
    [loadMoreIfNeeded, position, showToast],
  );

  const handleUndoPass = useCallback(() => {
    if (!lastPassed || actingRef.current) return;
    const restore = lastPassed;
    setLastPassed(null);
    setPhotoIndex(0);
    position.setValue({ x: 0, y: 0 });
    setCandidates((prev) => [restore, ...prev]);
    showToast({ message: `Brought ${restore.displayName} back`, tone: 'default' });
  }, [lastPassed, position, showToast]);

  const handleCardTap = useCallback(
    (locationX: number, locationY: number) => {
      const now = Date.now();
      if (now - lastTapRef.current < 260) {
        lastTapRef.current = 0;
        triggerHeartBurst();
        if (doubleTapTimerRef.current) clearTimeout(doubleTapTimerRef.current);
        doubleTapTimerRef.current = setTimeout(() => {
          doubleTapTimerRef.current = null;
          commitSwipe('like');
        }, 160);
        return;
      }
      lastTapRef.current = now;

      // Bottom band opens full profile sheet; upper area steps between photos
      if (locationY > cardHeightRef.current - 120) {
        setProfileOpen(true);
        return;
      }

      const active = candidatesRef.current[0];
      if (!active || active.photos.length <= 1) return;
      const isLeft = locationX < cardWidthRef.current * 0.35;
      const next =
        (photoIndexRef.current + (isLeft ? -1 : 1) + active.photos.length) %
        active.photos.length;
      if (next !== photoIndexRef.current) {
        setPhotoIndex(next);
      }
    },
    [commitSwipe, triggerHeartBurst],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Claim gestures immediately without nested Pressable competition
        onStartShouldSetPanResponder: () => !actingRef.current,
        onMoveShouldSetPanResponder: (_, g) =>
          !actingRef.current && (Math.abs(g.dx) > 4 || Math.abs(g.dy) > 6),
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderMove: (_, g) => {
          if (actingRef.current) return;
          if (Math.abs(g.dx) >= Math.abs(g.dy) * 0.7 || Math.abs(g.dx) > 8) {
            position.setValue({ x: g.dx, y: g.dy * 0.18 });
          } else if (g.dy < 0) {
            position.setValue({ x: g.dx * 0.35, y: Math.max(g.dy * 0.42, -120) });
          }
        },
        onPanResponderRelease: (evt, g) => {
          if (actingRef.current) return;
          const isTap = Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8;
          if (isTap) {
            position.setValue({ x: 0, y: 0 });
            handleCardTap(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
            return;
          }
          if (g.dx > SWIPE_THRESHOLD || g.vx > 0.62) {
            commitSwipe('like');
          } else if (g.dx < -SWIPE_THRESHOLD || g.vx < -0.62) {
            commitSwipe('pass');
          } else if (g.dy < -65 || g.vy < -0.6) {
            resetPosition();
            setProfileOpen(true);
          } else {
            resetPosition();
          }
        },
        onPanResponderTerminate: resetPosition,
      }),
    [commitSwipe, handleCardTap, position, resetPosition],
  );

  const current = candidates[0] ?? null;
  const nextCard = candidates[1] ?? null;

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-13deg', '0deg', '13deg'],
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

  const handleSaveSetup = async () => {
    if (setupInterested.length === 0) {
      showToast({ message: 'Choose at least one option', tone: 'error' });
      return;
    }
    setSavingSetup(true);
    try {
      await saveDiscoverySetup({ gender: setupGender, interestedIn: setupInterested });
      await loadCandidates();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Could not save',
        tone: 'error',
      });
    } finally {
      setSavingSetup(false);
    }
  };

  // Minimal 1-line summary on the card face (Hinge/Bumble restraint)
  const cardLine = current
    ? [
        formatProgramme(current.programmeFamily),
        formatShortLocation(current.locationCity, current.locationState),
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const fullMeta = current
    ? [
        formatProgramme(current.programmeFamily, true),
        formatLevel(current.termOrYear),
        formatFullLocation(current.locationCity, current.locationState),
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <PixelSignalLockup
          size="sm"
          markVariant="compact"
          centerTone="rose"
          dotColor={signalColors.signalBlue}
        />
        {current ? (
          <Pressable
            onPress={() => setSafetyOpen(true)}
            style={styles.topIconBtn}
            accessibilityLabel="Options"
          >
            <MoreHorizontal size={22} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.center}>
          <PixelLoadingIdentity size="md" label="Finding students" />
        </View>
      ) : needsSetup ? (
        <ScrollView contentContainerStyle={styles.setupWrap}>
          <SurfaceCard padding="lg" style={styles.setupCard}>
            <PixelSignalMark variant="compact" size={28} centerTone="rose" />
            <Text style={styles.setupTitle}>Quick setup</Text>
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
                      onPress={() =>
                        setSetupInterested((prev) =>
                          prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g],
                        )
                      }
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
            <PrimaryButton label="Start Discovering" onPress={() => void handleSaveSetup()} loading={savingSetup} />
          </SurfaceCard>
        </ScrollView>
      ) : error ? (
        <View style={styles.center}>
          <EmptyState
            art={<PixelEmptyStateArt preset="no-discover-profiles" />}
            title="Could not load Discover"
            description={error}
            actionLabel="Retry"
            onAction={() => void loadCandidates()}
          />
        </View>
      ) : !current ? (
        <View style={styles.center}>
          <EmptyState
            art={<PixelEmptyStateArt preset="no-discover-profiles" />}
            title="All caught up"
            description="New verified profiles will appear here soon."
            actionLabel="Refresh"
            onAction={() => void loadCandidates()}
          />
        </View>
      ) : (
        <View style={styles.deckArea}>
          <View style={styles.deckStack}>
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
                    interactive={false}
                    disableTransition
                  />
                  <GradientFade height={190} />
                  <View style={styles.overlayContent}>
                    <Text style={styles.overlayName} numberOfLines={1}>
                      {nextCard.displayName}
                      {nextCard.age ? `, ${nextCard.age}` : ''}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            ) : null}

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
              <View
                style={styles.deckCard}
                onLayout={(e) => {
                  cardWidthRef.current = e.nativeEvent.layout.width;
                  cardHeightRef.current = e.nativeEvent.layout.height;
                }}
              >
                <PortraitFrame
                  photos={current.photos}
                  initials={current.displayName}
                  borderRadius={radius.lg}
                  style={styles.fullPortrait}
                  interactive={false}
                  activeIndex={photoIndex}
                  disableTransition
                />

                <GradientFade height={220} />

                {/* Double-tap heart burst */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.heartBurst,
                    {
                      opacity: heartBurst,
                      transform: [
                        {
                          scale: heartBurst.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.4, 1.15],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <Heart size={86} color={colors.accentRose} fill={colors.accentRose} />
                </Animated.View>

                <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampLike, { opacity: likeOpacity }]}>
                  <Text style={styles.stampLikeText}>LIKE</Text>
                </Animated.View>
                <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampPass, { opacity: passOpacity }]}>
                  <Text style={styles.stampPassText}>PASS</Text>
                </Animated.View>
                <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampInfo, { opacity: infoOpacity }]}>
                  <Text style={styles.stampInfoText}>DETAILS ↑</Text>
                </Animated.View>

                <View style={styles.overlayContent} pointerEvents="none">
                  <View style={styles.nameRow}>
                    <Text style={styles.overlayName} numberOfLines={1}>
                      {current.displayName}
                      {current.age ? `, ${current.age}` : ''}
                    </Text>
                    <VerifiedSeal size={20} />
                  </View>
                  {cardLine ? (
                    <Text style={styles.overlayMeta} numberOfLines={1}>
                      {cardLine}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Animated.View>
          </View>

          {/* Calm monochrome action rail */}
          <View style={styles.actionRail}>
            <Pressable
              onPress={handleUndoPass}
              disabled={!lastPassed}
              style={({ pressed }) => [
                styles.smallCircle,
                !lastPassed && styles.btnDisabled,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Undo last pass"
            >
              <RotateCcw size={18} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => commitSwipe('pass')}
              style={({ pressed }) => [styles.bigCircle, pressed && styles.pressed]}
              accessibilityLabel="Pass"
            >
              <X size={28} color={colors.textPrimary} />
            </Pressable>

            <Pressable
              onPress={() => setProfileOpen(true)}
              style={({ pressed }) => [styles.smallCircle, pressed && styles.pressed]}
              accessibilityLabel="Full profile"
            >
              <ChevronUp size={20} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => commitSwipe('like')}
              style={({ pressed }) => [styles.bigCircle, styles.likeCircle, pressed && styles.pressed]}
              accessibilityLabel="Like"
            >
              <Heart size={28} color={colors.accentRose} fill={colors.accentRose} />
            </Pressable>
          </View>
        </View>
      )}

      {current && (
        <BottomSheetModal
          visible={profileOpen}
          onClose={() => setProfileOpen(false)}
          title={`${current.displayName}${current.age ? `, ${current.age}` : ''}`}
          subtitle={fullMeta || undefined}
          footer={
            <View style={styles.modalFooter}>
              <Pressable onPress={() => setSafetyOpen(true)} style={styles.footerMuted}>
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
                    <InterestIcon label={tag} size={14} />
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </BottomSheetModal>
      )}

      <BottomSheetModal
        visible={Boolean(matchBanner)}
        onClose={() => setMatchBanner(null)}
        title="It's a mutual match"
        subtitle={`You and ${matchBanner?.name ?? ''} liked each other independently.`}
      >
        <View style={styles.matchStage}>
          <ConnectionSignalArt state="aligned" animate />
          <Text style={styles.matchStageCaption}>
            Interval aligned · Mutual interest confirmed
          </Text>
        </View>
        <View style={styles.matchButtons}>
          {matchBanner?.conversationId ? (
            <PrimaryButton
              label="Say Hello"
              onPress={() => {
                const convId = matchBanner.conversationId;
                setMatchBanner(null);
                if (convId) {
                  router.push({
                    pathname: '/(tabs)/chats/[conversationId]',
                    params: { conversationId: convId, peerName: matchBanner.name },
                  });
                }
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

      <ActionSheet
        visible={safetyOpen && Boolean(current)}
        onClose={() => setSafetyOpen(false)}
        title={current?.displayName}
        actions={[
          {
            label: 'Report profile',
            icon: <Flag size={18} color={colors.textSecondary} />,
            onPress: () => {
              if (!current) return;
              void reportProfile(current.profileId, 'inappropriate_content', 'Reported from Discover').then(
                () => {
                  showToast({ message: 'Report sent for review', tone: 'success' });
                  commitSwipe('pass');
                },
                () => showToast({ message: 'Could not send report', tone: 'error' }),
              );
            },
          },
          {
            label: 'Block',
            destructive: true,
            icon: <ShieldAlert size={18} color={colors.danger} />,
            onPress: () => {
              if (!current) return;
              void blockProfile(current.profileId).then(
                () => {
                  position.setValue({ x: 0, y: 0 });
                  setCandidates((prev) => prev.slice(1));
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xs + 2,
  },
  topIconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  deckArea: {
    flex: 1,
    paddingHorizontal: spacing.sm + 2,
    paddingBottom: spacing.sm + 2,
  },
  deckStack: {
    flex: 1,
    position: 'relative',
  },
  cardLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  deckCard: {
    flex: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  fullPortrait: {
    flex: 1,
    aspectRatio: undefined,
  },
  heartBurst: {
    position: 'absolute',
    alignSelf: 'center',
    top: '38%',
  },
  stamp: {
    position: 'absolute',
    top: 38,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderWidth: 2.5,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(11, 13, 16, 0.3)',
  },
  stampLike: { left: 20, borderColor: colors.accentRose, transform: [{ rotate: '-14deg' }] },
  stampLikeText: { fontFamily: fonts.bold, fontSize: 26, color: colors.accentRose, letterSpacing: 2 },
  stampPass: { right: 20, borderColor: colors.textPrimary, transform: [{ rotate: '14deg' }] },
  stampPassText: { fontFamily: fonts.bold, fontSize: 26, color: colors.textPrimary, letterSpacing: 2 },
  stampInfo: {
    alignSelf: 'center',
    top: undefined,
    bottom: 118,
    borderColor: colors.textPrimary,
    backgroundColor: 'rgba(11, 13, 16, 0.45)',
  },
  stampInfoText: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, letterSpacing: 1.4 },
  overlayContent: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing['2xl'],
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  overlayName: {
    fontFamily: fonts.bold,
    fontSize: 28,
    color: colors.white,
    letterSpacing: -0.4,
  },
  overlayMeta: {
    fontFamily: fonts.regular,
    fontSize: typography.sizeSm,
    color: 'rgba(240, 241, 238, 0.85)',
  },

  actionRail: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingTop: spacing.md,
  },
  bigCircle: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeCircle: {
    borderColor: 'rgba(232, 122, 159, 0.45)',
  },
  smallCircle: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: { opacity: 0.35 },
  pressed: { transform: [{ scale: 0.92 }], opacity: 0.82 },

  section: { gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.semiBold, fontSize: typography.sizeXs, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  intentionLine: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: colors.textSecondary },
  bio: { fontFamily: fonts.regular, fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: typography.lineHeightBase },
  promptBlock: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  promptQuestion: { fontFamily: fonts.medium, fontSize: typography.sizeXs, color: colors.textMuted },
  promptAnswer: { fontFamily: fonts.regular, fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: 22 },
  modalFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  footerMuted: { paddingVertical: spacing.sm },
  footerMutedText: { fontFamily: fonts.medium, fontSize: typography.sizeXs, color: colors.textMuted },
  footerActions: { flexDirection: 'row', gap: spacing.sm },
  matchStage: {
    backgroundColor: signalColors.void,
    borderWidth: 1,
    borderColor: signalColors.edge,
    borderRadius: radius.md,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  matchStageCaption: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: signalColors.signalRoseText,
    textAlign: 'center',
  },
  matchButtons: { gap: spacing.md },
  setupWrap: { padding: spacing.xl, flexGrow: 1, justifyContent: 'center' },
  setupCard: { gap: spacing.lg },
  setupTitle: { fontFamily: fonts.bold, fontSize: typography.sizeXl, color: colors.textPrimary },
  group: { gap: spacing.sm },
  groupLabel: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: colors.textSecondary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  tagText: { fontFamily: fonts.medium, fontSize: typography.sizeXs, color: colors.textSecondary },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceInput },
  chipSelected: { borderColor: colors.borderStrong, backgroundColor: colors.surfaceElevated },
  chipText: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: colors.textSecondary },
  chipTextSelected: { fontFamily: fonts.semiBold, color: colors.textPrimary },
});
