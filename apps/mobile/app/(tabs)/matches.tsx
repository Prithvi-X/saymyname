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
import { Flag, ShieldAlert, ShieldCheck, UserX } from 'lucide-react-native';
import {
  blockProfile,
  fetchMatches,
  reportProfile,
  unmatchPeer,
  type MatchSummary,
} from '@/lib/dating-api';
import { formatProgramme } from '@/lib/formatters';
import { PixelEmptyStateArt, PixelLoadingIdentity } from '@/components/brand';
import {
  ActionSheet,
  BottomSheetModal,
  EmptyState,
  GradientFade,
  PortraitFrame,
  PrimaryButton,
  useToast,
} from '@/components/ui';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

/**
 * Hidden deep-link route (matches live inside the Chats horizontal rail now).
 * Kept cleanly updated with zero Alert.alert and clean programme labels.
 */
export default function MatchesTab() {
  const router = useRouter();
  const { showToast } = useToast();
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<MatchSummary | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const hasLoadedRef = useRef(false);

  const loadMatches = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
    if (mode === 'refresh') setRefreshing(true);
    else if (mode === 'initial' && !hasLoadedRef.current) setLoading(true);
    try {
      setMatches(await fetchMatches());
      hasLoadedRef.current = true;
    } catch {
      if (mode === 'initial' && !hasLoadedRef.current) setMatches([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMatches(hasLoadedRef.current ? 'silent' : 'initial');
      const timer = setInterval(() => {
        if (AppState.currentState === 'active') {
          void loadMatches('silent');
        }
      }, 12000);
      return () => clearInterval(timer);
    }, [loadMatches]),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.heading}>Matches</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <PixelLoadingIdentity size="md" label="Loading matches" />
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(item) => item.matchId}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={matches.length === 0 ? styles.emptyContainer : styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadMatches('refresh')}
              tintColor={colors.textSecondary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              art={<PixelEmptyStateArt preset="no-matches" />}
              title="No matches yet"
              description="Mutual matches appear inside your Chats rail."
            />
          }
          renderItem={({ item }) => (
            <Pressable style={styles.tile} onPress={() => setSelected(item)}>
              <View style={styles.tileFrame}>
                <PortraitFrame
                  photos={item.peer.photos}
                  initials={item.peer.displayName}
                  borderRadius={radius.md}
                />
                <GradientFade height={100} />
                <Text style={styles.tileName} numberOfLines={1}>
                  {item.peer.displayName}
                  {item.peer.age ? `, ${item.peer.age}` : ''}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}

      {selected && (
        <BottomSheetModal
          visible
          onClose={() => setSelected(null)}
          title={`${selected.peer.displayName}${selected.peer.age ? `, ${selected.peer.age}` : ''}`}
          subtitle={formatProgramme(selected.peer.programmeFamily) || undefined}
          footer={
            <View style={styles.modalFooter}>
              <PrimaryButton
                label="Message"
                onPress={() => {
                  const target = selected;
                  setSelected(null);
                  if (target.conversationId) {
                    router.push({
                      pathname: '/(tabs)/chats/[conversationId]',
                      params: {
                        conversationId: target.conversationId,
                        peerName: target.peer.displayName,
                        ...(target.peer.photos[0]?.url
                          ? { peerPhoto: target.peer.photos[0].url }
                          : {}),
                        matchId: target.matchId,
                        profileId: target.peer.profileId,
                      },
                    });
                  } else {
                    router.push('/(tabs)/chats');
                  }
                }}
              />
              <PrimaryButton
                label="More options"
                variant="ghost"
                onPress={() => setMenuOpen(true)}
              />
            </View>
          }
        >
          <PortraitFrame photos={selected.peer.photos} initials={selected.peer.displayName} />
          <View style={styles.verifiedRow}>
            <ShieldCheck size={16} color={colors.success} />
            <Text style={styles.verifiedText}>Verified 18+ IITM BS</Text>
          </View>
          {selected.peer.bio ? <Text style={styles.bio}>{selected.peer.bio}</Text> : null}
        </BottomSheetModal>
      )}

      <ActionSheet
        visible={menuOpen && Boolean(selected)}
        onClose={() => setMenuOpen(false)}
        title={selected?.peer.displayName}
        actions={[
          {
            label: 'Unmatch',
            icon: <UserX size={18} color={colors.textSecondary} />,
            onPress: () => {
              if (!selected) return;
              const target = selected;
              void unmatchPeer(target.matchId).then(
                () => {
                  setSelected(null);
                  setMatches((prev) => prev.filter((m) => m.matchId !== target.matchId));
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
              if (!selected) return;
              void reportProfile(selected.peer.profileId, 'inappropriate_content', 'Reported from Matches').then(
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
              if (!selected) return;
              const target = selected;
              void blockProfile(target.peer.profileId).then(
                () => {
                  setSelected(null);
                  setMatches((prev) => prev.filter((m) => m.matchId !== target.matchId));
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
  topBar: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  heading: { fontFamily: fonts.bold, fontSize: typography.size2xl, color: colors.textPrimary, letterSpacing: -0.4 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  list: { paddingHorizontal: spacing.md, gap: spacing.sm + 2 },
  row: { gap: spacing.sm + 2 },
  tile: { flex: 1, maxWidth: '48.8%' },
  tileFrame: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surface, position: 'relative' },
  tileName: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md, fontFamily: fonts.semiBold, fontSize: typography.sizeBase, color: colors.white },
  modalFooter: { gap: spacing.xs },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  verifiedText: { fontFamily: fonts.regular, fontSize: typography.sizeSm, color: colors.textSecondary },
  bio: { fontFamily: fonts.regular, fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: typography.lineHeightBase },
});
