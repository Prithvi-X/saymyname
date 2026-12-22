import React, { useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

export interface AgeRangeSliderProps {
  min?: number;
  max?: number;
  minValue: number;
  maxValue: number;
  onChange: (nextMin: number, nextMax: number) => void;
  onChangeEnd: (nextMin: number, nextMax: number) => void;
}

const THUMB_SIZE = 24;

/**
 * Pure React Native dual-handle Age Range slider (zero extra native deps).
 * Emits light haptic tick on each integer year stepped and auto-saves on release.
 */
export function AgeRangeSlider({
  min = 18,
  max = 60,
  minValue,
  maxValue,
  onChange,
  onChangeEnd,
}: AgeRangeSliderProps) {
  const [trackWidth, setTrackWidth] = useState(260);
  const lastMinRef = useRef(minValue);
  const lastMaxRef = useRef(maxValue);
  lastMinRef.current = minValue;
  lastMaxRef.current = maxValue;

  const widthRef = useRef(trackWidth);
  widthRef.current = trackWidth;

  const startMinRef = useRef(minValue);
  const startMaxRef = useRef(maxValue);

  const valueToX = (val: number) => {
    const ratio = (val - min) / Math.max(1, max - min);
    return Math.max(0, Math.min(1, ratio)) * trackWidth;
  };

  const clampStep = (val: number) => Math.max(min, Math.min(max, Math.round(val)));

  const minPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        startMinRef.current = lastMinRef.current;
      },
      onPanResponderMove: (_, g) => {
        const delta = (g.dx / Math.max(1, widthRef.current)) * (max - min);
        const nextMin = Math.min(lastMaxRef.current - 1, clampStep(startMinRef.current + delta));
        if (nextMin !== lastMinRef.current) {
          lastMinRef.current = nextMin;
          void Haptics.selectionAsync();
          onChange(nextMin, lastMaxRef.current);
        }
      },
      onPanResponderRelease: () => {
        onChangeEnd(lastMinRef.current, lastMaxRef.current);
      },
      onPanResponderTerminate: () => {
        onChangeEnd(lastMinRef.current, lastMaxRef.current);
      },
    }),
  ).current;

  const maxPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        startMaxRef.current = lastMaxRef.current;
      },
      onPanResponderMove: (_, g) => {
        const delta = (g.dx / Math.max(1, widthRef.current)) * (max - min);
        const nextMax = Math.max(lastMinRef.current + 1, clampStep(startMaxRef.current + delta));
        if (nextMax !== lastMaxRef.current) {
          lastMaxRef.current = nextMax;
          void Haptics.selectionAsync();
          onChange(lastMinRef.current, nextMax);
        }
      },
      onPanResponderRelease: () => {
        onChangeEnd(lastMinRef.current, lastMaxRef.current);
      },
      onPanResponderTerminate: () => {
        onChangeEnd(lastMinRef.current, lastMaxRef.current);
      },
    }),
  ).current;

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width - THUMB_SIZE;
    if (w > 40) setTrackWidth(w);
  };

  const leftPx = valueToX(minValue);
  const rightPx = valueToX(maxValue);

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.label}>Age range</Text>
        <Text style={styles.readout}>
          {minValue} – {maxValue}
        </Text>
      </View>

      <View style={styles.trackArea} onLayout={handleLayout}>
        <View style={styles.rail} />
        <View
          style={[
            styles.activeRail,
            {
              left: THUMB_SIZE / 2 + leftPx,
              width: Math.max(0, rightPx - leftPx),
            },
          ]}
        />
        <View
          {...minPan.panHandlers}
          style={[styles.thumbHit, { left: leftPx }]}
          hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }}
        >
          <View style={styles.thumb} />
        </View>
        <View
          {...maxPan.panHandlers}
          style={[styles.thumbHit, { left: rightPx }]}
          hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }}
        >
          <View style={styles.thumb} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: typography.sizeSm,
    fontFamily: fonts.medium,
    color: colors.textSecondary,
  },
  readout: {
    fontSize: typography.sizeBase,
    fontFamily: fonts.semiBold,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  trackArea: {
    height: 44,
    justifyContent: 'center',
    position: 'relative',
  },
  rail: {
    height: 4,
    marginHorizontal: THUMB_SIZE / 2,
    borderRadius: radius.full,
    backgroundColor: colors.borderStrong,
  },
  activeRail: {
    position: 'absolute',
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.textPrimary,
  },
  thumbHit: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    top: (44 - THUMB_SIZE) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.full,
    backgroundColor: colors.textPrimary,
    borderWidth: 3,
    borderColor: colors.canvas,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
