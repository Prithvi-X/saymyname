import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gamepad2, Play, RotateCcw } from 'lucide-react-native';
import type { PlayGameType } from '@/lib/games-api';
import { colors, fonts, radius, signalColors, spacing } from '@/theme/tokens';

function labelForGame(type: PlayGameType): string {
  switch (type) {
    case 'connect_four':
      return 'Connect Four';
    case 'dots_and_boxes':
      return 'Dots & Boxes';
    default:
      return 'Tic Tac Toe';
  }
}

export interface GameInvitationCardProps {
  gameType: PlayGameType;
  status: string; // pending | accepted | declined | cancelled | expired | active | completed
  isIncoming: boolean;
  resultLabel?: string;
  busy?: boolean;
  onAccept?: () => void;
  onDecline?: () => void;
  onCancel?: () => void;
  onOpenSession?: () => void;
  onRematch?: () => void;
}

/**
 * Structured, typed game invitation & result card rendered in Chat.
 * Never represented as plain user-written message text.
 */
export function GameInvitationCard({
  gameType,
  status,
  isIncoming,
  resultLabel,
  busy = false,
  onAccept,
  onDecline,
  onCancel,
  onOpenSession,
  onRematch,
}: GameInvitationCardProps) {
  const title = labelForGame(gameType);
  const statusUpper = status.toUpperCase();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Gamepad2 size={16} color={signalColors.accentBlueText} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.badge}>{statusUpper}</Text>
      </View>

      <Text style={styles.subtitle}>
        {status === 'pending'
          ? isIncoming
            ? 'Invited you to play'
            : 'Waiting for reply'
          : status === 'active'
            ? 'Game in progress'
            : status === 'completed'
              ? resultLabel || 'Game finished'
              : `Invitation ${status}`}
      </Text>

      <View style={styles.actions}>
        {status === 'pending' && isIncoming ? (
          <>
            {onAccept ? (
              <Pressable disabled={busy} onPress={onAccept} style={[styles.btn, styles.btnPrimary]}>
                <Text style={styles.btnPrimaryText}>Accept</Text>
              </Pressable>
            ) : null}
            {onDecline ? (
              <Pressable disabled={busy} onPress={onDecline} style={styles.btn}>
                <Text style={styles.btnText}>Decline</Text>
              </Pressable>
            ) : null}
          </>
        ) : null}

        {status === 'pending' && !isIncoming && onCancel ? (
          <Pressable disabled={busy} onPress={onCancel} style={styles.btn}>
            <Text style={styles.btnText}>Cancel</Text>
          </Pressable>
        ) : null}

        {status === 'active' && onOpenSession ? (
          <Pressable disabled={busy} onPress={onOpenSession} style={[styles.btn, styles.btnPrimary]}>
            <Play size={13} color={colors.white} />
            <Text style={styles.btnPrimaryText}>Open game</Text>
          </Pressable>
        ) : null}

        {status === 'completed' && onRematch ? (
          <Pressable disabled={busy} onPress={onRematch} style={[styles.btn, styles.btnPrimary]}>
            <RotateCcw size={13} color={colors.white} />
            <Text style={styles.btnPrimaryText}>Rematch</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    marginHorizontal: spacing.md,
    marginBottom: spacing.xs + 2,
    gap: 6,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  title: { flex: 1, fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  badge: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    color: signalColors.accentBlueText,
    letterSpacing: 0.6,
  },
  subtitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary },
  actions: { flexDirection: 'row', gap: spacing.xs + 2, marginTop: 2 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.canvas,
  },
  btnPrimary: {
    backgroundColor: signalColors.signalBlue,
    borderColor: signalColors.signalBlue,
  },
  btnText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textPrimary },
  btnPrimaryText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.white },
});
