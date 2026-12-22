import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ShieldCheck, Sparkles } from 'lucide-react-native';
import {
  blockProfile,
  fetchMatches,
  reportProfile,
  unmatchPeer,
  type MatchSummary,
} from '@/lib/dating-api';
import {
  BottomSheetModal,
  EmptyState,
  PortraitFrame,
  PrimaryButton,
  SurfaceCard,
} from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function MatchesTab() {
  const router = useRouter();
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<MatchSummary | null>(null);

  const loadMatches = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchMatches();
      setMatches(data);
    } catch {
      setMatches([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  const handleOpenChat = (match: MatchSummary) => {
    setSelected(null);
    if (match.conversationId) {
      router.push(`/(tabs)/chats/${match.conversationId}`);
    } else {
      router.push('/(tabs)/chats');
    }
  };

  const handleUnmatch = (match: MatchSummary) => {
    Alert.alert('Unmatch', `Remove your match with ${match.peer.displayName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unmatch',
        style: 'destructive',
        onPress: () => {
          void unmatchPeer(match.matchId).then(
            () => {
              setSelected(null);
              setMatches((prev) => prev.filter((m) => m.matchId !== match.matchId));
            },
            (err: unknown) => {
              Alert.alert('Could not unmatch', err instanceof Error ? err.message : 'Try again.');
            },
          );
        },
      },
    ]);
  };

  const handleSafety = (match: MatchSummary) => {
    Alert.alert(match.peer.displayName, 'Safety options', [
      {
        text: 'Report',
        onPress: () => {
          void reportProfile(match.peer.profileId, 'inappropriate_content', 'Reported from Matches').then(
            () => Alert.alert('Reported', 'Thank you. Our team will review this report.'),
            () => Alert.alert('Error', 'Unable to submit report right now.'),
          );
        },
      },
      {
        text: 'Block',
        style: 'destructive',
        onPress: () => {
          void blockProfile(match.peer.profileId).then(
            () => {
              setSelected(null);
              setMatches((prev) => prev.filter((m) => m.matchId !== match.matchId));
            },
            () => Alert.alert('Error', 'Unable to block right now.'),
          );
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.heading}>Matches</Text>
        <Text style={styles.count}>{matches.length}</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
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
              onRefresh={() => void loadMatches(true)}
              tintColor={colors.accentPrimary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Sparkles size={32} color={colors.textMuted} />}
              title="No matches yet"
              description="When you and someone else both like each other, they appear here."
            />
          }
          renderItem={({ item }) => (
            <Pressable style={styles.tile} onPress={() => setSelected(item)}>
              <SurfaceCard padding="none">
                <PortraitFrame
                  photos={item.peer.photos}
                  initials={item.peer.displayName}
                  borderRadius={0}
                />
                <View style={styles.tileMeta}>
                  <Text style={styles.tileName} numberOfLines={1}>
                    {item.peer.displayName}
                    {item.peer.age ? `, ${item.peer.age}` : ''}
                  </Text>
                </View>
              </SurfaceCard>
            </Pressable>
          )}
        />
      )}

      {selected && (
        <BottomSheetModal
          visible
          onClose={() => setSelected(null)}
          title={`${selected.peer.displayName}${selected.peer.age ? `, ${selected.peer.age}` : ''}`}
          subtitle={selected.peer.programmeFamily || undefined}
          footer={
            <View style={styles.modalFooter}>
              <PrimaryButton
                label="Open Conversation"
                onPress={() => handleOpenChat(selected)}
              />
              <View style={styles.secondaryRow}>
                <PrimaryButton
                  label="Unmatch"
                  variant="secondary"
                  onPress={() => handleUnmatch(selected)}
                  style={styles.flex}
                />
                <PrimaryButton
                  label="Report / Block"
                  variant="ghost"
                  onPress={() => handleSafety(selected)}
                  style={styles.flex}
                />
              </View>
            </View>
          }
        >
          <PortraitFrame photos={selected.peer.photos} initials={selected.peer.displayName} />
          <View style={styles.verifiedRow}>
            <ShieldCheck size={16} color={colors.success} />
            <Text style={styles.verifiedText}>Verified 18+ IITM BS peer</Text>
          </View>
          {selected.peer.bio ? <Text style={styles.bio}>{selected.peer.bio}</Text> : null}
          {selected.peer.prompts.map((p, idx) => (
            <View key={p.id || String(idx)} style={styles.promptBlock}>
              <Text style={styles.promptQuestion}>{p.question}</Text>
              <Text style={styles.promptAnswer}>{p.answer}</Text>
            </View>
          ))}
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
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  heading: { fontSize: typography.sizeXl, fontWeight: '700', color: colors.textPrimary },
  count: { fontSize: typography.sizeSm, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  center: { flex: 1, justifyContent: 'center' },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  list: { padding: spacing.lg, gap: spacing.md },
  row: { gap: spacing.md },
  tile: { flex: 1, maxWidth: '48.5%' },
  tileMeta: { padding: spacing.md },
  tileName: { fontSize: typography.sizeSm, fontWeight: '600', color: colors.textPrimary },
  modalFooter: { gap: spacing.sm },
  secondaryRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  verifiedText: { fontSize: typography.sizeSm, color: colors.textSecondary },
  bio: { fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: typography.lineHeightBase },
  promptBlock: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  promptQuestion: { fontSize: typography.sizeXs, color: colors.textMuted },
  promptAnswer: { fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: 22 },
});
