import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from '@/theme/tokens';

/**
 * Root entry route (saymyname:///).
 * AuthGate in _layout.tsx immediately routes to login, onboarding, or discover.
 */
export default function RootIndex() {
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
