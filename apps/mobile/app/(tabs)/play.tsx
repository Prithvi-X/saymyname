import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Gamepad2, Play, Sparkles, Users } from 'lucide-react-native';
import { useAuth } from '@/lib/auth-context';
import { fetchMatches, type MatchSummary } from '@/lib/dating-api';
import {
  createPlayInvitation,
  fetchMyPlaySessions,
  fetchPlayCatalog,
  respondPlayInvitation,
  type PlayCatalogEntry,
  type PlayGameType,
  type PlayInvitationRecord,
  type PlaySessionRecord,
} from '@/lib/games-api';
import { useToast } from '@/components/ui';
import { colors, fonts, radius, signalColors, spacing } from '@/theme/tokens';

function gameTitle(type: PlayGameType): string {
  switch (type) {
    case 'tic_tac_toe':
      return 'Tic Tac Toe';
    case 'connect_four':
      return 'Connect Four';
    case 'dots_and_boxes':
      return 'Dots & Boxes';
  }
}

export default function PlayScreen() {
  const router = useRouter();
  const { account } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [games, setGames] = useState<PlayCatalogEntry[]>([]);
  const [quickMatchEnabled, setQuickMatchEnabled] = useState(false);
  const [activeSessions, setActiveSessions] = useState<PlaySessionRecord[]>([]);
  const [recentSessions, setRecentSessions] = useState<PlaySessionRecord[]>([]);
  const [invitations, setInvitations] = useState<PlayInvitationRecord[]>([]);
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [catalogRes, sessionsRes, matchesRes] = await Promise.all([
        fetchPlayCatalog(),
        fetchMyPlaySessions(),
        fetchMatches().catch(() => []),
      ]);
      setGames(catalogRes.games || []);
      setQuickMatchEnabled(Boolean(catalogRes.features?.quickMatch));
      setActiveSessions(sessionsRes.activeSessions || []);
      setRecentSessions(sessionsRes.recentSessions || []);
      setInvitations(sessionsRes.pendingInvitations || []);
      setMatches(matchesRes.filter((m) => Boolean(m.conversationId)));
    } catch {
      // Keep previous data on transient error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleInviteMatch = async (match: MatchSummary, gameType: PlayGameType) => {
    if (!match.conversationId || busyId) return;
    setBusyId(match.matchId);
    try {
      await createPlayInvitation(match.conversationId, gameType);
      showToast({
        message: `Sent ${gameTitle(gameType)} invite to ${match.peer.displayName}.`,
        tone: 'success',
      });
      await loadAll();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Could not send game invite.',
        tone: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRespondInvite = async (
    invite: PlayInvitationRecord,
    action: 'accept' | 'decline' | 'cancel',
  ) => {
    if (busyId) return;
    setBusyId(invite.id);
    try {
      const res = await respondPlayInvitation(invite.id, action);
      if (action === 'accept' && res.session?.id) {
        router.push(`/play/${res.session.id}` as never);
      } else {
        await loadAll();
      }
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Could not update invitation.',
        tone: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadAll();
            }}
            tintColor={colors.textSecondary}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>PLAY</Text>
          <Text style={styles.subtitle}>
            Find someone to play with, or challenge someone you already know.
          </Text>
        </View>

        {/* Quick Match (strictly feature-flagged — no fake matchmaking) */}
        <View style={styles.card}>
          <View style={styles.cardRow}>
            <Sparkles size={18} color={signalColors.accentBlueText} />
            <Text style={styles.cardTitle}>Quick Match</Text>
            <Text style={styles.badge}>
              {quickMatchEnabled ? 'Beta' : 'Flagged'}
            </Text>
          </View>
          <Text style={styles.cardDesc}>
            {quickMatchEnabled
              ? 'Opt-in game-only matchmaking with mutual confirmation.'
              : 'Opt-in game-only queue is currently disabled behind its feature flag while backend safety & Android checks complete.'}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator color={signalColors.accentBlueText} style={styles.loader} />
        ) : null}

        {/* Pending Invitations */}
        {invitations.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Invitations</Text>
            {invitations.map((inv) => {
              const isIncoming = inv.inviteeAccountId === account?.id;
              return (
                <View key={inv.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{gameTitle(inv.gameType)}</Text>
                  <Text style={styles.cardDesc}>
                    {isIncoming ? 'You received a game challenge' : 'Waiting for opponent to accept'}
                  </Text>
                  <View style={styles.actionsRow}>
                    {isIncoming ? (
                      <>
                        <Pressable
                          disabled={busyId === inv.id}
                          onPress={() => void handleRespondInvite(inv, 'accept')}
                          style={[styles.btn, styles.btnPrimary]}
                        >
                          <Text style={styles.btnPrimaryText}>Accept</Text>
                        </Pressable>
                        <Pressable
                          disabled={busyId === inv.id}
                          onPress={() => void handleRespondInvite(inv, 'decline')}
                          style={styles.btn}
                        >
                          <Text style={styles.btnText}>Decline</Text>
                        </Pressable>
                      </>
                    ) : (
                      <Pressable
                        disabled={busyId === inv.id}
                        onPress={() => void handleRespondInvite(inv, 'cancel')}
                        style={styles.btn}
                      >
                        <Text style={styles.btnText}>Cancel</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {/* Continue Playing */}
        {activeSessions.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Continue Playing</Text>
            {activeSessions.map((session) => {
              const myTurn = session.currentTurnAccountId === account?.id;
              return (
                <Pressable
                  key={session.id}
                  onPress={() => router.push(`/play/${session.id}` as never)}
                  style={styles.card}
                >
                  <View style={styles.cardRow}>
                    <Play size={16} color={signalColors.accentBlueText} />
                    <Text style={styles.cardTitle}>{gameTitle(session.gameType)}</Text>
                    <Text style={styles.badge}>{myTurn ? 'Your turn' : 'Their turn'}</Text>
                  </View>
                  <Text style={styles.cardDesc}>Tap to resume live game session</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* Game Library */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Game Library</Text>
          {games.map((g) => (
            <View key={g.gameType} style={styles.card}>
              <View style={styles.cardRow}>
                <Gamepad2 size={18} color={colors.textPrimary} />
                <Text style={styles.cardTitle}>{g.title}</Text>
                <Text style={styles.meta}>
                  {g.playerCount}P · ~{g.estimatedMinutes}m
                </Text>
              </View>
              <Text style={styles.cardDesc}>{g.description}</Text>
            </View>
          ))}
        </View>

        {/* Play With Someone (existing matches only) */}
        <View style={styles.section}>
          <View style={styles.cardRow}>
            <Users size={16} color={colors.textSecondary} />
            <Text style={styles.sectionTitle}>Play With Someone</Text>
          </View>
          {matches.length === 0 ? (
            <Text style={styles.emptyText}>
              Challenge any active mutual match here once you match.
            </Text>
          ) : (
            matches.slice(0, 10).map((m) => (
              <View key={m.matchId} style={styles.card}>
                <Text style={styles.matchName}>{m.peer.displayName}</Text>
                <View style={styles.actionsRow}>
                  {(['tic_tac_toe', 'connect_four', 'dots_and_boxes'] as PlayGameType[]).map(
                    (gt) => (
                      <Pressable
                        key={gt}
                        disabled={busyId === m.matchId}
                        onPress={() => void handleInviteMatch(m, gt)}
                        style={[styles.btn, gt === 'tic_tac_toe' && styles.btnPrimary]}
                      >
                        <Text
                          style={gt === 'tic_tac_toe' ? styles.btnPrimaryText : styles.btnText}
                        >
                          {gt === 'tic_tac_toe'
                            ? 'TTT'
                            : gt === 'connect_four'
                              ? 'Connect 4'
                              : 'Dots'}
                        </Text>
                      </Pressable>
                    ),
                  )}
                </View>
              </View>
            ))
          )}
        </View>

        {/* Recent Activity */}
        {recentSessions.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            {recentSessions.slice(0, 8).map((s) => {
              const resultLabel =
                s.result === 'draw'
                  ? 'Draw'
                  : s.winnerAccountId === account?.id
                    ? 'You won'
                    : s.result === 'forfeited'
                      ? 'Ended'
                      : 'You lost';
              return (
                <Pressable
                  key={s.id}
                  onPress={() => router.push(`/play/${s.id}` as never)}
                  style={styles.matchRow}
                >
                  <Text style={styles.matchName}>{gameTitle(s.gameType)}</Text>
                  <Text style={styles.meta}>{resultLabel}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing['2xl'] },
  header: { gap: spacing.xs },
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, color: colors.textPrimary, letterSpacing: 1.5 },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  section: { gap: spacing.sm },
  sectionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { flex: 1, fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  cardDesc: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  badge: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: signalColors.accentBlueText,
    textTransform: 'uppercase',
  },
  meta: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  comingNext: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  btn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.canvas,
  },
  btnPrimary: {
    backgroundColor: signalColors.signalBlue,
    borderColor: signalColors.signalBlue,
  },
  btnText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary },
  btnPrimaryText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.white },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  matchName: { fontFamily: fonts.medium, fontSize: 15, color: colors.textPrimary },
  emptyText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  loader: { marginVertical: spacing.md },
});
