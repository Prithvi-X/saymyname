import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';

export interface PixelLoadingIdentityProps {
  label?: string;
  size?: 'sm' | 'md';
}

interface SquareConfig {
  color: string;
  peakOpacity: number;
  baseScale: number;
}

const SQUARES: readonly SquareConfig[] = [
  { color: '#1249A8', peakOpacity: 1, baseScale: 1 },
  { color: '#1677F2', peakOpacity: 1, baseScale: 1 },
  { color: '#35C8F4', peakOpacity: 1, baseScale: 1 },
  { color: '#1677F2', peakOpacity: 0.7, baseScale: 1 },
  { color: '#EB37A8', peakOpacity: 0.85, baseScale: 1 },
];

const DIMENSIONS = {
  sm: { square: 4, center: 6, gap: 5 },
  md: { square: 6, center: 8, gap: 6 },
} as const;

/**
 * PixelLoadingIdentity — Architectural 5-square horizontal pulse using native driver.
 * Respects AccessibilityInfo.isReduceMotionEnabled() and cleans up loops on unmount.
 */
export const PixelLoadingIdentity: React.FC<PixelLoadingIdentityProps> = ({
  label = 'Synchronizing signal',
  size = 'md',
}) => {
  const anims = useRef(SQUARES.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    let mounted = true;
    let activeLoops: Animated.CompositeAnimation[] = [];
    let timers: ReturnType<typeof setTimeout>[] = [];

    const stopAll = () => {
      timers.forEach(clearTimeout);
      timers = [];
      activeLoops.forEach((loop) => loop.stop());
      activeLoops = [];
    };

    const setStatic = () => {
      stopAll();
      anims.forEach((val) => val.setValue(0.85));
    };

    const startPulse = () => {
      stopAll();
      anims.forEach((val, idx) => {
        val.setValue(0);
        const timer = setTimeout(() => {
          if (!mounted) return;
          const loop = Animated.loop(
            Animated.sequence([
              Animated.timing(val, {
                toValue: 1,
                duration: 360,
                useNativeDriver: true,
              }),
              Animated.timing(val, {
                toValue: 0,
                duration: 540,
                useNativeDriver: true,
              }),
              Animated.delay(180),
            ])
          );
          activeLoops.push(loop);
          loop.start();
        }, idx * 110);
        timers.push(timer);
      });
    };

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!mounted) return;
        if (enabled) {
          setStatic();
        } else {
          startPulse();
        }
      })
      .catch(() => {
        if (mounted) startPulse();
      });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (!mounted) return;
        if (enabled) {
          setStatic();
        } else {
          startPulse();
        }
      }
    );

    return () => {
      mounted = false;
      subscription.remove();
      stopAll();
    };
  }, [anims]);

  const dim = DIMENSIONS[size];

  return (
    <View
      style={[styles.container, { gap: dim.gap }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      {SQUARES.map((sq, idx) => {
        const edge = idx === 2 ? dim.center : dim.square;
        const opacity = anims[idx].interpolate({
          inputRange: [0, 1],
          outputRange: [0.3 * sq.peakOpacity, sq.peakOpacity],
        });
        const scale = anims[idx].interpolate({
          inputRange: [0, 1],
          outputRange: [0.88, 1.08],
        });

        return (
          <Animated.View
            key={idx}
            style={{
              width: edge,
              height: edge,
              backgroundColor: sq.color,
              opacity,
              transform: [{ scale }],
            }}
          />
        );
      })}
    </View>
  );
};

PixelLoadingIdentity.displayName = 'PixelLoadingIdentity';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
