import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { pixelSignalPalette } from '@saymyname/design-tokens';
import { fonts } from '@/theme/tokens';

export interface OnboardingStepItem {
  num: string;
  label: string;
}

export interface OnboardingStepBarProps {
  currentStep: 0 | 1 | 2;
  steps?: Array<OnboardingStepItem>;
  style?: StyleProp<ViewStyle>;
}

const DEFAULT_STEPS: readonly OnboardingStepItem[] = [
  { num: '01', label: 'Age' },
  { num: '02', label: 'Track' },
  { num: '03', label: 'Profile' },
];

/**
 * OnboardingStepBar — Segmented horizontal progress indicator matching web OnboardingProgress.tsx.
 */
export const OnboardingStepBar = React.memo<OnboardingStepBarProps>(
  ({ currentStep, steps = DEFAULT_STEPS as OnboardingStepItem[], style }) => {
    const safeSteps = steps.length > 0 ? steps : DEFAULT_STEPS;
    const clampedIndex = Math.min(Math.max(currentStep, 0), safeSteps.length - 1);
    const activeStep = safeSteps[clampedIndex] ?? safeSteps[0];
    const stepText = `STEP ${String(clampedIndex + 1).padStart(2, '0')} OF ${String(safeSteps.length).padStart(2, '0')}`;

    return (
      <View
        style={[styles.container, style]}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`${stepText}: ${activeStep.label}`}
        accessibilityValue={{
          min: 1,
          max: safeSteps.length,
          now: clampedIndex + 1,
        }}
      >
        <View style={styles.topRow}>
          <Text style={styles.counter}>{stepText}</Text>
          <Text style={styles.activeLabel} numberOfLines={1}>
            {activeStep.label}
          </Text>
        </View>

        <View style={styles.grid}>
          {safeSteps.map((step, index) => {
            const isCompleted = index < clampedIndex;
            const isActive = index === clampedIndex;

            return (
              <View key={step.num} style={styles.segmentCol}>
                <View
                  style={[
                    styles.bar,
                    isCompleted
                      ? styles.barCompleted
                      : isActive
                        ? styles.barActive
                        : styles.barPending,
                  ]}
                />
                <View style={styles.metaRow}>
                  {isCompleted ? (
                    <View style={styles.checkBadge}>
                      <Svg width={9} height={9} viewBox="0 0 12 12" fill="none">
                        <Path
                          d="M2.25 6.25L4.75 8.75L9.75 3.25"
                          stroke={pixelSignalPalette.success}
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </Svg>
                    </View>
                  ) : (
                    <Text
                      style={[
                        styles.stepNum,
                        isActive ? styles.stepNumActive : styles.stepNumPending,
                      ]}
                    >
                      {step.num}
                    </Text>
                  )}
                  <Text
                    style={[
                      styles.stepLabel,
                      isActive
                        ? styles.stepLabelActive
                        : isCompleted
                          ? styles.stepLabelCompleted
                          : styles.stepLabelPending,
                    ]}
                    numberOfLines={1}
                  >
                    {step.label}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  }
);

OnboardingStepBar.displayName = 'OnboardingStepBar';

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  counter: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    letterSpacing: 1.5,
    color: '#8CE7FF',
    fontVariant: ['tabular-nums'],
  },
  activeLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: pixelSignalPalette.silver,
  },
  grid: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },
  segmentCol: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  bar: {
    height: 6,
    width: '100%',
    borderRadius: 999,
  },
  barCompleted: {
    backgroundColor: pixelSignalPalette.success,
  },
  barActive: {
    backgroundColor: pixelSignalPalette.signalBlue,
  },
  barPending: {
    backgroundColor: '#1D2D4C',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 0,
  },
  checkBadge: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: pixelSignalPalette.successSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  stepNumActive: {
    fontFamily: fonts.semiBold,
    color: '#8CE7FF',
  },
  stepNumPending: {
    fontFamily: fonts.regular,
    color: pixelSignalPalette.ash,
  },
  stepLabel: {
    flexShrink: 1,
    fontSize: 11,
  },
  stepLabelActive: {
    fontFamily: fonts.semiBold,
    color: pixelSignalPalette.chalk,
  },
  stepLabelCompleted: {
    fontFamily: fonts.medium,
    color: pixelSignalPalette.silver,
  },
  stepLabelPending: {
    fontFamily: fonts.regular,
    color: pixelSignalPalette.ash,
  },
});
