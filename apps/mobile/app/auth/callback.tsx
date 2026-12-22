import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PixelLoadingIdentity, PixelSignalMark } from '@/components/brand';
import { fonts, signalColors, spacing, typography } from '@/theme/tokens';

/**
 * Handles deep-link return from Google OAuth (saymyname://auth/callback)
 * while expo-web-browser completes the auth session cleanly.
 */
export default function AuthCallbackScreen() {
  return (
    <View style={styles.screen}>
      <PixelSignalMark variant="compact" size={40} centerTone="rose" />
      <PixelLoadingIdentity size="sm" />
      <Text style={styles.caption}>Completing sign-in…</Text>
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
  caption: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    color: signalColors.silver,
  },
});
