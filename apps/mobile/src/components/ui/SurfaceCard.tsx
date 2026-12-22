import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, signalColors, spacing } from '@/theme/tokens';

export interface SurfaceCardProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevated?: boolean;
  surface?: 'member' | 'signal';
  style?: StyleProp<ViewStyle>;
}

const PADDING_MAP = {
  none: 0,
  sm: spacing.md,
  md: spacing.lg,
  lg: spacing.xl,
} as const;

export function SurfaceCard({
  children,
  padding = 'md',
  elevated = false,
  surface = 'member',
  style,
}: SurfaceCardProps) {
  const isSignal = surface === 'signal';

  return (
    <View
      style={[
        styles.card,
        isSignal && styles.signalCard,
        {
          backgroundColor: isSignal
            ? elevated
              ? signalColors.iron
              : signalColors.coal
            : elevated
              ? colors.surfaceElevated
              : colors.surface,
          padding: PADDING_MAP[padding],
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden',
  },
  signalCard: {
    borderRadius: radius.md,
    borderColor: signalColors.edge,
  },
});
