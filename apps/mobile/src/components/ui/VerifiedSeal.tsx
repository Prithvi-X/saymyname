import React, { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors, fonts, typography } from '@/theme/tokens';

export interface VerifiedSealProps {
  /** Pixel size of the circular scalloped seal (default 20px). */
  size?: number;
  /** Optional visible text label beside the seal. */
  showLabel?: boolean;
  /** Override label text when showLabel is true. */
  label?: string;
}

/**
 * Shared Pixel Signal Verified Seal (React Native).
 * Mathematically symmetric 10-point circular scalloped badge (rOuter=10.60, rInner=8.80)
 * in Cyan (#35C8F4) -> Signal Blue (#1677F2) with a dark #0B0D10 checkmark.
 * Mirrors apps/web/components/ui/VerifiedSeal.tsx 1:1.
 */
export function VerifiedSeal({
  size = 20,
  showLabel = false,
  label = 'Verified 18+ IITM BS member',
}: VerifiedSealProps) {
  const rawId = useId();
  const gradId = `verified-seal-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <View
      style={styles.wrap}
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Defs>
          <LinearGradient
            id={gradId}
            x1="2"
            y1="2"
            x2="22"
            y2="22"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0%" stopColor="#35C8F4" />
            <Stop offset="100%" stopColor="#1677F2" />
          </LinearGradient>
        </Defs>
        <Path
          d="M12.00 1.40L14.72 3.63L18.23 3.42L19.12 6.83L22.08 8.73L20.80 12.00L22.08 15.27L19.12 17.17L18.23 20.58L14.72 20.37L12.00 22.60L9.28 20.37L5.77 20.58L4.88 17.17L1.92 15.27L3.20 12.00L1.92 8.73L4.88 6.83L5.77 3.42L9.28 3.63Z"
          fill={`url(#${gradId})`}
        />
        <Path
          d="M8.5 12.2l2.3 2.3 4.8-4.8"
          stroke={colors.canvas}
          strokeWidth={2.3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      {showLabel ? <Text style={styles.label}>Verified</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    flexShrink: 0,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: '#7FB5FF',
  },
});
