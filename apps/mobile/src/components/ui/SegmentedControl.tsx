import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  surface?: 'member' | 'signal';
}

/**
 * Rectangular dark segmented selector (no pill capsules).
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  surface = 'member',
}: SegmentedControlProps<T>) {
  const isSignal = surface === 'signal';

  return (
    <View style={[styles.track, isSignal && styles.signalTrack]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            style={[
              styles.segment,
              selected && (isSignal ? styles.signalSegmentSelected : styles.segmentSelected),
            ]}
            onPress={() => {
              if (!selected) {
                void Haptics.selectionAsync();
                onChange(option.value);
              }
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <Text
              style={[
                styles.label,
                isSignal && styles.signalLabel,
                selected && (isSignal ? styles.signalLabelSelected : styles.labelSelected),
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceInput,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 3,
    gap: 3,
  },
  signalTrack: {
    backgroundColor: signalColors.void,
    borderColor: signalColors.edge,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  segmentSelected: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  signalSegmentSelected: {
    backgroundColor: signalColors.iron,
    borderWidth: 1,
    borderColor: signalColors.edgeDefault,
  },
  label: {
    fontSize: typography.sizeSm,
    fontFamily: fonts.medium,
    color: colors.textSecondary,
  },
  signalLabel: {
    color: signalColors.silver,
  },
  labelSelected: {
    color: colors.textPrimary,
    fontFamily: fonts.semiBold,
  },
  signalLabelSelected: {
    color: signalColors.chalk,
    fontFamily: fonts.semiBold,
  },
});
