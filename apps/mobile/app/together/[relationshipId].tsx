import React, { useCallback, useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckSquare, Lock, LogOut, Square } from 'lucide-react-native';
import {
  addTogetherBucketItem,
  fetchTogetherSpace,
  leaveTogetherRelationship,
  submitDailyPromptAnswer,
  toggleTogetherBucketItem,
  type TogetherSpaceOverview,
} from '@/lib/member-api';
import { PixelEmptyStateArt, PixelLoadingIdentity, ThresholdMark } from '@/components/brand';
import { useKeyboardHeight } from '@/lib/use-keyboard-height';
import { ActionSheet, EmptyState, FormField, PrimaryButton, SurfaceCard, useToast } from '@/components/ui';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

export default function TogetherSpaceScreen() {
  const { relationshipId } = useLocalSearchParams<{ relationshipId: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const keyboardHeight = useKeyboardHeight();

  const [space, setSpace] = useState<TogetherSpaceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [promptDraft, setPromptDraft] = useState('');
  const [bucketDraft, setBucketDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const loadSpace = useCallback(async () => {
    if (!relationshipId) return;
    setLoading(true);
    try {
      setSpace(await fetchTogetherSpace(relationshipId));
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
      showToast({ message: 'Answer shared', tone: 'success' });
      await loadSpace();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Could not submit',
        tone: 'error',
      });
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
      showToast({ message: 'Added', tone: 'success' });
      await loadSpace();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Could not add',
        tone: 'error',
      });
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

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{space?.partnerDisplayName || 'Together'}</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <PixelLoadingIdentity size="md" label="Loading space" />
        </View>
      ) : !space ? (
        <View style={styles.center}>
          <EmptyState
            art={<PixelEmptyStateArt preset="no-matches" />}
            title="Space unavailable"
            description="This space is no longer active."
            actionLabel="Go Back"
            onAction={() => router.back()}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            Platform.OS === 'android' && keyboardHeight > 0
              ? { paddingBottom: keyboardHeight + spacing['2xl'] }
              : null,
          ]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <View style={styles.thresholdBanner}>
            <ThresholdMark variant="aligned" size="sm" />
            <Text style={styles.thresholdCaption}>Private shared space · zero tracking</Text>
          </View>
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
                  <Text style={styles.sub}>You: {space.dailyPrompt.myAnswer}</Text>
                  <Text style={styles.answerPartner}>
                    {space.dailyPrompt.partnerAnswer
                      ? `Partner: ${space.dailyPrompt.partnerAnswer}`
                      : 'Unlocks once both reply.'}
                  </Text>
                </View>
              ) : (
                <>
                  <FormField
                    label="Your answer"
                    value={promptDraft}
                    onChangeText={setPromptDraft}
                    placeholder="Write your reply…"
                    multiline
                  />
                  <PrimaryButton
                    label="Submit"
                    onPress={() => void handleSubmitPrompt()}
                    loading={submitting}
                  />
                </>
              )}
            </SurfaceCard>
          ) : null}

          <SurfaceCard padding="lg" style={styles.card}>
            <Text style={styles.label}>Bucket List</Text>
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
                <Text style={[styles.bucketText, item.isCompleted && styles.bucketDone]}>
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
              label="Add"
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
                    {note.isLocked ? `Unlocks ${note.unlockAt.slice(0, 10)}` : note.body || ''}
                  </Text>
                </View>
              ))}
            </SurfaceCard>
          ) : null}

          <PrimaryButton
            label="Leave Relationship Mode"
            variant="danger"
            onPress={() => setLeaveOpen(true)}
          />
        </ScrollView>
      )}

      <ActionSheet
        visible={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Leave Relationship Mode?"
        subtitle="Either partner can leave independently at any time."
        actions={[
          {
            label: 'Leave Space',
            destructive: true,
            icon: <LogOut size={18} color={colors.danger} />,
            onPress: () => {
              if (!relationshipId) return;
              void leaveTogetherRelationship(relationshipId).then(
                () => router.replace('/(tabs)/chats'),
                (err: unknown) =>
                  showToast({
                    message: err instanceof Error ? err.message : 'Could not leave',
                    tone: 'error',
                  }),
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
  headerTitle: { fontFamily: fonts.semiBold, fontSize: typography.sizeLg, color: colors.textPrimary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing['3xl'] },
  thresholdBanner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  thresholdCaption: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textMuted,
  },
  card: { gap: spacing.md },
  label: { fontFamily: fonts.semiBold, fontSize: typography.sizeXs, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { fontFamily: fonts.bold, fontSize: typography.sizeLg, color: colors.textPrimary },
  promptText: { fontFamily: fonts.medium, fontSize: typography.sizeBase, color: colors.textPrimary, lineHeight: 22 },
  sub: { fontFamily: fonts.regular, fontSize: typography.sizeSm, color: colors.textSecondary, lineHeight: 20 },
  answerBox: { gap: spacing.xs, backgroundColor: colors.surfaceElevated, borderRadius: radius.sm, padding: spacing.md },
  answerPartner: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: colors.textPrimary },
  bucketRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  bucketText: { fontFamily: fonts.regular, fontSize: typography.sizeBase, color: colors.textPrimary, flex: 1 },
  bucketDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  noteBox: { backgroundColor: colors.surfaceElevated, borderRadius: radius.sm, padding: spacing.md, gap: spacing.xs },
  noteHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  noteTitle: { fontFamily: fonts.semiBold, fontSize: typography.sizeSm, color: colors.textPrimary },
});
