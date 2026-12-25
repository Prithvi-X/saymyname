import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DiscoverCandidate } from '@/lib/dating-api';
import {
  formatFullLocation,
  formatIntention,
  formatLevel,
  formatProgramme,
} from '@/lib/formatters';
import { BottomSheetModal, InterestIcon, PortraitFrame, VerifiedSeal } from '@/components/ui';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

export interface ProfileDetailSheetProps {
  visible: boolean;
  onClose: () => void;
  profile: DiscoverCandidate | null;
  footer?: React.ReactNode;
  onSafetyPress?: () => void;
}

/**
 * Shared full-profile BottomSheetModal reused across Likes, Chats, and Matches
 * so members can always inspect photos, bio, prompts, and interests in one tap.
 */
export function ProfileDetailSheet({
  visible,
  onClose,
  profile,
  footer,
  onSafetyPress,
}: ProfileDetailSheetProps) {
  if (!profile) return null;

  const meta = [
    formatProgramme(profile.programmeFamily, true),
    formatLevel(profile.termOrYear),
    formatFullLocation(profile.locationCity, profile.locationState),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={`${profile.displayName}${profile.age ? `, ${profile.age}` : ''}`}
      subtitle={meta || undefined}
      footer={footer}
    >
      <PortraitFrame photos={profile.photos} initials={profile.displayName} />

      <View style={styles.verifiedRow}>
        <VerifiedSeal size={17} />
        <Text style={styles.verifiedText}>
          Verified 18+ IITM BS
          {profile.pronouns ? ` · ${profile.pronouns}` : ''}
        </Text>
      </View>

      {profile.intention ? (
        <Text style={styles.intentionLine}>
          Looking for {formatIntention(profile.intention)}
        </Text>
      ) : null}

      {profile.bio ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.bio}>{profile.bio}</Text>
        </View>
      ) : null}

      {profile.prompts.map((p, idx) => (
        <View key={p.id || String(idx)} style={styles.promptBlock}>
          {p.question ? <Text style={styles.promptQuestion}>{p.question}</Text> : null}
          <Text style={styles.promptAnswer}>{p.answer}</Text>
        </View>
      ))}

      {profile.interests.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interests</Text>
          <View style={styles.chipRow}>
            {profile.interests.map((tag) => (
              <View key={tag} style={styles.tag}>
                <InterestIcon label={tag} size={14} />
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {onSafetyPress ? (
        <Pressable onPress={onSafetyPress} style={styles.safetyBtn}>
          <Text style={styles.safetyText}>Report or Block</Text>
        </Pressable>
      ) : null}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  verifiedText: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textSecondary,
  },
  intentionLine: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeSm,
    color: colors.textSecondary,
  },
  section: { gap: spacing.sm },
  sectionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: typography.sizeXs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  bio: {
    fontFamily: fonts.regular,
    fontSize: typography.sizeBase,
    color: colors.textPrimary,
    lineHeight: typography.lineHeightBase,
  },
  promptBlock: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  promptQuestion: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textMuted,
  },
  promptAnswer: {
    fontFamily: fonts.regular,
    fontSize: typography.sizeBase,
    color: colors.textPrimary,
    lineHeight: 22,
  },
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
  tagText: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textSecondary,
  },
  safetyBtn: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  safetyText: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textMuted,
  },
});
