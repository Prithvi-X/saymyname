import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

export interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  surface?: 'member' | 'signal';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({
  label,
  onPress,
  variant = 'primary',
  surface = 'member',
  loading = false,
  disabled = false,
  style,
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;
  const isSignal = surface === 'signal';

  const handlePress = () => {
    if (isDisabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const spinnerColor =
    variant === 'primary'
      ? isSignal
        ? signalColors.white
        : colors.white
      : variant === 'danger'
        ? isSignal
          ? signalColors.danger
          : colors.danger
        : isSignal
          ? signalColors.chalk
          : colors.textPrimary;

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && (isSignal ? styles.signalPrimary : styles.primary),
        variant === 'secondary' && (isSignal ? styles.signalSecondary : styles.secondary),
        variant === 'danger' && (isSignal ? styles.signalDanger : styles.danger),
        variant === 'ghost' && styles.ghost,
        pressed && !isDisabled && (isSignal && variant === 'primary' ? styles.signalPrimaryPressed : styles.pressed),
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <Text
          style={[
            styles.label,
            variant === 'primary' && (isSignal ? styles.signalLabelPrimary : styles.labelPrimary),
            variant === 'secondary' && (isSignal ? styles.signalLabelSecondary : styles.labelSecondary),
            variant === 'danger' && (isSignal ? styles.signalLabelDanger : styles.labelDanger),
            variant === 'ghost' && (isSignal ? styles.signalLabelGhost : styles.labelGhost),
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primary: {
    backgroundColor: colors.accentPrimary,
  },
  secondary: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  danger: {
    backgroundColor: 'rgba(232, 113, 113, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(232, 113, 113, 0.35)',
  },
  signalPrimary: {
    backgroundColor: signalColors.interactiveBlue,
  },
  signalPrimaryPressed: {
    backgroundColor: signalColors.interactiveBlueActive,
    transform: [{ scale: 0.99 }],
  },
  signalSecondary: {
    backgroundColor: signalColors.iron,
    borderWidth: 1,
    borderColor: signalColors.edgeDefault,
  },
  signalDanger: {
    backgroundColor: signalColors.dangerSubtle,
    borderWidth: 1,
    borderColor: signalColors.danger,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontSize: typography.sizeBase,
    fontFamily: fonts.semiBold,
  },
  labelPrimary: {
    color: colors.white,
  },
  labelSecondary: {
    color: colors.textPrimary,
  },
  labelDanger: {
    color: colors.danger,
  },
  labelGhost: {
    color: colors.textSecondary,
    fontFamily: fonts.medium,
  },
  signalLabelPrimary: {
    color: signalColors.white,
  },
  signalLabelSecondary: {
    color: signalColors.chalk,
  },
  signalLabelDanger: {
    color: signalColors.danger,
  },
  signalLabelGhost: {
    color: signalColors.silver,
    fontFamily: fonts.medium,
  },
});
