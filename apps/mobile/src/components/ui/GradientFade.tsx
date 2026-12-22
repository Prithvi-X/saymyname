import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export interface GradientFadeProps {
  height?: number;
  maxOpacity?: number;
}

/**
 * Silky vertical bottom fade using react-native-svg (zero extra native deps).
 * Replaces flat hard-edged dark boxes over portrait photos.
 */
export function GradientFade({ height = 220, maxOpacity = 0.94 }: GradientFadeProps) {
  return (
    <View style={[styles.wrap, { height }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="smnCardFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0B0D10" stopOpacity="0" />
            <Stop offset="0.45" stopColor="#0B0D10" stopOpacity={String(maxOpacity * 0.45)} />
            <Stop offset="0.82" stopColor="#0B0D10" stopOpacity={String(maxOpacity * 0.88)} />
            <Stop offset="1" stopColor="#0B0D10" stopOpacity={String(maxOpacity)} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#smnCardFade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
