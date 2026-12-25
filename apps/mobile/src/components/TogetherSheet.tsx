import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, Gamepad2, HeartHandshake } from 'lucide-react-native';
import { useAuth } from '@/lib/auth-context';
import {
  endGameSession,
  getRelationshipStatus,
  inviteGame,
  listGameSessions,
  listVirtualDates,
  proposeRelationship,
  proposeVirtualDate,
  respondGame,
  respondRelationship,
  respondVirtualDate,
  type RelationshipStatusData,
  type TogetherGameKey,
  type TogetherGameSession,
  type TogetherVirtualDate,
  type VirtualDateActivity,
} from '@/lib/together-api';
import {
  BottomSheetModal,
  FormField,
  PrimaryButton,
  SegmentedControl,
  useToast,
} from '@/components/ui';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

export interface TogetherSheetProps {
  visible: boolean;
  onClose: () => void;
  conversationId: string;
  matchId?: string | null;
  peerName: string;
}

type TogetherTab = 'games' | 'dates' | 'mode';

const GAMES: { key: TogetherGameKey; label: string; desc: string }[] = [
  { key: 'word_scramble', label: 'Word Scramble', desc: 'Unscramble student & tech words together.' },
  { key: 'iitm_trivia', label: 'IITM BS Trivia', desc: 'Lighthearted 5-question campus quiz.' },
  { key: 'twenty_questions', label: '20 Questions', desc: 'Warm prompts revealed simultaneously.' },
];

const ACTIVITIES: { key: VirtualDateActivity; label: string }[] = [
  { key: 'coffee_chat', label: 'Coffee Chat' },
  { key: 'study_session', label: 'Study Together' },
  { key: 'music_share', label: 'Music Swap' },
  { key: 'game_night', label: 'Game Night' },
  { key: 'campus_walk', label: 'Walk & Talk' },
];

function getPresetSlots(): { id: string; label: string; iso: string }[] {
  const now = new Date();
  const tonight = new Date(now);
  tonight.setHours(20, 0, 0, 0);
  if (tonight.getTime() <= now.getTime() + 15 * 60 * 1000) {
    tonight.setDate(tonight.getDate() + 1);
  }
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(18, 30, 0, 0);
  const weekend = new Date(now);
  const daysToSat = (6 - weekend.getDay() + 7) % 7 || 7;
  weekend.setDate(weekend.getDate() + daysToSat);
  weekend.setHours(19, 0, 0, 0);

  return [
    { id: 'tonight', label: tonight.getDate() === now.getDate() ? 'Tonight · 8:00 PM' : 'Tomorrow · 8:00 PM', iso: tonight.toISOString() },
    { id: 'tomorrow', label: 'Tomorrow · 6:30 PM', iso: tomorrow.toISOString() },
    { id: 'weekend', label: 'Weekend · 7:00 PM', iso: weekend.toISOString() },
  ];
}

function formatActivity(key: string): string {
  return ACTIVITIES.find((a) => a.key === key)?.label || key.replace(/_/g, ' ');
}

function formatGame(key: string): string {
  return GAMES.find((g) => g.key === key)?.label || key.replace(/_/g, ' ');
}

