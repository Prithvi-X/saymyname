import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PixelLoadingIdentity, PixelSignalMark } from '@/components/brand';
import { signalColors, spacing } from '@/theme/tokens';

/**
 * Root entry route (saymyname:///).
 * AuthGate in _layout.tsx immediately routes to login, onboarding, or discover.
 */
export default function RootIndex() {
  return (
    <View style={styles.screen}>
      <PixelSignalMark variant="compact" size={40} centerTone="rose" />
      <PixelLoadingIdentity size="sm" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: signalColors.void,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
});
