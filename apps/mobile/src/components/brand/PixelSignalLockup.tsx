import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { pixelSignalPalette } from '@saymyname/design-tokens';
import {
  PixelSignalMark,
  type PixelSignalCenterTone,
  type PixelSignalMarkVariant,
} from './PixelSignalMark';
import { Wordmark } from './Wordmark';

export interface PixelSignalLockupProps {
  markVariant?: PixelSignalMarkVariant;
  size?: 'sm' | 'md' | 'lg';
  centerTone?: PixelSignalCenterTone;
  dotColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Companion Lockup pairing PixelSignalMark with SayMyName Wordmark.
 */
export const PixelSignalLockup = React.memo<PixelSignalLockupProps>(
  ({ markVariant = 'color', size = 'md', centerTone = 'rose', dotColor, style }) => {
    const markSize = size === 'sm' ? 24 : size === 'lg' ? 38 : 30;
    const gap = size === 'sm' ? 8 : size === 'lg' ? 12 : 10;
    const wordmarkColor =
      markVariant === 'mono-dark' ? pixelSignalPalette.void : pixelSignalPalette.chalk;

    return (
      <View
        style={[styles.row, { gap }, style]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="SayMyName"
      >
        <PixelSignalMark variant={markVariant} size={markSize} centerTone={centerTone} />
        <Wordmark size={size} color={wordmarkColor} dotColor={dotColor} />
      </View>
    );
  }
);

PixelSignalLockup.displayName = 'PixelSignalLockup';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
