import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';

export interface ConnectionSignalArtProps {
  state?: 'approaching' | 'aligned';
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
}

const ART_WIDTH = 220;
const ART_HEIGHT = 88;
const APPROACH_OFFSET = 14;

/**
 * ConnectionSignalArt — Port of ConnectionSignalStudy from PixelSignalStudies.tsx.
 * Animates two blue/cyan pixel clusters converging toward the center #EB37A8 rose square
 * using native-driver transforms when state === 'aligned' and animate is true.
 */
export const ConnectionSignalArt = React.memo<ConnectionSignalArtProps>(
  ({ state = 'aligned', animate = false, style }) => {
    const isAligned = state === 'aligned';
    const shouldAnimate = animate && isAligned;

    const leftX = useRef(new Animated.Value(isAligned ? 0 : -APPROACH_OFFSET)).current;
    const rightX = useRef(new Animated.Value(isAligned ? 0 : APPROACH_OFFSET)).current;
    const centerScale = useRef(new Animated.Value(1)).current;
    const centerOpacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      let mounted = true;
      let running: Animated.CompositeAnimation | null = null;

      const snapToTarget = () => {
        leftX.setValue(isAligned ? 0 : -APPROACH_OFFSET);
        rightX.setValue(isAligned ? 0 : APPROACH_OFFSET);
        centerScale.setValue(1);
        centerOpacity.setValue(1);
      };

      if (!shouldAnimate) {
        snapToTarget();
        return;
      }

      AccessibilityInfo.isReduceMotionEnabled()
        .then((reduced) => {
          if (!mounted) return;
          if (reduced) {
            snapToTarget();
            return;
          }

          leftX.setValue(-APPROACH_OFFSET);
          rightX.setValue(APPROACH_OFFSET);
          centerScale.setValue(0.45);
          centerOpacity.setValue(0);

          running = Animated.parallel([
            Animated.spring(leftX, {
              toValue: 0,
              friction: 7,
              tension: 62,
              useNativeDriver: true,
            }),
            Animated.spring(rightX, {
              toValue: 0,
              friction: 7,
              tension: 62,
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.delay(140),
              Animated.parallel([
                Animated.timing(centerOpacity, {
                  toValue: 1,
                  duration: 180,
                  useNativeDriver: true,
                }),
                Animated.spring(centerScale, {
                  toValue: 1,
                  friction: 5,
                  tension: 120,
                  useNativeDriver: true,
                }),
              ]),
            ]),
          ]);
          running.start();
        })
        .catch(() => {
          if (mounted) snapToTarget();
        });

      return () => {
        mounted = false;
        if (running) running.stop();
      };
    }, [centerOpacity, centerScale, isAligned, leftX, rightX, shouldAnimate]);

    return (
      <View
        style={[styles.canvas, style]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={
          isAligned ? 'Mutual connection signal aligned' : 'Connection signals approaching'
        }
      >
        {/* Left identity cluster */}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: leftX }] }]}
        >
          <Svg width={ART_WIDTH} height={ART_HEIGHT} viewBox="0 0 220 88" fill="none">
            <G>
              <Rect x={26} y={24} width={12} height={12} fill="#1249A8" fillOpacity={0.45} />
              <Rect x={42} y={24} width={12} height={12} fill="#1677F2" fillOpacity={0.72} />
              <Rect x={42} y={40} width={12} height={12} fill="#1677F2" />
              <Rect x={58} y={40} width={12} height={12} fill="#35C8F4" />
              <Rect x={42} y={56} width={12} height={12} fill="#1677F2" fillOpacity={0.65} />
              <Rect x={74} y={40} width={8} height={8} fill="#6BB5FF" fillOpacity={0.85} />
            </G>
          </Svg>
        </Animated.View>

        {/* Central interval mutual resolution */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            isAligned && {
              opacity: centerOpacity,
              transform: [{ scale: centerScale }],
            },
          ]}
        >
          <Svg width={ART_WIDTH} height={ART_HEIGHT} viewBox="0 0 220 88" fill="none">
            {isAligned ? (
              <G>
                <Rect x={96} y={30} width={4} height={28} fill="#35C8F4" fillOpacity={0.55} />
                <Rect x={120} y={30} width={4} height={28} fill="#35C8F4" fillOpacity={0.55} />
                <Rect x={105} y={39} width={10} height={10} fill="#EB37A8" />
              </G>
            ) : (
              <Rect x={107} y={41} width={6} height={6} stroke="#2B4266" strokeWidth={1.5} />
            )}
          </Svg>
        </Animated.View>

        {/* Right identity cluster */}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: rightX }] }]}
        >
          <Svg width={ART_WIDTH} height={ART_HEIGHT} viewBox="0 0 220 88" fill="none">
            <G>
              <Rect x={138} y={40} width={8} height={8} fill="#6BB5FF" fillOpacity={0.85} />
              <Rect x={150} y={40} width={12} height={12} fill="#35C8F4" />
              <Rect x={166} y={24} width={12} height={12} fill="#1677F2" fillOpacity={0.65} />
              <Rect x={166} y={40} width={12} height={12} fill="#1677F2" />
              <Rect x={166} y={56} width={12} height={12} fill="#1677F2" fillOpacity={0.72} />
              <Rect x={182} y={56} width={12} height={12} fill="#1249A8" fillOpacity={0.45} />
            </G>
          </Svg>
        </Animated.View>
      </View>
    );
  }
);

ConnectionSignalArt.displayName = 'ConnectionSignalArt';

const styles = StyleSheet.create({
  canvas: {
    width: ART_WIDTH,
    height: ART_HEIGHT,
  },
});