export function TogetherSheet({
  visible,
  onClose,
  conversationId,
  matchId,
  peerName,
}: TogetherSheetProps) {
  const router = useRouter();
  const { account } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<TogetherTab>('games');
  const [busy, setBusy] = useState(false);
  const [games, setGames] = useState<TogetherGameSession[]>([]);
  const [dates, setDates] = useState<TogetherVirtualDate[]>([]);
  const [rel, setRel] = useState<RelationshipStatusData>({ status: 'none' });

  const [activity, setActivity] = useState<VirtualDateActivity>('coffee_chat');
  const [slotId, setSlotId] = useState('tonight');
  const [dateNote, setDateNote] = useState('');

  const slots = getPresetSlots();

  const refresh = useCallback(async () => {
    if (!conversationId) return;
    const [g, d, r] = await Promise.all([
      listGameSessions(conversationId),
      listVirtualDates(conversationId),
      matchId ? getRelationshipStatus(matchId) : Promise.resolve({ status: 'none' }),
    ]);
    setGames(g);
    setDates(d);
    setRel(r);
  }, [conversationId, matchId]);

  useEffect(() => {
    if (visible) {
      void refresh();
    }
  }, [refresh, visible]);

  const handleInviteGame = async (gameKey: TogetherGameKey) => {
    setBusy(true);
    try {
      await inviteGame(conversationId, gameKey);
      showToast({ message: `Invited ${peerName} to play`, tone: 'success' });
      await refresh();
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Could not send invite', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleRespondGame = async (sessionId: string, action: 'accept' | 'decline') => {
    setBusy(true);
    try {
      await respondGame(sessionId, action);
      showToast({ message: action === 'accept' ? 'Game accepted' : 'Game declined', tone: 'default' });
      await refresh();
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Could not update game', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleProposeDate = async () => {
    const slot = slots.find((s) => s.id === slotId) ?? slots[0];
    setBusy(true);
    try {
      await proposeVirtualDate({
        conversationId,
        activityType: activity,
        scheduledFor: slot.iso,
        proposalNotes: dateNote,
      });
      setDateNote('');
      showToast({ message: 'Virtual date proposed', tone: 'success' });
      await refresh();
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Could not propose date', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleRespondDate = async (dateId: string, action: 'accept' | 'cancel') => {
    setBusy(true);
    try {
      await respondVirtualDate(dateId, action);
      showToast({ message: action === 'accept' ? 'Date confirmed' : 'Date cancelled', tone: 'default' });
      await refresh();
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Could not update date', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const openRelSpace = () => {
    const id = rel.relationshipId || matchId;
    if (!id) return;
    onClose();
    router.push({ pathname: '/together/[relationshipId]', params: { relationshipId: id } });
  };

  const activeGame = games.find((g) => g.status === 'invited' || g.status === 'active');
  const pendingDates = dates.filter((d) => d.status === 'proposed' || d.status === 'accepted');

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Together"
      subtitle={`Mutual-consent activities with ${peerName}`}
    >
      <SegmentedControl<TogetherTab>
        options={[
          { value: 'games', label: 'Games' },
          { value: 'dates', label: 'Dates' },
          { value: 'mode', label: 'Mode' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'games' && (
        <View style={styles.stack}>
          {activeGame ? (
            <View style={styles.itemRow}>
              <Gamepad2 size={18} color={colors.accentPrimary} />
              <View style={styles.itemCopy}>
                <Text style={styles.itemTitle}>{formatGame(activeGame.gameKey)}</Text>
                <Text style={styles.itemSub}>Status: {activeGame.status}</Text>
              </View>
              {activeGame.status === 'invited' &&
              activeGame.invitedByAccountId !== account?.id ? (
                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => void handleRespondGame(activeGame.id, 'accept')}
                    disabled={busy}
                    style={styles.smallPrimary}
                  >
                    <Text style={styles.smallPrimaryText}>Accept</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleRespondGame(activeGame.id, 'decline')}
                    disabled={busy}
                    style={styles.smallSecondary}
                  >
                    <Text style={styles.smallSecondaryText}>Decline</Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={() =>
                    void endGameSession(activeGame.id).then(() => refresh())
                  }
                  disabled={busy}
                  style={styles.smallSecondary}
                >
                  <Text style={styles.smallSecondaryText}>End</Text>
                </Pressable>
              )}
            </View>
          ) : null}

          <View style={styles.list}>
            {GAMES.map((g, idx) => (
              <View key={g.key} style={[styles.optionRow, idx > 0 && styles.rowBorder]}>
                <View style={styles.itemCopy}>
                  <Text style={styles.itemTitle}>{g.label}</Text>
                  <Text style={styles.itemSub}>{g.desc}</Text>
                </View>
                <Pressable
                  onPress={() => void handleInviteGame(g.key)}
                  disabled={busy}
                  style={styles.smallSecondary}
                >
                  <Text style={styles.smallSecondaryText}>Invite</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      {tab === 'dates' && (
        <View style={styles.stack}>
          {pendingDates.length > 0 ? (
            <View style={styles.list}>
              {pendingDates.map((d, idx) => (
                <View key={d.id} style={[styles.optionRow, idx > 0 && styles.rowBorder]}>
                  <Calendar size={16} color={colors.textSecondary} />
                  <View style={styles.itemCopy}>
                    <Text style={styles.itemTitle}>{formatActivity(d.activityType)}</Text>
                    <Text style={styles.itemSub}>
                      {new Date(d.scheduledFor).toLocaleString()} · {d.status}
                    </Text>
                  </View>
                  {d.status === 'proposed' && d.proposedByAccountId !== account?.id ? (
                    <Pressable
                      onPress={() => void handleRespondDate(d.id, 'accept')}
                      disabled={busy}
                      style={styles.smallPrimary}
                    >
                      <Text style={styles.smallPrimaryText}>Accept</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => void handleRespondDate(d.id, 'cancel')}
                      disabled={busy}
                      style={styles.smallSecondary}
                    >
                      <Text style={styles.smallSecondaryText}>Cancel</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.stack}>
            <Text style={styles.label}>Activity</Text>
            <View style={styles.chipRow}>
              {ACTIVITIES.map((a) => {
                const active = activity === a.key;
                return (
                  <Pressable
                    key={a.key}
                    onPress={() => setActivity(a.key)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {a.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.stack}>
            <Text style={styles.label}>Suggested time</Text>
            <View style={styles.chipRow}>
              {slots.map((s) => {
                const active = slotId === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => setSlotId(s.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {s.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <FormField
            label="Note (optional)"
            value={dateNote}
            onChangeText={setDateNote}
            placeholder="Say what you have in mind…"
            maxLength={200}
          />

          <PrimaryButton
            label="Propose Virtual Date"
            onPress={() => void handleProposeDate()}
            loading={busy}
          />
        </View>
      )}

      {tab === 'mode' && (
        <View style={styles.stack}>
          <View style={styles.itemRow}>
            <HeartHandshake size={20} color={colors.accentRose} />
            <View style={styles.itemCopy}>
              <Text style={styles.itemTitle}>Relationship Mode</Text>
              <Text style={styles.itemSub}>
                Requires mutual acceptance. Either partner can exit anytime. No tracking or surveillance.
              </Text>
            </View>
          </View>

          {!matchId ? (
            <Text style={styles.itemSub}>Match details are still loading.</Text>
          ) : rel.status === 'active' ? (
            <PrimaryButton label="Open Together Space" onPress={openRelSpace} />
          ) : rel.status === 'proposed' ? (
            rel.proposedByAccountId === account?.id ? (
              <Text style={styles.itemSub}>Waiting for {peerName} to accept.</Text>
            ) : (
              <View style={styles.stack}>
                <PrimaryButton
                  label={`Accept with ${peerName}`}
                  onPress={() =>
                    void respondRelationship(matchId, 'accept').then(
                      () => {
                        showToast({ message: 'Relationship Mode active', tone: 'success' });
                        void refresh();
                      },
                      () => showToast({ message: 'Could not accept', tone: 'error' }),
                    )
                  }
                  loading={busy}
                />
                <PrimaryButton
                  label="Decline"
                  variant="secondary"
                  onPress={() =>
                    void respondRelationship(matchId, 'decline').then(() => refresh())
                  }
                />
              </View>
            )
          ) : (
            <PrimaryButton
              label="Propose Relationship Mode"
              onPress={() =>
                void proposeRelationship(matchId).then(
                  () => {
                    showToast({ message: 'Proposal sent', tone: 'success' });
                    void refresh();
                  },
                  (err: unknown) =>
                    showToast({
                      message: err instanceof Error ? err.message : 'Could not propose',
                      tone: 'error',
                    }),
                )
              }
              loading={busy}
            />
          )}
        </View>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  list: { gap: 0 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  itemCopy: { flex: 1, gap: 2 },
  itemTitle: { fontFamily: fonts.semiBold, fontSize: typography.sizeBase, color: colors.textPrimary },
  itemSub: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: colors.textMuted, lineHeight: 17 },
  label: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: colors.textSecondary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
  },
  chipActive: { borderColor: colors.borderStrong, backgroundColor: colors.surfaceElevated },
  chipText: { fontFamily: fonts.medium, fontSize: typography.sizeXs, color: colors.textSecondary },
  chipTextActive: { fontFamily: fonts.semiBold, color: colors.textPrimary },
  actionRow: { flexDirection: 'row', gap: 6 },
  smallPrimary: {
    paddingHorizontal: 12,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.accentPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallPrimaryText: { fontFamily: fonts.semiBold, fontSize: typography.sizeXs, color: colors.white },
  smallSecondary: {
    paddingHorizontal: 12,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallSecondaryText: { fontFamily: fonts.medium, fontSize: typography.sizeXs, color: colors.textPrimary },
});
