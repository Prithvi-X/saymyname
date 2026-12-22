import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckSquare, Lock, Square } from 'lucide-react-native';
import {
  addTogetherBucketItem,
  fetchTogetherSpace,
  leaveTogetherRelationship,
  submitDailyPromptAnswer,
  toggleTogetherBucketItem,
  type TogetherSpaceOverview,
} from '@/lib/member-api';
import { EmptyState, FormField, PrimaryButton, SurfaceCard } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function TogetherSpaceScreen() {
  const { relationshipId } = useLocalSearchParams<{ relationshipId: string }>();
  const router = useRouter();

  const [space, setSpace] = useState<TogetherSpaceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [promptDraft, setPromptDraft] = useState('');
  const [bucketDraft, setBucketDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSpace = useCallback(async () => {
    if (!relationshipId) return;
    setLoading(true);
    try {
      const data = await fetchTogetherSpace(relationshipId);
      setSpace(data);
    } catch {
      setSpace(null);
    } finally {
      setLoading(false);
    }
  }, [relationshipId]);

  useEffect(() => {
    void loadSpace();
  }, [loadSpace]);

  const handleSubmitPrompt = async () => {
    if (!relationshipId || !promptDraft.trim()) return;
    setSubmitting(true);
    try {
      await submitDailyPromptAnswer(relationshipId, promptDraft.trim());
      setPromptDraft('');
      await loadSpace();
    } catch (err) {
      Alert.alert('Could not submit', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddBucket = async () => {
    if (!relationshipId || !bucketDraft.trim()) return;
    setSubmitting(true);
    try {
      await addTogetherBucketItem(relationshipId, bucketDraft.trim());
      setBucketDraft('');
      await loadSpace();
    } catch (err) {
      Alert.alert('Could not add item', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleBucket = async (itemId: string) => {
    if (!relationshipId) return;
    setSpace((prev) =>
      prev
        ? {
            ...prev,
            bucketList: prev.bucketList.map((item) =>
              item.id === itemId ? { ...item, isCompleted: !item.isCompleted } : item,
            ),
          }
        : prev,
    );
    try {
      await toggleTogetherBucketItem(relationshipId, itemId);
    } catch {
      await loadSpace();
    }
  };

  const handleLeave = () => {
    if (!relationshipId) return;
    Alert.alert(
      'Leave Relationship Mode',
      'Either partner can exit independently at any time. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave Space',
          style: 'destructive',
          onPress: () => {
            void leaveTogetherRelationship(relationshipId).then(
              () => router.replace('/(tabs)/matches'),
              (err: unknown) => {
                Alert.alert('Error', err instanceof Error ? err.message : 'Could not leave right now.');
              },
            );
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{space?.partnerDisplayName || 'Together Space'}</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : !space ? (
        <View style={styles.center}>
          <EmptyState
            title="Space unavailable"
            description="This Relationship Mode space is not active or you do not have access."
            actionLabel="Go Back"
            onAction={() => router.back()}
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {space.countdown ? (
            <SurfaceCard padding="lg" style={styles.card}>
              <Text style={styles.label}>Next milestone</Text>
              <Text style={styles.title}>{space.countdown.title}</Text>
              <Text style={styles.sub}>{space.countdown.targetDate.slice(0, 10)}</Text>
            </SurfaceCard>
          ) : null}

          {space.dailyPrompt ? (
            <SurfaceCard padding="lg" style={styles.card}>
              <Text style={styles.label}>Daily Prompt</Text>
              <Text style={styles.promptText}>{space.dailyPrompt.promptText}</Text>
              {space.dailyPrompt.myAnswer ? (
                <View style={styles.answerBox}>
                  <Text style={styles.sub}>Your answer: {space.dailyPrompt.myAnswer}</Text>
                  <Text style={styles.answerPartner}>
                    {space.dailyPrompt.partnerAnswer
                      ? `Partner: ${space.dailyPrompt.partnerAnswer}`
                      : 'Partner answer unlocks once both of you reply.'}
                  </Text>
                </View>
              ) : (
                <>
                  <FormField
                    label="Your answer"
                    value={promptDraft}
                    onChangeText={setPromptDraft}
                    placeholder="Write your reply..."
                    multiline
                  />
                  <PrimaryButton
                    label="Submit Answer"
                    onPress={() => void handleSubmitPrompt()}
                    loading={submitting}
                  />
                </>
              )}
            </SurfaceCard>
          ) : null}

          <SurfaceCard padding="lg" style={styles.card}>
            <Text style={styles.label}>Shared Bucket List</Text>
            {space.bucketList.map((item) => (
              <Pressable
                key={item.id}
                style={styles.bucketRow}
                onPress={() => void handleToggleBucket(item.id)}
              >
                {item.isCompleted ? (
                  <CheckSquare size={18} color={colors.success} />
                ) : (
                  <Square size={18} color={colors.textMuted} />
                )}
                <Text
                  style={[styles.bucketText, item.isCompleted && styles.bucketDone]}
                >
                  {item.title}
                </Text>
              </Pressable>
            ))}
            <FormField
              label="Add an idea"
              value={bucketDraft}
              onChangeText={setBucketDraft}
              placeholder="e.g., Paradox coffee meetup"
            />
            <PrimaryButton
              label="Add to List"
              variant="secondary"
              onPress={() => void handleAddBucket()}
              loading={submitting}
            />
          </SurfaceCard>

          {space.notes.length > 0 ? (
            <SurfaceCard padding="lg" style={styles.card}>
              <Text style={styles.label}>Scheduled Notes</Text>
              {space.notes.map((note) => (
                <View key={note.id} style={styles.noteBox}>
                  <View style={styles.noteHead}>
                    <Text style={styles.noteTitle}>{note.title}</Text>
                    {note.isLocked ? <Lock size={14} color={colors.textMuted} /> : null}
                  </View>
                  <Text style={styles.sub}>
                    {note.isLocked
                      ? `Unlocks on ${note.unlockAt.slice(0, 10)}`
                      : note.body || ''}
                  </Text>
                </View>
              ))}
            </SurfaceCard>
          ) : null}

          <PrimaryButton
            label="Leave Relationship Mode"
            variant="danger"
            onPress={handleLeave}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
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
  center: { flex: 1, justifyContent: 'center' },
  scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing['3xl'] },
  card: { gap: spacing.md },
  label: { fontSize: typography.sizeXs, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { fontSize: typography.sizeLg, fontWeight: '700', color: colors.textPrimary },
  promptText: { fontSize: typography.sizeBase, fontWeight: '500', color: colors.textPrimary, lineHeight: 22 },
  sub: { fontSize: typography.sizeSm, color: colors.textSecondary, lineHeight: 20 },
  answerBox: { gap: spacing.xs, backgroundColor: colors.surfaceElevated, borderRadius: radius.sm, padding: spacing.md },
  answerPartner: { fontSize: typography.sizeSm, color: colors.textPrimary },
  bucketRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  bucketText: { fontSize: typography.sizeBase, color: colors.textPrimary, flex: 1 },
  bucketDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  noteBox: { backgroundColor: colors.surfaceElevated, borderRadius: radius.sm, padding: spacing.md, gap: spacing.xs },
  noteHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  noteTitle: { fontSize: typography.sizeSm, fontWeight: '600', color: colors.textPrimary },
});
