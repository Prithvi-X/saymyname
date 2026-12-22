import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export interface FormFieldProps extends TextInputProps {
  label: string;
  helperText?: string;
  error?: string | null;
  counter?: string;
}

export function FormField({
  label,
  helperText,
  error,
  counter,
  style,
  multiline,
  ...inputProps
}: FormFieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {counter ? <Text style={styles.counter}>{counter}</Text> : null}
      </View>
      <TextInput
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        style={[
          styles.input,
          multiline && styles.multiline,
          error ? styles.inputError : null,
          style,
        ]}
        {...inputProps}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helper}>{helperText}</Text>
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
    fontWeight: '500',
    color: colors.textSecondary,
  },
  counter: {
    fontSize: typography.sizeXs,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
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
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.danger,
  },
  helper: {
    fontSize: typography.sizeXs,
    color: colors.textMuted,
    lineHeight: 17,
  },
  error: {
    fontSize: typography.sizeXs,
    color: colors.danger,
    lineHeight: 17,
  },
});
