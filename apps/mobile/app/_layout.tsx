import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import { ToastProvider } from '@/components/ui';
import { colors } from '@/theme/tokens';

function AuthGate({ children }: { children: React.ReactNode }) {
  const { stage } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (stage === 'loading') return;

    const top = segments[0];
    const sub = segments[1];
    if (stage === 'unauthenticated') {
      if (top !== '(auth)') {
        router.replace('/(auth)/login');
      }
      return;
    }

    if (stage === 'age_verification') {
      if (top !== '(onboarding)' || sub !== 'age-gate') {
        router.replace('/(onboarding)/age-gate');
      }
      return;
    }

    if (stage === 'student_verification') {
      if (top !== '(onboarding)' || sub !== 'student-verification') {
        router.replace('/(onboarding)/student-verification');
      }
      return;
    }

    if (stage === 'profile_setup') {
      if (top !== '(onboarding)' || sub !== 'profile-setup') {
        router.replace('/(onboarding)/profile-setup');
      }
      return;
    }

    if (stage === 'active' && (top === '(auth)' || top === '(onboarding)' || !top)) {
      router.replace('/(tabs)/discover');
    }
  }, [stage, segments, router]);

  if (stage === 'loading') {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.accentPrimary} />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <StatusBar style="light" />
          <View style={styles.root}>
            <AuthGate>
              <Slot />
            </AuthGate>
          </View>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
