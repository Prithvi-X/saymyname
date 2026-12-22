import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from '@/theme/tokens';

/**
 * Handles deep-link return from Google OAuth (saymyname://auth/callback)
 * while expo-web-browser completes the auth session cleanly.
 */
export default function AuthCallbackScreen() {
  return (
    <View style={styles.screen}>
      <ActivityIndicator size="large" color={colors.textSecondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
