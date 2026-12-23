import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { colors, fonts, radius, spacing } from '@/theme/tokens';

export interface PortraitPhoto {
  id: string;
  url: string;
}

export interface PortraitFrameProps {
  photos: PortraitPhoto[];
  initials?: string;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  overlayBottom?: React.ReactNode;
  /** Disable internal Pressable tap zones when hosted inside a PanResponder swipe card. */
  interactive?: boolean;
  /** Controlled active photo index (used by swipe deck for instant zero-conflict stepping). */
  activeIndex?: number;
  /** Disable crossfade transition on swipe cards to avoid flash/jitter on card advance. */
  disableTransition?: boolean;
}

function getInitials(name?: string): string {
  if (!name) return 'SM';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'SM';
}

/**
 * Universal 4:5 portrait container matching web Stage 1 PortraitFrame.
 * Guarantees faces/eyes are never cropped off and letterbox bars never appear.
 */
export function PortraitFrame({
  photos,
  initials,
  borderRadius = radius.lg,
  style,
  overlayBottom,
  interactive = true,
  activeIndex: controlledIndex,
  disableTransition = false,
}: PortraitFrameProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const currentIdx = controlledIndex ?? internalIndex;
  const safeIndex = photos.length > 0 ? Math.min(Math.max(currentIdx, 0), photos.length - 1) : 0;
  const activePhoto = photos[safeIndex];

  const handleStep = useCallback(
    (delta: number) => {
      if (photos.length <= 1) return;
      const next = (safeIndex + delta + photos.length) % photos.length;
      if (next !== safeIndex) {
        setInternalIndex(next);
        void Haptics.selectionAsync();
      }
    },
    [photos.length, safeIndex],
  );

  return (
    <View style={[styles.frame, { borderRadius }, style]}>
      {activePhoto?.url ? (
        <Image
          source={{ uri: activePhoto.url }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top"
          transition={disableTransition ? 0 : 180}
          cachePolicy="memory-disk"
          recyclingKey={activePhoto.id || activePhoto.url}
        />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.initials}>{getInitials(initials)}</Text>
        </View>
      )}

      {photos.length > 1 && (
        <View style={styles.progressRow} pointerEvents="none">
          {photos.map((photo, idx) => (
            <View
              key={photo.id || String(idx)}
              style={[
                styles.progressBar,
                idx === safeIndex ? styles.progressBarActive : styles.progressBarInactive,
              ]}
            />
          ))}
        </View>
      )}

      {interactive && photos.length > 1 && (
        <View style={styles.tapZones}>
          <Pressable
            style={styles.leftZone}
            onPress={() => handleStep(-1)}
            accessibilityRole="button"
            accessibilityLabel="Previous photo"
          />
          <Pressable
            style={styles.rightZone}
            onPress={() => handleStep(1)}
            accessibilityRole="button"
            accessibilityLabel="Next photo"
          />
        </View>
      )}

      {overlayBottom ? <View style={styles.overlayBottom}>{overlayBottom}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 4 / 5,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
    position: 'relative',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  initials: {
    fontSize: 36,
    fontFamily: fonts.bold,
    color: colors.textMuted,
    letterSpacing: 1,
  },
  progressRow: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    gap: 6,
  },
  progressBar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  progressBarActive: {
    backgroundColor: colors.white,
  },
  progressBarInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  tapZones: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  leftZone: {
    flex: 0.35,
  },
  rightZone: {
    flex: 0.65,
  },
  overlayBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
