import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

export interface FormFieldProps extends TextInputProps {
  label: string;
  helperText?: string;
  error?: string | null;
  counter?: string;
  surface?: 'member' | 'signal';
}

export function FormField({
  label,
  helperText,
  error,
  counter,
  surface = 'member',
  style,
  multiline,
  onFocus,
  onBlur,
  ...inputProps
}: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const isSignal = surface === 'signal';

  const handleFocus: NonNullable<TextInputProps['onFocus']> = (event) => {
    setFocused(true);
    onFocus?.(event);
  };

  const handleBlur: NonNullable<TextInputProps['onBlur']> = (event) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, isSignal && styles.signalLabel]}>{label}</Text>
        {counter ? (
          <Text style={[styles.counter, isSignal && styles.signalCounter]}>{counter}</Text>
        ) : null}
      </View>
      <TextInput
        placeholderTextColor={isSignal ? signalColors.ash : colors.textMuted}
        multiline={multiline}
        onFocus={handleFocus}
        onBlur={handleBlur}
        style={[
          styles.input,
          isSignal && styles.signalInput,
          multiline && styles.multiline,
          focused && !error && (isSignal ? styles.signalInputFocused : styles.inputFocused),
          error ? (isSignal ? styles.signalInputError : styles.inputError) : null,
          style,
        ]}
        {...inputProps}
      />
      {error ? (
        <Text style={[styles.error, isSignal && styles.signalError]}>{error}</Text>
      ) : helperText ? (
        <Text style={[styles.helper, isSignal && styles.signalHelper]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs + 2,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: typography.sizeSm,
    fontFamily: fonts.medium,
    color: colors.textSecondary,
  },
  signalLabel: {
    color: signalColors.silver,
  },
  counter: {
    fontSize: typography.sizeXs,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  signalCounter: {
    color: signalColors.ash,
  },
  input: {
    minHeight: 48,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.sizeBase,
    fontFamily: fonts.regular,
  },
  signalInput: {
    borderColor: signalColors.edge,
    backgroundColor: signalColors.coal,
    color: signalColors.chalk,
  },
  inputFocused: {
    borderColor: colors.borderStrong,
  },
  signalInputFocused: {
    borderColor: signalColors.focusRing,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.danger,
  },
  signalInputError: {
    borderColor: signalColors.danger,
  },
  helper: {
    fontSize: typography.sizeXs,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    lineHeight: 17,
  },
  signalHelper: {
    color: signalColors.ash,
  },
  error: {
    fontSize: typography.sizeXs,
    fontFamily: fonts.medium,
    color: colors.danger,
    lineHeight: 17,
  },
  signalError: {
    color: signalColors.danger,
  },
});
